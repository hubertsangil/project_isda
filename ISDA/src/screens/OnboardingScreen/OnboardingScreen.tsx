/**
 * OnboardingScreen — "How Linaw works" (DESIGN_SYSTEM v1.0 §7 · Onboarding).
 *
 * Everything a first-time user needs before the first check, in five short
 * pages on the Lagoon brand surface: what Linaw does, the three steps, how to
 * take a photo it can read, the five fish, and what it can't measure (with
 * offline use and where the data lives). One idea per page, words over
 * pictures that explain, a lime forward button, and a progress bar.
 *
 * Not a carousel: pages change only on Next, Back or a deliberate swipe;
 * only the current page is on screen (and in the accessibility tree), and
 * Skip goes to the limits page, so no one starts without seeing them.
 *
 * - `welcome` (signed out): ends on Create account · I already have an account.
 * - `guide` (from Home's "?" or Settings): a close button, ends on Done.
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  PanResponder,
  ScrollView,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Button,
  FishTile,
  Icon,
  IconButton,
  PhoneScene,
  Text,
  WaterScene,
  type IconName,
} from '../../components';
import { createStyles, fixedColors, inset, motion, radius, shape, space, touch, useTheme } from '../../theme';
import { SPECIES } from '../SpeciesScreen/speciesInfo';

type Mode = 'welcome' | 'guide';

interface Props {
  mode?: Mode;
  /** Welcome: the last page's primary action. */
  onCreateAccount?: () => void;
  /** Welcome: "I already have an account", on the first and last pages. */
  onSignIn?: () => void;
  /** Guide: close or Done. */
  onDone?: () => void;
}

type ViewRef = React.ComponentRef<typeof View>;

const PAGES = ['intro', 'steps', 'photo', 'fish', 'limits'] as const;
type Page = (typeof PAGES)[number];
const LAST = PAGES.length - 1;
/** A swipe this far (pt) turns the page. */
const SWIPE = 56;

const STEPS = [
  { title: 'Photograph the water', detail: 'Linaw notes the water’s colour and where you are.' },
  {
    title: 'Add temperature and salinity',
    detail: 'Measure them, or use the defaults: 28 °C and fresh water. Defaults are marked Assumed.',
  },
  { title: 'See which fish suit it', detail: 'All five are ranked, best first, with what holds each one back.' },
];

const TIPS: { icon: IconName; title: string; detail: string }[] = [
  { icon: 'sun', title: 'Sun behind you', detail: 'Keep your shadow out of the frame.' },
  { icon: 'tilt', title: 'Tilt down about 40°', detail: 'Not straight down, not at the horizon.' },
  { icon: 'frame', title: 'Only water in the frame', detail: 'No sky, shore, plants or shade.' },
  { icon: 'standBack', title: 'Stand back from the edge', detail: 'The bottom shouldn’t show through.' },
];

const CANT_MEASURE = ['Dissolved oxygen', 'pH, ammonia and contaminants', 'Lab turbidity (NTU): cloudiness is only relative'];

/** White text on the brand surface. */
function T(props: React.ComponentProps<typeof Text> & { soft?: boolean }) {
  const { colors } = useTheme();
  const { soft, ...rest } = props;
  return <Text tint={soft ? colors.onBrandSecondary : colors.onBrand} {...rest} />;
}

function Heading({ title, body, titleRef, display }: { title: string; body?: string; titleRef: React.Ref<ViewRef>; display?: boolean }) {
  const s = useStyles();
  return (
    <View style={s.heading}>
      <View ref={titleRef} accessible accessibilityRole="header" accessibilityLabel={title}>
        <T variant={display ? 'display' : 'title1'}>{title}</T>
      </View>
      {body ? <T variant="body">{body}</T> : null}
    </View>
  );
}

function Progress({ page }: { page: number }) {
  const s = useStyles();
  const { colors } = useTheme();
  return (
    <View
      style={s.progress}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={`Step ${page + 1} of ${PAGES.length}`}
      accessibilityValue={{ min: 1, max: PAGES.length, now: page + 1 }}
    >
      {PAGES.map((p, i) => (
        <View key={p} style={[s.segment, { backgroundColor: i <= page ? colors.signal : fixedColors.brandTrack }]} />
      ))}
    </View>
  );
}

