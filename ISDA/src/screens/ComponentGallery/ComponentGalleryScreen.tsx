/**
 * Every kit component in every state. Use it to check work against the
 * design system in light and dark (and at large font scale).
 */
import React, { useState } from 'react';
import { ScrollView, View } from 'react-native';
import {
  ActionBar,
  AssumedChip,
  CameraHint,
  CameraIconButton,
  Banner,
  Button,
  Card,
  CantMeasureCard,
  EmptyState,
  FieldGroup,
  GpsChip,
  LimitationsNote,
  ListGroup,
  ListRow,
  Material,
  RecordBadge,
  Reticle,
  ResultsSkeleton,
  SectionLabel,
  SegmentedControl,
  Shutter,
  SourceChoice,
  SpeciesRow,
  Stepper,
  SuitabilityGlyph,
  Text,
  TextField,
  type Source,
  type SpeciesResult,
} from '../../components';
import { ThemeProvider, createStyles, fixedColors, radius, space, type ColorScheme } from '../../theme';

type WaterBody = 'pond' | 'river' | 'lake' | 'coastal';
const WATER_BODIES = [
  { value: 'pond', label: 'Pond' },
  { value: 'river', label: 'River' },
  { value: 'lake', label: 'Lake' },
  { value: 'coastal', label: 'Coastal' },
] as const;

/** Sample data for the gallery only (matches docs/screens/index.html). */
const SAMPLE_RESULTS: SpeciesResult[] = [
  { rank: 1, name: 'Tilapia', commonName: 'Nile Tilapia', score: 0.82, limitingFactor: null },
  { rank: 2, name: 'Hito', commonName: 'African Catfish', score: 0.61, limitingFactor: 'cloudiness' },
  { rank: 3, name: 'Dalag', score: 0.33, limitingFactor: 'cloudiness' },
  { rank: 4, name: 'Common Carp', score: 0.12, limitingFactor: 'temperature' },
  { rank: 5, name: 'Bangus', commonName: 'Milkfish', score: 0, limitingFactor: 'salinity too low' },
];

export function ComponentGalleryScreen() {
  const [scheme, setScheme] = useState<ColorScheme>('light');
  return (
    <ThemeProvider scheme={scheme}>
      <Gallery scheme={scheme} onScheme={setScheme} />
    </ThemeProvider>
  );
}

