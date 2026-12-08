/**
 * Map marker preview (#95, docs/screens 09 · Map "Preview card"), shown as a
 * Linaw sheet (components/Sheet). The saved result in words beside its glyph, the score only
 * for a positive match, whether the photo is on this phone, the coordinates, and
 * View survey, which pushes Survey detail.
 */

import React, { useState } from 'react';
import { Image, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Icon, SuitabilityGlyph, Text } from '../../components';
import { createStyles, radius, shape, space, touch } from '../../theme';
import { resolvePhotoPath, toUri } from '../../services/capture/photoStore';
import type { SurveyMapPoint } from '../../services/map/surveyMapPoints';
import { formatCoordinate } from '../SurveyHistoryScreen/historyFormat';
import { markerClass, markerResult, markerScore, markerSubtitle, markerTitle } from './mapFormat';

interface Props {
  point: SurveyMapPoint;
  onViewSurvey: () => void;
}

export function MapPreviewScreen({ point, onViewSurvey }: Props): React.ReactElement {
  const s = useStyles();
  // The sheet runs to the screen's bottom edge; keep View survey above the home indicator.
  const { bottom } = useSafeAreaInsets();
  const [photoFailed, setPhotoFailed] = useState(false);
  const showPhoto = point.hasPhoto && point.photoUri !== null && !photoFailed;
  const cls = markerClass(point);
  const score = markerScore(point);
  return (
    <View style={[s.sheet, { paddingBottom: bottom + space[16] }]}>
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
      <Button label="View survey" variant="secondary" onPress={onViewSurvey} />
    </View>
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
}));