export function OnboardingScreen({ mode = 'welcome', onCreateAccount, onSignIn, onDone }: Props): React.ReactElement {
  const s = useStyles();
  const { reduceMotion } = useTheme();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const [page, setPage] = useState(0);
  const enter = useRef(new Animated.Value(1)).current;
  const direction = useRef(1);
  const titleRef = useRef<ViewRef>(null);
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const pageRef = useRef(0);
  pageRef.current = page;

  const go = (to: number) => {
    if (to < 0 || to > LAST || to === pageRef.current) return;
    direction.current = to > pageRef.current ? 1 : -1;
    enter.setValue(0);
    setPage(to);
    Animated.timing(enter, {
      toValue: 1,
      duration: reduceMotion ? motion.crossfade.duration : motion.page.duration,
      easing: motion.page.easing,
      useNativeDriver: true,
    }).start();
  };
  const goRef = useRef(go);
  goRef.current = go;

  // A new page starts at its top, and a screen reader starts at its title.
  useEffect(() => {
    scrollRef.current?.scrollTo({ y: 0, animated: false });
    const node = titleRef.current;
    if (node) {
      try {
        AccessibilityInfo.sendAccessibilityEvent?.(node, 'focus');
      } catch {
        // Not available (tests): reading order still starts at the title.
      }
    }
  }, [page]);

  const pan = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 24 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5,
        onPanResponderRelease: (_, g) => {
          if (g.dx <= -SWIPE) goRef.current(pageRef.current + 1);
          else if (g.dx >= SWIPE) goRef.current(pageRef.current - 1);
        },
      }),
    [],
  );

  const current: Page = PAGES[page];
  const artHeight = Math.min(300, Math.round(height * 0.34));
  const pageStyle = {
    opacity: enter,
    transform: reduceMotion
      ? []
      : [{ translateX: enter.interpolate({ inputRange: [0, 1], outputRange: [direction.current * motion.page.shift, 0] }) }],
  };

  const renderPage = () => {
    switch (current) {
      case 'intro':
        return (
          <>
            <WaterScene width={width} height={artHeight} fish="tilapia_nile" animated waterline={0.42} style={s.bleed} />
            <View style={s.body}>
              <T variant="headline" soft>
                Linaw
              </T>
              <Heading
                display
                titleRef={titleRef}
                title="Know your water before you stock it."
                body="Linaw checks a pond, river or lake from one photo and two readings, then shows which of five common fish suit it."
              />
            </View>
          </>
        );
      case 'steps':
        return (
          <>
            <PhoneScene width={width - space.gutter * 2} height={Math.round(artHeight * 0.8)} style={s.art} />
            <View style={s.body}>
              <Heading titleRef={titleRef} title="Three steps, about two minutes" />
              <View style={s.list}>
                {STEPS.map((step, i) => (
                  <View key={step.title} style={s.row} accessible accessibilityLabel={`Step ${i + 1}: ${step.title}. ${step.detail}`}>
                    <View style={s.number}>
                      <Text variant="headline" color="onSignal" tabular>
                        {i + 1}
                      </Text>
                    </View>
                    <View style={s.flex}>
                      <T variant="headline">{step.title}</T>
                      <T variant="callout" soft>
                        {step.detail}
                      </T>
                    </View>
                  </View>
                ))}
              </View>
            </View>
          </>
        );
      case 'photo':
        return (
          <View style={[s.body, s.bodyTop]}>
            <Heading
              titleRef={titleRef}
              title="Take a photo Linaw can read"
              body="Four habits make the reading trustworthy. They’re on the camera screen too, under Photo tips."
            />
            <View style={s.tips}>
              {TIPS.map(tip => (
                <View key={tip.title} style={s.tip} accessible accessibilityLabel={`${tip.title}. ${tip.detail}`}>
                  <View style={s.tipIcon}>
                    <Icon name={tip.icon} size={26} tint={fixedColors.white} strokeWidth={2} />
                  </View>
                  <T variant="headline">{tip.title}</T>
                  <T variant="callout" soft>
                    {tip.detail}
                  </T>
                </View>
              ))}
            </View>
          </View>
        );
      case 'fish':
        return (
          <View style={[s.body, s.bodyTop]}>
            <Heading
              titleRef={titleRef}
              title="Five fish, ranked for your water"
              body="Linaw knows the temperature and salinity each one does best in, from published studies."
            />
            <View style={s.list}>
              {SPECIES.map(sp => (
                <View key={sp.id} style={s.fishRow} accessible accessibilityLabel={`${sp.localName}, ${sp.commonName}`}>
                  <FishTile species={sp.id} size={FISH_TILE} />
                  <View style={s.flex}>
                    <T variant="headline">{sp.localName}</T>
                    <T variant="subhead" soft>
                      {sp.commonName}
                    </T>
                  </View>
                </View>
              ))}
            </View>
          </View>
        );
      case 'limits':
        return (
          <View style={[s.body, s.bodyTop]}>
            <Heading
              titleRef={titleRef}
              title="A guide, not a lab test"
              body="Linaw can’t measure everything fish need. Before you stock, check with your MAO or BFAR officer."
            />
            <View style={s.panel}>
              <T variant="callout" weight="600">
                What Linaw can’t measure
              </T>
              {CANT_MEASURE.map(item => (
                <View key={item} style={s.cant}>
                  <Icon name="notMeasured" size={20} tint={fixedColors.white} strokeWidth={1.8} />
                  <T variant="callout" style={s.flex}>
                    {item}
                  </T>
                </View>
              ))}
            </View>
            <View style={s.list}>
              <View style={s.row} accessible>
                <View style={s.well}>
                  <Icon name="wifiOff" size={22} tint={fixedColors.white} strokeWidth={2} />
                </View>
                <View style={s.flex}>
                  <T variant="headline">Works without signal</T>
                  <T variant="callout" soft>
                    Checks, results and the five fish all work offline. Save your area’s map before you go.
                  </T>
                </View>
              </View>
              <View style={s.row} accessible>
                <View style={s.well}>
                  <Icon name="lock" size={22} tint={fixedColors.white} strokeWidth={2} />
                </View>
                <View style={s.flex}>
                  <T variant="headline">Your surveys stay on this phone</T>
                  <T variant="callout" soft>
                    Backup is off unless you turn it on, and it never includes photos.
                  </T>
                </View>
              </View>
            </View>
          </View>
        );
    }
  };

  const isLast = page === LAST;
  const primary = isLast
    ? mode === 'guide'
      ? { label: 'Done', onPress: () => onDone?.() }
      : { label: 'Create account', onPress: () => onCreateAccount?.() }
    : { label: page === 0 ? 'See how it works' : 'Next', onPress: () => go(page + 1) };

  return (
    <View style={s.screen} testID="onboarding">
      <View style={[s.top, { paddingTop: insets.top + space[8] }]}>
        <View style={s.topRow}>
          {page > 0 ? (
            <IconButton icon="chevronLeft" tone="onBrand" accessibilityLabel="Back" onPress={() => go(page - 1)} />
          ) : (
            <View style={s.topSlot} />
          )}
          <View style={s.flex} />
          {mode === 'guide' ? (
            <IconButton icon="close" tone="onBrand" accessibilityLabel="Close" onPress={() => onDone?.()} />
          ) : !isLast ? (
            <Button label="Skip" variant="plain" tone="onBrand" size="compact" fit onPress={() => go(LAST)} />
          ) : (
            <View style={s.topSlot} />
          )}
        </View>
        <Progress page={page} />
      </View>

      <Animated.View style={[s.flex, pageStyle]} {...pan.panHandlers}>
        <ScrollView ref={scrollRef} contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
          {renderPage()}
        </ScrollView>
      </Animated.View>

      <View style={[s.actions, { paddingBottom: Math.max(insets.bottom, space[16]) + space[8] }]}>
        <Button label={primary.label} variant="signal" onPress={primary.onPress} />
        {mode === 'welcome' && (page === 0 || isLast) ? (
          <Button label="I already have an account" variant="plain" tone="onBrand" onPress={() => onSignIn?.()} />
        ) : null}
      </View>
    </View>
  );
}