function Gallery({ scheme, onScheme }: { scheme: ColorScheme; onScheme: (s: ColorScheme) => void }) {
  const s = useStyles();
  const [water, setWater] = useState<WaterBody | null>(null);
  const [tempSource, setTempSource] = useState<Source | null>(null);
  const [temp, setTemp] = useState(29.5);
  const [busy, setBusy] = useState(false);
  const [gps, setGps] = useState<number | null>(34);
  const [email, setEmail] = useState('');

  return (
    <View style={s.screen}>
      <ScrollView contentContainerStyle={s.content}>
        <Text variant="largeTitle" accessibilityRole="header">
          Components
        </Text>
        <SegmentedControl
          accessibilityLabel="Theme"
          options={[
            { value: 'light', label: 'Light' },
            { value: 'dark', label: 'Dark' },
          ]}
          value={scheme}
          onChange={onScheme}
        />

        <Section title="Type ramp">
          <Text variant="title1">Title 1 · 28</Text>
          <Text variant="title2">Title 2 · 22</Text>
          <Text variant="title3">Title 3 · 20</Text>
          <Text variant="headline">Headline · 18</Text>
          <Text variant="body">Body · 18 — the minimum for reading text.</Text>
          <Text variant="callout" color="slate">
            Callout · 16 — 0–45 °C
          </Text>
          <Text variant="subhead" color="slate">
            Subhead · 15
          </Text>
          <Text variant="caption">Caption · 13</Text>
        </Section>

        <Section title="Buttons">
          <Button label="Start assessment" onPress={() => {}} />
          <Button
            label="Save survey"
            busy={busy}
            onPress={() => {
              setBusy(true);
              setTimeout(() => setBusy(false), 1500);
            }}
          />
          <Button label="View survey" variant="secondary" onPress={() => {}} />
          <Button label="Photo tips" variant="plain" onPress={() => {}} />
          <Button label="Delete survey" variant="destructive" onPress={() => {}} />
        </Section>

        <Section title="Confirm conditions">
          <FieldGroup label="Water body" required tight>
            <SegmentedControl
              accessibilityLabel="Water body"
              options={WATER_BODIES}
              value={water}
              onChange={setWater}
            />
          </FieldGroup>
          <FieldGroup label="Water temperature" helper="0–45 °C">
            <SourceChoice
              accessibilityLabel="Temperature source"
              value={tempSource}
              onChange={setTempSource}
              assumedValue="28 °C"
            />
            {tempSource === 'assumed' ? (
              <AssumedChip value="28 °C" />
            ) : (
              <Stepper
                accessibilityLabel="Water temperature"
                value={temp}
                onChange={setTemp}
                min={0}
                max={45}
                unit="°C"
              />
            )}
          </FieldGroup>
        </Section>

        <Section title="GPS">
          <GpsChip accuracy={gps} />
          <GpsChip accuracy={14} />
          <View style={s.darkStage}>
            <GpsChip accuracy={gps} on="dark" />
          </View>
          <View style={s.inline}>
            <Button label="Worse fix" variant="secondary" fit onPress={() => setGps(g => Math.min(100, (g ?? 60) + 12))} />
            <Button label="Better fix" variant="secondary" fit onPress={() => setGps(g => Math.max(8, (g ?? 60) - 8))} />
          </View>
        </Section>

        <Section title="Fields">
          <TextField label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />
          <TextField
            label="Password"
            secure
            value="Tilapia@2026"
            helper="8 or more characters, with an uppercase and a lowercase letter, a number and a symbol"
          />
          <TextField label="Confirm password" secure value="tilapia" error="The passwords don’t match." />
        </Section>

        <Section title="Camera chrome">
          <View style={s.cameraStage}>
            <View style={s.inline}>
              <CameraIconButton icon="close" accessibilityLabel="Cancel" onPress={() => {}} />
              <View style={s.flex}>
                <GpsChip on="dark" accuracy={34} helper="Need ±20 m to save · keep framing" />
              </View>
            </View>
            <Reticle />
            <CameraHint>Sun behind you · Tilt phone down · Only water in the frame · Stand back from the edge</CameraHint>
            <View style={s.inline}>
              <Button label="Photo tips" variant="plain" tone="onDark" icon="info" fit onPress={() => {}} />
              <Shutter busy={false} onPress={() => {}} />
              <Shutter busy onPress={() => {}} />
            </View>
          </View>
        </Section>

        <Section title="Status">
          <Banner tone="warning" title="Not saved yet" />
          <Banner
            tone="error"
            title="Couldn’t save. Nothing was lost."
            action={{ label: 'Try again', onPress: () => {} }}
          />
          <RecordBadge state="local" />
          <RecordBadge state="backedUp" />
          <RecordBadge state="pending" />
          <RecordBadge state="failed" />
          <View style={s.inline}>
            <AssumedChip value="0 ppt" />
            <AssumedChip />
          </View>
        </Section>

        <Section title="Suitability">
          <View style={s.inline}>
            <SuitabilityGlyph cls="highly" />
            <SuitabilityGlyph cls="moderately" />
            <SuitabilityGlyph cls="marginally" />
            <SuitabilityGlyph cls="unsuitable" />
          </View>
          <View>
            {SAMPLE_RESULTS.map((r, i) => (
              <SpeciesRow
                key={r.rank}
                {...r}
                bestMatch={r.rank === 1}
                last={i === SAMPLE_RESULTS.length - 1}
                onPress={() => {}}
              />
            ))}
          </View>
        </Section>

        <LimitationsNote />
        <LimitationsNote tone="surface" />

        <Section title="Saved summary card">
          <Card padding="list">
            <View style={s.cardRow}>
              <Text variant="headline">Pond · Agoncillo, Batangas</Text>
              <Text variant="subhead" weight="400" color="slate" tabular>
                Today, 9:41 AM · ±14 m
              </Text>
            </View>
          </Card>
        </Section>

        <SectionLabel>Grouped list</SectionLabel>
        <ListGroup label="ACCOUNT" footer="Your surveys stay on this phone until they sync.">
          <ListRow title="Email" value="field@example.org" />
          <ListRow title="Photo tips" chevron onPress={() => {}} />
          <ListRow title="Back up survey records" toggle={{ value: false, onValueChange: () => {} }} />
          <ListRow title="Back up (on)" toggle={{ value: true, onValueChange: () => {} }} />
          <ListRow title="Back up (updating)" toggle={{ value: false, onValueChange: () => {}, busy: true }} />
          <ListRow title="Log out" action="destructive" onPress={() => {}} />
        </ListGroup>

        <SectionLabel>What Linaw can’t measure</SectionLabel>
        <CantMeasureCard />

        <SectionLabel>Empty state</SectionLabel>
        <EmptyState onAction={() => {}} />

        <SectionLabel>Analyzing skeleton</SectionLabel>
        <ResultsSkeleton />

        <Material kind="dark" style={s.darkBar}>
          <Text variant="subhead" tint={fixedColors.white}>
            Dark material · Cancel
          </Text>
        </Material>
      </ScrollView>

      <ActionBar
        secondary={<Button label="Edit conditions" variant="secondary" fit onPress={() => {}} />}
        primary={<Button label="Save survey" onPress={() => {}} />}
      />
    </View>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: space[12] }}>
      <Text variant="title2" accessibilityRole="header">
        {title}
      </Text>
      {children}
    </View>
  );
}

const useStyles = createStyles(t => ({
  screen: { flex: 1, backgroundColor: t.colors.bg },
  content: { padding: space.gutter, paddingTop: space[64], gap: space[32] },
  inline: { flexDirection: 'row', flexWrap: 'wrap', gap: space[12], alignItems: 'center' },
  darkStage: { padding: space[16], backgroundColor: fixedColors.black, borderRadius: radius.card },
  darkBar: { padding: space[16] },
  cameraStage: {
    gap: space[24],
    padding: space[16],
    alignItems: 'center',
    backgroundColor: fixedColors.black,
    borderRadius: radius.card,
  },
  flex: { flex: 1 },
  cardRow: { paddingVertical: space[12] },
}));
