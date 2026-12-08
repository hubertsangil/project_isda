/**
 * The Map's filters as a sheet (09 · Map, after docs/brand/inspo's bottom
 * sheet): full width, from the bottom edge up behind the tab bar, always
 * there, never behind a button. Drag its head (or tap it) between three
 * heights:
 *
 * - closed: the head only, "Filters" and how many surveys show;
 * - peek: plus the suitability chips, which carry their glyphs, so the sheet
 *   is also the map's legend;
 * - open: every group, Suitability, Suits this fish and Water body, chips
 *   wrapping in rows. Past 75% of the screen it scrolls.
 *
 * A chip changes the map at once. Groups below the sheet's height fade out
 * and leave VoiceOver, so nothing hidden can be reached or tapped.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  PanResponder,
  Pressable,
  ScrollView,
  View,
  useWindowDimensions,
  type AccessibilityActionEvent,
  type LayoutChangeEvent,
  type ScrollViewInstance,
} from 'react-native';
import { Button, Chip, FishTile, Material, SuitabilityGlyph, Text } from '../../components';
import {
  createStyles,
  elevation,
  haptics,
  motion,
  projectRelease,
  radius,
  rubberBand,
  shape,
  space,
  springConfig,
  suitability,
  touch,
  useTheme,
  withTap,
  type SuitabilityClass,
} from '../../theme';
import type { SurveyMapPoint } from '../../services/map/surveyMapPoints';
import { WATER_BODY_OPTIONS } from '../../services/assessment/assessmentFlow';
import { SPECIES } from '../SpeciesScreen/speciesInfo';
import { TabBarSpacer } from '../../app/navigation/tabBar';
import {
  FILTER_DETENTS,
  NO_FILTERS,
  activeCount,
  setFilterCard,
  setMapFilters,
  shownLine,
  stepDetent,
  toggle,
  useFilterCard,
  useMapFilters,
  type FilterDetent,
} from './mapFilters';

const CLASSES = Object.keys(suitability) as SuitabilityClass[];
/** The open sheet stops at this much of the screen, then scrolls. */
const MAX_SHARE = 0.75;

/** "Unsuitable" on the map means none of the five suit: say so on the chip. */
export const classLabel = (cls: SuitabilityClass) => (cls === 'unsuitable' ? 'None suit' : suitability[cls].label);

interface Props {
  points: readonly SurveyMapPoint[];
  shown: number;
  /** Drawn just above the sheet's top edge, moving with it (the map's attribution, a banner). */
  above?: React.ReactNode;
  /** How much of the screen the sheet covers at rest, so the map frames pins above it. */
  onRestHeight?: (height: number) => void;
}

interface Measures {
  /** Grabber and title. */
  head: number;
  /** Down to the end of the suitability chips. */
  peek: number;
  /** Every group. */
  body: number;
  /** The tab bar's room under the sheet. */
  spacer: number;
}