const FISH_TILE = 60;
const SEGMENT = 4;

const useStyles = createStyles(t => ({
  screen: { flex: 1, backgroundColor: t.colors.brand },
  flex: { flex: 1 },
  top: { paddingHorizontal: space.gutter, gap: space[12], paddingBottom: space[8] },
  topRow: { flexDirection: 'row', alignItems: 'center', minHeight: touch.min },
  topSlot: { width: touch.min, height: touch.min },
  progress: { flexDirection: 'row', gap: space[4] },
  /** Progress segment: a 4 pt bar, not a target (the bar has no buttons). */
  segment: { flex: 1, height: SEGMENT, borderRadius: radius.full },
  scroll: { flexGrow: 1, paddingBottom: space[16] },
  bleed: { marginTop: space[8] },
  art: { alignSelf: 'center', marginTop: space[16] },
  body: { paddingHorizontal: space.gutter, gap: space[24], paddingTop: space[16] },
  bodyTop: { paddingTop: space[24] },
  heading: { gap: space[12] },
  list: { gap: space[16] },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: inset.rowCompact },
  number: {
    width: 36,
    height: 36,
    borderRadius: radius.full,
    backgroundColor: t.colors.signal,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tips: { flexDirection: 'row', flexWrap: 'wrap', gap: space[12] },
  tip: {
    flexBasis: '46%',
    flexGrow: 1,
    gap: space[8],
    padding: space[16],
    borderRadius: radius.card,
    backgroundColor: fixedColors.brandRaised,
    ...shape.continuous,
  },
  tipIcon: {
    width: touch.min,
    height: touch.min,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: fixedColors.brandRaised,
  },
  fishRow: { flexDirection: 'row', alignItems: 'center', gap: inset.rowCompact },
  panel: {
    gap: space[12],
    padding: inset.card,
    borderRadius: radius.card,
    backgroundColor: fixedColors.brandRaised,
    ...shape.continuous,
  },
  cant: { flexDirection: 'row', alignItems: 'center', gap: inset.tight },
  well: {
    width: touch.min,
    height: touch.min,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: fixedColors.brandRaised,
  },
  actions: { paddingHorizontal: space.gutter, paddingTop: space[12], gap: space[4] },
}));
