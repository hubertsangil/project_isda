import React, { useState } from 'react';
import { Linking, Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Card, LimitationsNote, Text } from '../../components';
import { BUNDLED_PROFILE_VERSION, bundledSpeciesProfiles } from '../../services/seedProfilesV2';
import { createStyles, space, touch } from '../../theme';

type Curve = readonly (readonly [number, number])[];

function CurveDetails({ label, unit, points }: {label: string; unit: string; points: Curve}) {
  return (
    <View>
      <Text variant="headline" accessibilityRole="header">{label}</Text>
      {points.map(([value, suitability]) => (
        <Text variant="body" key={value}>{value} {unit} · suitability {suitability}</Text>
      ))}
    </View>
  );
}

export function SpeciesScreen(): React.ReactElement {
  const styles = useStyles();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [sourceError, setSourceError] = useState(false);

  const openSource = async (url: string) => {
    setSourceError(false);
    try {
      await Linking.openURL(url);
    } catch {
      setSourceError(true);
    }
  };

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text variant="largeTitle" accessibilityRole="header">Species profiles</Text>
        <Text variant="body">The scoring model uses water temperature and salinity. Suitability ranges from 0 to 1.</Text>
        {bundledSpeciesProfiles.map(profile => {
          const expanded = selectedId === profile.id;
          return (
            <Card key={profile.id}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${profile.commonName}, ${profile.localName}`}
                accessibilityState={{expanded}}
                onPress={() => {
                  setSelectedId(expanded ? null : profile.id);
                  setSourceError(false);
                }}
                style={styles.profileButton}
              >
                <Text variant="headline">{profile.commonName} · {profile.localName}</Text>
                <Text variant="callout" color="slate">{profile.scientificName}</Text>
              </Pressable>
              {expanded ? (
                <View style={styles.details}>
                  <Text variant="callout" color="slate">Profile version {BUNDLED_PROFILE_VERSION}</Text>
                  <CurveDetails label="Temperature" unit="°C" points={profile.temperature} />
                  <CurveDetails label="Salinity" unit="ppt" points={profile.salinity} />
                  <Text variant="headline" accessibilityRole="header">Sources</Text>
                  {profile.citations.map(url => (
                    <Pressable key={url} accessibilityRole="link" onPress={() => openSource(url)} style={styles.source}>
                      <Text variant="callout" color="accent">{url}</Text>
                    </Pressable>
                  ))}
                  {sourceError ? <Text variant="callout" accessibilityRole="alert">Couldn’t open this source.</Text> : null}
                </View>
              ) : null}
            </Card>
          );
        })}
        <LimitationsNote tone="surface" lead="These profiles are screening estimates." />
      </ScrollView>
    </SafeAreaView>
  );
}

const useStyles = createStyles(theme => ({
  screen: {flex: 1, backgroundColor: theme.colors.bg},
  content: {padding: space.gutter, gap: space[12]},
  profileButton: {minHeight: touch.min, justifyContent: 'center', gap: space[4]},
  details: {gap: space[12]},
  source: {minHeight: touch.min, justifyContent: 'center'},
}));
