/**
 * Map marker preview (#95, docs/screens 09 · Map "Preview card"), shown as a
 * Linaw sheet (components/Sheet). The saved result in words beside its glyph, the score only
 * for a positive match, every suitable fish (best first, each with its class in words), whether the photo is on this phone, the coordinates, and
 * View survey, which pushes Survey detail.
 */

import React, { useState } from 'react';
import { Image, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, FishTile, Icon, SuitabilityGlyph, Text } from '../../components';
import { createStyles, hairline, radius, shape, space, suitability, touch, useTextScale } from '../../theme';
import { resolvePhotoPath, toUri } from '../../services/capture/photoStore';
import type { SurveyMapPoint } from '../../services/map/surveyMapPoints';
import { formatCoordinate, isSuitabilityClass } from '../SurveyHistoryScreen/historyFormat';
import { markerClass, markerResult, markerScore, markerSubtitle, markerTitle } from './mapFormat';

interface Props {
  point: SurveyMapPoint;
  onViewSurvey: () => void;
}

export function MapPreviewScreen({ point, onViewSurvey }: Props): React.ReactElement {
  const s = useStyles();
  const { large } = useTextScale();
  // The sheet runs to the screen's bottom edge; keep View survey above the home indicator.
  const { bottom } = useSafeAreaInsets();
  const [photoFailed, setPhotoFailed] = useState(false);
  const showPhoto = point.hasPhoto && point.photoUri !== null && !photoFailed;
  const cls = markerClass(point);
  const score = markerScore(point);
  return (
    <ScrollView contentContainerStyle={[s.sheet, { paddingBottom: bottom + space[16] }]}>
      <View style={s.row}>
        <View style={s.thumb}>
          {showPhoto ? (
            <Image
              source={{ uri: toUri(resolvePhotoPath(point.photoUri!)) }}
              style={s.thumbImage}
              onError={() => setPhotoFailed(true)}
              accessibilityIgnoresInvertColors
              accessibilityLabel="Survey photo"
            />
          ) : (
            <Icon name="camera" size={22} color="slate" />
          )}
        </View>
        <View style={s.text}>
          <Text variant="title3" accessibilityRole="header">
            {markerTitle(point)}
          </Text>
          <Text variant="subhead" weight="400" color="slate" tabular>
            {markerSubtitle(point)}
          </Text>
          <View style={s.result}>
            {cls ? <SuitabilityGlyph cls={cls} size={24} /> : null}
            <Text variant="subhead" style={s.flex}>
              {markerResult(point)}
            </Text>
          </View>
          {score ? (
            <Text variant="callout" color="slate" tabular>
              {score}
            </Text>
          ) : null}
          <Text variant="callout" color="slate">
            {showPhoto ? 'Photo on this phone' : 'Photo not available'}
          </Text>
          <Text variant="callout" color="slate" tabular selectable>
            {`${formatCoordinate(point.latitude)}, ${formatCoordinate(point.longitude)}`}
          </Text>
        </View>
      </View>
      {point.suitable.length > 1 ? (
        // No label on the list: on Android it would take TalkBack's touch focus from the rows.
        <View style={s.fish} accessibilityRole="list">
          {point.suitable.map((sp, i) => (
            <View
              key={sp.speciesId}
              style={[s.fishRow, i < point.suitable.length - 1 ? s.rule : null]}
              accessible
              accessibilityLabel={`${sp.name}, ${isSuitabilityClass(sp.suitability) ? suitability[sp.suitability].label : sp.suitability}`}
            >
              <FishTile species={sp.speciesId} size={40} />
              {/* Name and class side by side, or stacked at large text sizes. */}
              <View style={large ? s.fishTextLarge : s.fishText}>
                <Text variant="headline" style={large ? null : s.flex}>
                  {sp.name}
                </Text>
                {isSuitabilityClass(sp.suitability) ? (
                  <View style={s.fishClass}>
                    <SuitabilityGlyph cls={sp.suitability} size={24} />
                    <Text variant="subhead" weight="400" color="slate" style={s.shrink}>
                      {suitability[sp.suitability].label}
                    </Text>
                  </View>
                ) : null}
              </View>
            </View>
          ))}
        </View>
      ) : null}
      <Button label="View survey" variant="secondary" onPress={onViewSurvey} />
    </ScrollView>
  );
}

const useStyles = createStyles(t => ({
  sheet: { gap: space[16], paddingHorizontal: space.gutter, paddingTop: space[24] },
  row: { flexDirection: 'row', gap: space[12] },
  thumb: {
    width: touch.primary,
    height: touch.primary,
    borderRadius: radius.control,
    ...shape.continuous,
    backgroundColor: t.colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  thumbImage: { width: touch.primary, height: touch.primary },
  text: { flex: 1, gap: space[4] },
  result: { flexDirection: 'row', alignItems: 'center', gap: space[8], paddingTop: space[4] },
  flex: { flex: 1 },
  fish: { borderRadius: radius.card, ...shape.continuous, backgroundColor: t.colors.card, paddingHorizontal: space[12] },
  fishRow: { flexDirection: 'row', alignItems: 'center', gap: space[12], minHeight: touch.primary, paddingVertical: space[8] },
  fishText: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space[12] },
  fishTextLarge: { flex: 1, gap: space[4] },
  fishClass: { flexDirection: 'row', alignItems: 'center', gap: space[12] },
  shrink: { flexShrink: 1 },
  rule: { borderBottomWidth: hairline, borderBottomColor: t.colors.hairline },
}));
