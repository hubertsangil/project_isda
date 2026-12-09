/**
 * The Map's area pill and list (09 · Map, after docs/brand/inspo): the area in
 * view at the top of the map. Tapping it cascades a full-width list below the
 * top controls: All surveys, each saved area (the default marked with a star
 * and the word "Default"), New area and Manage areas. Picking one frames the
 * map on it.
 *
 * Controlled by MapScreen, which places the list and draws the backdrop that
 * closes it.
 */
import React, { useEffect, useRef } from 'react';
import { Animated, Pressable, ScrollView, View } from 'react-native';
import { Icon, IconButton, Material, Text } from '../../components';
import { createStyles, elevation, hairline, motion, radius, shape, space, touch, useTheme, withTap } from '../../theme';
import type { SavedArea } from '../../services/map/offlineAreas';
import { ALL_SURVEYS } from '../../services/preferences/mapAreaPreference';
import { stateLine } from './OfflineAreasScreen';

export const ALL_SURVEYS_LABEL = 'All surveys';

export function areaLabel(areas: readonly SavedArea[], id: string): string {
  return areas.find(a => a.id === id)?.name ?? ALL_SURVEYS_LABEL;
}

/** The pill: the area in view and a chevron. Tapping opens or closes the list. */
export function AreaPill({
  label,
  open,
  onOpenChange,
}: {
  label: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}): React.ReactElement {
  const s = useStyles();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Area: ${label}`}
      accessibilityHint={open ? 'Closes the list of areas' : 'Shows your saved areas'}
      accessibilityState={{ expanded: open }}
      onPress={withTap(() => onOpenChange(!open))}
    >
      {({ pressed }) => (
        <Material kind="float" style={[s.pill, pressed ? s.pressed : null]}>
          <Icon name="map" size={20} color="accent" />
          <Text variant="headline" numberOfLines={2} style={s.flexShrink}>
            {label}
          </Text>
          <View style={open ? s.flip : null}>
            <Icon name="chevronDown" size={20} color="slate" />
          </View>
        </Material>
      )}
    </Pressable>
  );
}

interface MenuProps {
  areas: readonly SavedArea[];
  /** The area in view: a saved area's id or ALL_SURVEYS. */
  current: string;
  /** The pinned default: a saved area's id or ALL_SURVEYS. */
  defaultId: string;
  /** Tallest the list grows before it scrolls. */
  maxHeight: number;
  onClose: () => void;
  onPick: (id: string) => void;
  onSetDefault: (id: string) => void;
  onNewArea: () => void;
  onManage: () => void;
  /** New area needs the internet to download; it says so when offline. */
  offline: boolean;
}

/**
 * The list the pill drops: the full width of the screen (16 from each edge)
 * and up to `maxHeight` tall, scrolling past that, so long names and many
 * areas fit. Fades in with a short drop (a fade only under Reduce Motion).
 */
export function AreaMenu({
  areas,
  current,
  defaultId,
  maxHeight,
  onClose,
  onPick,
  onSetDefault,
  onNewArea,
  onManage,
  offline,
}: MenuProps): React.ReactElement {
  const s = useStyles();
  const { reduceMotion } = useTheme();
  const shown = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(shown, {
      toValue: 1,
      duration: motion.dropdown.duration,
      easing: motion.dropdown.easing,
      useNativeDriver: true,
    }).start();
  }, [shown]);

  const translateY = shown.interpolate({ inputRange: [0, 1], outputRange: [-motion.dropdown.drop, 0] });
  const pick = (id: string) => {
    onClose();
    onPick(id);
  };

  return (
    <Animated.View style={{ opacity: shown, transform: reduceMotion ? [] : [{ translateY }] }} accessibilityViewIsModal>
      <Material kind="float" style={s.card}>
        <ScrollView style={{ maxHeight }} testID="area-menu" showsVerticalScrollIndicator persistentScrollbar>
          <Text variant="caption" color="slate" weight="600" accessibilityRole="header" style={s.label}>
            Areas
          </Text>
          <AreaRow
            title={ALL_SURVEYS_LABEL}
            detail={defaultId === ALL_SURVEYS ? 'Default · every survey' : 'Every survey'}
            current={current === ALL_SURVEYS}
            isDefault={defaultId === ALL_SURVEYS}
            onPress={() => pick(ALL_SURVEYS)}
            onSetDefault={() => onSetDefault(ALL_SURVEYS)}
          />
          {areas.map(area => (
            <AreaRow
              key={area.id}
              title={area.name}
              detail={defaultId === area.id ? `Default · ${stateLine(area)}` : stateLine(area)}
              current={current === area.id}
              isDefault={defaultId === area.id}
              onPress={() => pick(area.id)}
              onSetDefault={() => onSetDefault(area.id)}
            />
          ))}
          <MenuAction
            icon="plus"
            title="New area"
            detail={offline ? 'Connect to the internet to save an area' : 'Frame an area and save it for offline use'}
            disabled={offline}
            onPress={() => {
              onClose();
              onNewArea();
            }}
          />
          <MenuAction
            icon="settings"
            title="Manage areas"
            onPress={() => {
              onClose();
              onManage();
            }}
            last
          />
        </ScrollView>
      </Material>
    </Animated.View>
  );
}

function AreaRow({
  title,
  detail,
  current,
  isDefault,
  onPress,
  onSetDefault,
}: {
  title: string;
  detail: string;
  current: boolean;
  isDefault: boolean;
  onPress: () => void;
  onSetDefault: () => void;
}) {
  const s = useStyles();
  return (
    <View style={[s.row, s.rule]}>
      <Pressable
        accessibilityRole="radio"
        accessibilityLabel={`${title}. ${detail}`}
        accessibilityState={{ checked: current }}
        onPress={withTap(onPress)}
        style={({ pressed }) => [s.rowMain, pressed ? s.pressed : null]}
      >
        <View style={s.checkLane}>{current ? <Icon name="check" size={20} color="accent" strokeWidth={2.4} /> : null}</View>
        <View style={s.flex}>
          <Text variant="headline" weight={current ? '700' : '600'}>
            {title}
          </Text>
          <Text variant="subhead" weight="400" color="slate">
            {detail}
          </Text>
        </View>
      </Pressable>
      {isDefault ? (
        // The default reads as a word in the row; the star repeats it as a shape.
        <View style={s.starSlot} accessible={false} importantForAccessibility="no-hide-descendants">
          <Icon name="star" size={22} color="accent" strokeWidth={2.2} />
        </View>
      ) : (
        <IconButton
          icon="star"
          tone="surface"
          accessibilityLabel={`Make ${title} the default`}
          accessibilityHint="The map opens here"
          onPress={onSetDefault}
        />
      )}
    </View>
  );
}

function MenuAction({
  icon,
  title,
  detail,
  disabled,
  onPress,
  last,
}: {
  icon: 'plus' | 'settings';
  title: string;
  detail?: string;
  disabled?: boolean;
  onPress: () => void;
  last?: boolean;
}) {
  const s = useStyles();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={detail ? `${title}. ${detail}` : title}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={withTap(onPress)}
      style={({ pressed }) => [s.rowMain, s.action, last ? null : s.rule, pressed ? s.pressed : null]}
    >
      <View style={s.checkLane}>
        <Icon name={icon} size={20} color={disabled ? 'slate' : 'accent'} />
      </View>
      <View style={s.flex}>
        <Text variant="body" weight="500" color={disabled ? 'slate' : 'accent'}>
          {title}
        </Text>
        {detail ? (
          <Text variant="subhead" weight="400" color="slate">
            {detail}
          </Text>
        ) : null}
      </View>
    </Pressable>
  );
}

const useStyles = createStyles(t => ({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[8],
    minHeight: touch.primary,
    paddingHorizontal: space[16],
    paddingVertical: space[8],
    borderRadius: radius.full,
    ...shape.continuous,
    ...elevation.floatControl,
  },
  label: { paddingHorizontal: space[16], paddingTop: space[12], paddingBottom: space[4] },
  flip: { transform: [{ rotate: '180deg' }] },
  card: {
    borderRadius: radius.card,
    ...shape.continuous,
    overflow: 'hidden',
    ...elevation.float,
  },
  row: { flexDirection: 'row', alignItems: 'center', paddingRight: space[8] },
  rule: { borderBottomWidth: hairline, borderBottomColor: t.colors.hairline },
  rowMain: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[8],
    minHeight: touch.primary,
    paddingVertical: space[8],
    paddingLeft: space[12],
    paddingRight: space[8],
  },
  action: { paddingRight: space[16] },
  checkLane: { width: space[24], alignItems: 'center' },
  starSlot: { width: touch.min, height: touch.min, alignItems: 'center', justifyContent: 'center' },
  pressed: { backgroundColor: t.colors.pressed },
  flex: { flex: 1 },
  flexShrink: { flexShrink: 1 },
}));