export function MapFilterCard({ points, shown, above, onRestHeight }: Props): React.ReactElement {
  const s = useStyles();
  const { reduceMotion } = useTheme();
  const { height: screenHeight } = useWindowDimensions();
  const filters = useMapFilters();
  const { detent } = useFilterCard();
  const count = activeCount(filters);
  const summary = count > 0 ? shownLine(shown, points.length) : 'All surveys';
  const scrollRef = useRef<ScrollViewInstance>(null);

  const [m, setM] = useState<Measures>({ head: 0, peek: 0, body: 0, spacer: -1 });
  const measure = (key: keyof Measures) => (e: LayoutChangeEvent | number) => {
    const value = typeof e === 'number' ? e : e.nativeEvent.layout.height;
    setM(prev => (Math.abs(prev[key] - value) < 0.5 ? prev : { ...prev, [key]: value }));
  };
  const measured = m.head > 0 && m.body > 0 && m.spacer >= 0;

  // Heights from the screen's bottom edge, and the sheet's own height.
  const geometry = useMemo(() => {
    const maxBody = Math.max(m.peek, screenHeight * MAX_SHARE - m.head - m.spacer);
    const body = Math.min(m.body, maxBody);
    const shownHeight = { closed: m.head + m.spacer, peek: m.head + Math.min(m.peek, body) + m.spacer, open: m.head + body + m.spacer };
    const total = shownHeight.open;
    const target = (d: FilterDetent) => total - shownHeight[d];
    return { maxBody, total, shownHeight, target };
  }, [m, screenHeight]);
  const geo = useRef(geometry);
  geo.current = geometry;
  const current = useRef(detent);
  current.current = detent;

  // The sheet slides down by how much of it is hidden. Off screen until measured.
  const offset = useRef(new Animated.Value(screenHeight)).current;
  const ready = useRef(new Animated.Value(0)).current;

  const animateTo = useCallback(
    (to: FilterDetent, velocity = 0) => {
      const toValue = geo.current.target(to);
      (reduceMotion
        ? Animated.timing(offset, { toValue, duration: motion.exit.duration, easing: Easing.out(Easing.quad), useNativeDriver: true })
        : Animated.spring(offset, {
            toValue,
            velocity,
            useNativeDriver: true,
            ...springConfig(velocity ? motion.sheetRelease : motion.sheetPresent),
          })
      ).start();
      if (to !== 'open') scrollRef.current?.scrollTo({ y: 0, animated: false });
    },
    [offset, reduceMotion],
  );

  const settle = useCallback(
    (to: FilterDetent, velocity = 0) => {
      if (to !== current.current) {
        haptics.selection();
        setFilterCard({ detent: to });
      }
      animateTo(to, velocity);
    },
    [animateTo],
  );

  // Measured or re-measured (chips wrap differently, a count changes): sit at the detent.
  useEffect(() => {
    if (!measured) return;
    offset.setValue(geometry.target(current.current));
    ready.setValue(1);
  }, [measured, geometry, offset, ready]);

  // A detent chosen elsewhere (VoiceOver, the head's tap) animates here.
  const settled = useRef(detent);
  useEffect(() => {
    if (!measured || settled.current === detent) return;
    settled.current = detent;
    animateTo(detent);
  }, [detent, measured, animateTo]);

  useEffect(() => {
    if (measured) onRestHeight?.(geometry.shownHeight[detent]);
  }, [measured, geometry, detent, onRestHeight]);

  const start = useRef(0);
  const pan = useMemo(
    () =>
      PanResponder.create({
        // Taps go to the head and Clear filters; a vertical drag takes over.
        onMoveShouldSetPanResponderCapture: (_, g) => Math.abs(g.dy) > 6 && Math.abs(g.dy) > Math.abs(g.dx),
        onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dy) > 6 && Math.abs(g.dy) > Math.abs(g.dx),
        onPanResponderGrant: () =>
          offset.stopAnimation(value => {
            start.current = value;
          }),
        onPanResponderMove: (_, g) => {
          const { target, total } = geo.current;
          const top = target('open');
          const bottom = target('closed');
          const raw = start.current + g.dy;
          // Past either end it stretches, never a hard stop.
          offset.setValue(
            raw < top ? top + rubberBand(raw - top, total) : raw > bottom ? bottom + rubberBand(raw - bottom, total) : raw,
          );
        },
        onPanResponderRelease: (_, g) => {
          const { target } = geo.current;
          const landing = projectRelease(start.current + g.dy, g.vy * 1000);
          const nearest = FILTER_DETENTS.reduce((best, d) =>
            Math.abs(target(d) - landing) < Math.abs(target(best) - landing) ? d : best,
          );
          settled.current = nearest;
          settle(nearest, g.vy);
        },
        onPanResponderTerminate: () => animateTo(current.current),
      }),
    [offset, settle, animateTo],
  );

  const choose = (to: FilterDetent) => {
    settled.current = to;
    settle(to);
  };
  const tapHead = () => choose(detent === 'closed' ? 'peek' : detent === 'peek' ? 'open' : 'peek');
  const onAction = (e: AccessibilityActionEvent) => {
    if (e.nativeEvent.actionName === 'expand') choose(stepDetent(detent, 1));
    if (e.nativeEvent.actionName === 'collapse') choose(stepDetent(detent, -1));
  };
  const actions = [
    ...(detent !== 'open' ? [{ name: 'expand', label: 'Show more filters' }] : []),
    ...(detent !== 'closed' ? [{ name: 'collapse', label: 'Show fewer filters' }] : []),
  ];

  // Groups below the sheet's height fade as it drops past them.
  const between = (a: number, b: number) => [Math.min(a, b - 1), b];
  const legendOpacity = offset.interpolate({
    inputRange: between(geometry.target('peek'), geometry.target('closed')),
    outputRange: [1, 0],
    extrapolate: 'clamp',
  });
  const moreOpacity = offset.interpolate({
    inputRange: between(geometry.target('open'), geometry.target('peek')),
    outputRange: [1, 0],
    extrapolate: 'clamp',
  });
  const hidden = (visible: boolean) =>
    visible
      ? null
      : ({ accessibilityElementsHidden: true, importantForAccessibility: 'no-hide-descendants', pointerEvents: 'none' } as const);

  return (
    <Animated.View
      style={[s.wrap, { opacity: ready, transform: [{ translateY: offset }] }]}
      pointerEvents="box-none"
      testID="filter-sheet"
    >
      {above ? (
        <View style={s.above} pointerEvents="box-none">
          {above}
        </View>
      ) : null}
      <Material kind="float" style={s.sheet}>
        <View {...pan.panHandlers} onLayout={measure('head')} style={s.head}>
          <View style={s.grabber} />
          <View style={s.headRow}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Filters. ${summary}`}
              accessibilityHint="Drag or tap to show more or fewer filters"
              accessibilityState={{ expanded: detent !== 'closed' }}
              accessibilityValue={{ text: detent === 'closed' ? 'Hidden' : detent === 'peek' ? 'Suitability' : 'All filters' }}
              accessibilityActions={actions}
              onAccessibilityAction={onAction}
              onPress={withTap(tapHead)}
              style={({ pressed }) => [s.title, pressed ? s.pressed : null]}
            >
              <Text variant="title2" weight="700" accessibilityRole="header">
                Filters
              </Text>
              <Text variant="subhead" weight="400" color="slate" tabular>
                {summary}
              </Text>
            </Pressable>
            {count > 0 ? (
              <Button label="Clear filters" variant="plain" size="compact" fit onPress={() => setMapFilters(NO_FILTERS)} />
            ) : null}
          </View>
        </View>

        <ScrollView
          ref={scrollRef}
          style={{ maxHeight: geometry.maxBody }}
          scrollEnabled={detent === 'open'}
          showsVerticalScrollIndicator={detent === 'open'}
          onContentSizeChange={(_, h) => measure('body')(h)}
          testID="filter-body"
        >
          <View style={s.body}>
            <Animated.View
              style={[s.group, { opacity: legendOpacity }]}
              onLayout={e => measure('peek')(e.nativeEvent.layout.y + e.nativeEvent.layout.height + space[24])}
              {...hidden(detent !== 'closed')}
            >
              <GroupTitle title="Suitability" on={filters.classes.length} />
              <View style={s.chips}>
                {CLASSES.map(cls => (
                  <Chip
                    key={cls}
                    label={classLabel(cls)}
                    leading={<SuitabilityGlyph cls={cls} size={24} />}
                    selected={filters.classes.includes(cls)}
                    onPress={() => setMapFilters({ ...filters, classes: toggle(filters.classes, cls) })}
                  />
                ))}
              </View>
            </Animated.View>

            <Animated.View style={[s.more, { opacity: moreOpacity }]} {...hidden(detent === 'open')}>
              <View style={s.group}>
                <GroupTitle title="Suits this fish" on={filters.species.length} />
                <View style={s.chips}>
                  {SPECIES.map(sp => (
                    <Chip
                      key={sp.id}
                      label={sp.localName}
                      leading={<FishTile species={sp.id} size={28} shape="circle" />}
                      selected={filters.species.includes(sp.id)}
                      onPress={() => setMapFilters({ ...filters, species: toggle(filters.species, sp.id) })}
                    />
                  ))}
                </View>
              </View>
              <View style={s.group}>
                <GroupTitle title="Water body" on={filters.waterBodies.length} />
                <View style={s.chips}>
                  {WATER_BODY_OPTIONS.map(option => (
                    <Chip
                      key={option.value}
                      label={option.label}
                      count={points.filter(p => p.waterBodyType === option.value).length}
                      selected={filters.waterBodies.includes(option.value)}
                      onPress={() => setMapFilters({ ...filters, waterBodies: toggle(filters.waterBodies, option.value) })}
                    />
                  ))}
                </View>
              </View>
            </Animated.View>
          </View>
        </ScrollView>

        <TabBarSpacer onLayout={measure('spacer')} />
      </Material>
    </Animated.View>
  );
}

function GroupTitle({ title, on }: { title: string; on: number }) {
  const s = useStyles();
  return (
    <View style={s.groupTitle}>
      <Text variant="headline" accessibilityRole="header">
        {title}
      </Text>
      {on > 0 ? (
        <Text variant="subhead" weight="400" color="slate" tabular>
          {`${on} on`}
        </Text>
      ) : null}
    </View>
  );
}

const useStyles = createStyles(t => ({
  wrap: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  above: { position: 'absolute', left: space[16], right: space[16], bottom: '100%', paddingBottom: space[8], gap: space[8] },
  sheet: {
    borderTopLeftRadius: radius.hero,
    borderTopRightRadius: radius.hero,
    ...shape.continuous,
    overflow: 'hidden',
    ...elevation.sheet,
  },
  head: { paddingTop: space[8], paddingBottom: space[16], paddingHorizontal: space[16], gap: space[8] },
  grabber: {
    alignSelf: 'center',
    width: space[32],
    height: space[4],
    borderRadius: radius.full,
    backgroundColor: t.colors.hairline,
  },
  headRow: { flexDirection: 'row', alignItems: 'center', gap: space[12] },
  title: {
    flex: 1,
    justifyContent: 'center',
    gap: space[4],
    minHeight: touch.primary,
    paddingHorizontal: space[4],
    borderRadius: radius.control,
    ...shape.continuous,
  },
  pressed: { backgroundColor: t.colors.pressed },
  body: { paddingHorizontal: space.gutter, paddingBottom: space[24], gap: space[24] },
  more: { gap: space[24] },
  group: { gap: space[12] },
  groupTitle: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: space[8] },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space[8] },
}));
