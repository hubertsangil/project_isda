/**
 * HomeScreen — the Home tab (DESIGN_SYSTEM v1.0 §7 · Home).
 *
 * One display headline, then the capture hero: the screen's one big action,
 * the whole card a button. Under it, "Your first check" until there is a
 * survey (the first assessment is the tutorial), then the latest checks; then
 * the five fish. Offline shows as a chip under the header: checks still work.
 */

import React, { useCallback, useState } from 'react';
import { Pressable, ScrollView, View, useWindowDimensions } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useNetInfo } from '@react-native-community/netinfo';
import {
  Button,
  Card,
  Enter,
  FishIllustration,
  FishTile,
  Icon,
  IconButton,
  PressableScale,
  SectionHeader,
  SkeletonBlock,
  StatusBarScrim,
  Text,
  WaterScene,
} from '../../components';
import {
  createStyles,
  elevation,
  hairline,
  inset,
  lanes,
  radius,
  shape,
  space,
  speciesTintFor,
  touch,
  useTheme,
  withTap,
} from '../../theme';
import { useTabScreenInsets } from '../../app/navigation/tabBar';
import { useHistorySource } from '../SurveyHistoryScreen/useHistorySource';
import { formatCapturedAt, resultLine, waterBodyLabel } from '../SurveyHistoryScreen/historyFormat';
import type { SurveyHistoryItem, SurveyHistorySource } from '../../services/surveyHistoryV2';
import { SPECIES, speciesIdOf } from '../SpeciesScreen/speciesInfo';

interface Props {
  onStart: () => void;
  onPhotoTips: () => void;
  /** "How Linaw works": the onboarding guide again. */
  onGuide: () => void;
  onSettings: () => void;
  onOpenSurvey: (surveyId: string) => void;
  onSeeHistory: () => void;
  onOpenFish: (speciesId: string) => void;
  onSeeFish: () => void;
  /** Injected in tests; otherwise the signed-in account's surveys. */
  source?: SurveyHistorySource;
  /** The clock, for the greeting (tests). */
  now?: () => Date;
}

type Recent = { status: 'loading' } | { status: 'ready'; items: SurveyHistoryItem[] } | { status: 'error' };

const RECENT_COUNT = 3;
const HERO_HEIGHT = 236;
/** Where the water starts at the default text size, as a share of the height. */
const HERO_WATERLINE = 0.52;

export function greetingFor(date: Date): string {
  const h = date.getHours();
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

/** The capture hero: Lagoon water scene, the title, and the lime shutter. The whole card starts an assessment. */
function CaptureHero({ width, onStart }: { width: number; onStart: () => void }) {
  const s = useStyles();
  const { colors } = useTheme();
  // The water starts under the words: larger text pushes it down and the card grows, so they never cross.
  const [waterTop, setWaterTop] = useState(HERO_HEIGHT * HERO_WATERLINE);
  const height = waterTop + HERO_HEIGHT * (1 - HERO_WATERLINE);
  return (
      <PressableScale
        scaleTo={0.98}
        outerStyle={s.heroWrap}
        accessibilityRole="button"
        accessibilityLabel="Check your water, start assessment"
        accessibilityHint="Opens the camera. About 2 minutes, and it works offline."
        onPress={withTap(onStart)}
        style={[s.hero, { height }]}
        testID="home-capture"
      >
        <WaterScene width={width} height={height} fish="tilapia_nile" waterline={waterTop / height} style={s.heroArt} />
        <View
          style={s.heroText}
          onLayout={e => setWaterTop(Math.max(HERO_HEIGHT * HERO_WATERLINE, Math.ceil(e.nativeEvent.layout.height)))}
        >
          <Text variant="title1" tint={colors.onBrand}>
            Check your water
          </Text>
          <Text variant="subhead" weight="500" tint={colors.onBrandSecondary}>
            Take a photo · about 2 minutes
          </Text>
        </View>
        <View style={s.shutter}>
          <Icon name="camera" size={28} color="onSignal" strokeWidth={2.2} />
        </View>
      </PressableScale>
  );
}

const FIRST_STEPS = [
  { title: 'Photograph the water', detail: 'Sun behind you, only water in the frame.' },
  { title: 'Add temperature and salinity', detail: 'Measure them, or use the defaults, marked Assumed.' },
  { title: 'See which fish suit it', detail: 'Best to worst, with what holds each one back.' },
];

/** First run: the three steps, so the first assessment teaches itself. */
function FirstCheck({ onPhotoTips, onGuide }: { onPhotoTips: () => void; onGuide: () => void }) {
  const s = useStyles();
  return (
    <Card>
      <View style={s.firstHead}>
        <Text variant="title3" accessibilityRole="header">
          Your first check
        </Text>
        <Text variant="callout" color="slate">
          Three steps. You can do it without signal.
        </Text>
      </View>
      <View style={s.steps}>
        {FIRST_STEPS.map((step, i) => (
          <View key={step.title} style={s.step} accessible accessibilityLabel={`Step ${i + 1}: ${step.title}. ${step.detail}`}>
            <View style={s.stepNumber}>
              <Text variant="headline" color="onAccent" tabular>
                {i + 1}
              </Text>
            </View>
            <View style={s.flex}>
              <Text variant="headline">{step.title}</Text>
              <Text variant="callout" color="slate">
                {step.detail}
              </Text>
            </View>
          </View>
        ))}
      </View>
      <View style={s.links}>
        <Button label="Photo tips" variant="secondary" size="compact" fit icon="sun" onPress={onPhotoTips} />
        <Button label="How Linaw works" variant="plain" size="compact" fit onPress={onGuide} />
      </View>
    </Card>
  );
}

function RecentRow({ item, last, onPress }: { item: SurveyHistoryItem; last: boolean; onPress: () => void }) {
  const s = useStyles();
  const species = item.top && !item.allUnsuitable ? speciesIdOf(item.top) : 'generic';
  const meta = `${waterBodyLabel(item.waterBodyType)} · ${formatCapturedAt(item.capturedAt)}`;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${resultLine(item)}. ${meta}`}
      accessibilityHint="Opens the survey"
      onPress={withTap(onPress)}
      style={({ pressed }) => [s.recent, last ? null : s.recentRule, pressed ? s.pressed : null]}
    >
      <FishTile species={species} size={lanes.fish} />
      <View style={s.flex}>
        <Text variant="headline">
          {resultLine(item)}
        </Text>
        <Text variant="subhead" weight="400" color="slate">
          {meta}
        </Text>
      </View>
      <Icon name="chevronRight" size={20} color="slate" />
    </Pressable>
  );
}


function FishCard({ id, onPress }: { id: string; onPress: () => void }) {
  const s = useStyles();
  const { scheme } = useTheme();
  const names = SPECIES.find(sp => sp.id === id);
  if (!names) return null;
  return (
    <PressableScale
      scaleTo={0.96}
      accessibilityRole="button"
      accessibilityLabel={`${names.localName}, ${names.commonName}`}
      accessibilityHint="Opens the fish"
      onPress={withTap(onPress)}
      style={({ pressed }) => [s.fishCard, pressed ? s.fishPressed : null]}
    >
      <View style={[s.fishArt, { backgroundColor: speciesTintFor(id, scheme) }]}>
        <FishIllustration species={id} width={FISH_CARD - space[24]} />
      </View>
      <View style={s.fishText}>
        <Text variant="headline" numberOfLines={2}>
          {names.localName}
        </Text>
        <Text variant="subhead" weight="400" color="slate" numberOfLines={2}>
          {names.commonName}
        </Text>
      </View>
    </PressableScale>
  );
}

const FISH_CARD = 156;

export function HomeScreen({
  onStart,
  onPhotoTips,
  onGuide,
  onSettings,
  onOpenSurvey,
  onSeeHistory,
  onOpenFish,
  onSeeFish,
  source: injected,
  now = () => new Date(),
}: Props): React.ReactElement {
  const s = useStyles();
  const insets = useTabScreenInsets();
  const { width } = useWindowDimensions();
  const { isConnected } = useNetInfo();
  const source = useHistorySource(injected);
  const [recent, setRecent] = useState<Recent>({ status: 'loading' });

  useFocusEffect(
    useCallback(() => {
      let active = true;
      if (source) {
        source
          .list()
          .then(page => active && setRecent({ status: 'ready', items: page.items.slice(0, RECENT_COUNT) }))
          .catch(() => active && setRecent({ status: 'error' }));
      }
      return () => {
        active = false;
      };
    }, [source]),
  );

  const heroWidth = width - space.gutter * 2;

  return (
    <View style={s.screen}>
      <ScrollView
        style={s.flex}
        contentContainerStyle={[s.content, { paddingTop: insets.top, paddingBottom: insets.bottom }]}
        {...insets.scroll}
      >
        <Enter index={0}>
        <View style={s.header}>
          <View style={s.flex}>
            <Text variant="subhead" weight="500" color="slate">
              {greetingFor(now())}
            </Text>
          </View>
          <IconButton icon="help" accessibilityLabel="How Linaw works" onPress={onGuide} />
          <IconButton icon="user" accessibilityLabel="Settings" onPress={onSettings} />
        </View>
        </Enter>

        <Enter index={1} style={s.titleBlock}>
          <Text variant="display" accessibilityRole="header">
            Which fish suit your water?
          </Text>
          {isConnected === false ? (
            <View style={s.offline} accessibilityRole="text">
              <Icon name="wifiOff" size={16} color="slate" strokeWidth={1.8} />
              <Text variant="subhead">Offline · checks still work</Text>
            </View>
          ) : null}
        </Enter>

        <Enter index={2}>
          <CaptureHero width={heroWidth} onStart={onStart} />
        </Enter>

        {/* Keyed by status, so the loaded checks fade in over where the skeleton was. */}
        <Enter index={3} key={recent.status}>
        {recent.status === 'loading' ? (
          <SkeletonBlock height={132} />
        ) : recent.status === 'ready' && recent.items.length === 0 ? (
          <FirstCheck onPhotoTips={onPhotoTips} onGuide={onGuide} />
        ) : (
          <View style={s.section}>
            <SectionHeader
              title="Latest checks"
              action={{ label: 'See all', onPress: onSeeHistory, accessibilityLabel: 'See all surveys' }}
            />
            {recent.status === 'ready' ? (
              <Card padding="none" style={s.recentCard}>
                {recent.items.map((item, i) => (
                  <RecentRow
                    key={item.id}
                    item={item}
                    last={i === recent.items.length - 1}
                    onPress={() => onOpenSurvey(item.id)}
                  />
                ))}
              </Card>
            ) : (
              <Text variant="callout" color="slate">
                Couldn’t load your latest checks. They’re safe in History.
              </Text>
            )}
          </View>
        )}
        </Enter>

        <Enter index={4} style={s.section}>
          <SectionHeader
            title="The five fish"
            subtitle="What each one needs from the water"
            action={{ label: 'See all', onPress: onSeeFish, accessibilityLabel: 'See all fish' }}
          />
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={s.fishRail}
            contentContainerStyle={s.fishRow}
            accessibilityLabel="The five fish"
          >
            {SPECIES.map((sp, i) => (
              <Enter key={sp.id} index={5 + i}>
                <FishCard id={sp.id} onPress={() => onOpenFish(sp.id)} />
              </Enter>
            ))}
          </ScrollView>
        </Enter>
      </ScrollView>
      <StatusBarScrim />
    </View>
  );
}

const SHUTTER = 60;

const useStyles = createStyles(t => ({
  screen: { flex: 1, backgroundColor: t.colors.bg },
  content: { gap: space[24], paddingHorizontal: space.gutter },
  flex: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: space[8] },
  titleBlock: { gap: space[12], marginTop: -space[8] },
  offline: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: space[8],
    minHeight: touch.chip,
    paddingHorizontal: space[12],
    borderRadius: radius.full,
    backgroundColor: t.colors.surface,
  },
  heroWrap: { borderRadius: radius.hero, ...shape.continuous, ...(t.scheme === 'light' ? elevation.card : null) },
  hero: {
    borderRadius: radius.hero,
    overflow: 'hidden',
    backgroundColor: t.colors.brand,
    ...shape.continuous,
  },
  heroArt: { position: 'absolute', left: 0, top: 0 },
  heroText: { padding: space[24], paddingBottom: space[12], paddingRight: space[64] + space[16], gap: space[4] },
  shutter: {
    position: 'absolute',
    right: space[16],
    bottom: space[16],
    width: SHUTTER,
    height: SHUTTER,
    borderRadius: radius.full,
    backgroundColor: t.colors.signal,
    alignItems: 'center',
    justifyContent: 'center',
    ...elevation.floatControl,
  },
  firstHead: { gap: space[4] },
  steps: { gap: space[16], paddingVertical: space[4] },
  step: { flexDirection: 'row', gap: inset.rowCompact, alignItems: 'flex-start' },
  stepNumber: {
    width: 32,
    height: 32,
    borderRadius: radius.full,
    backgroundColor: t.colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  links: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space[8] },
  section: { gap: space[12] },
  recentCard: { overflow: 'hidden' },
  recent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: inset.rowCompact,
    minHeight: touch.primary + space[16],
    paddingVertical: space[12],
    paddingHorizontal: space[16],
  },
  recentRule: { borderBottomWidth: hairline, borderBottomColor: t.colors.hairline },
  pressed: { backgroundColor: t.colors.pressed },
  fishRail: { marginHorizontal: -space.gutter },
  fishRow: { gap: space[12], paddingHorizontal: space.gutter, paddingBottom: space[4] },
  fishCard: {
    width: FISH_CARD,
    borderRadius: radius.card,
    backgroundColor: t.colors.card,
    padding: space[8],
    gap: space[8],
    ...shape.continuous,
    ...(t.scheme === 'light' ? elevation.card : null),
  },
  fishPressed: { opacity: 0.85 },
  fishArt: {
    height: (FISH_CARD - space[24]) / 2 + space[24],
    borderRadius: radius.control,
    alignItems: 'center',
    justifyContent: 'center',
    ...shape.continuous,
  },
  fishText: { paddingHorizontal: space[8], paddingBottom: space[8] },
}));
