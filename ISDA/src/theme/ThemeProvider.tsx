import React, { createContext, useContext, useMemo } from 'react';
import { StyleSheet, useColorScheme, type ImageStyle, type TextStyle, type ViewStyle } from 'react-native';
import { colorsFor, materials, type ColorRoles, type ColorScheme } from './colors';
import { useReduceMotionFlag, useReduceTransparencyFlag } from './accessibility';
import { useAppearancePreference } from './appearance';

export interface Theme {
  scheme: ColorScheme;
  colors: ColorRoles;
  materials: { bar: string; float: string; dark: string };
  reduceMotion: boolean;
  reduceTransparency: boolean;
}

const ThemeContext = createContext<Theme | null>(null);

interface Props {
  /**
   * Force a scheme (gallery, tests). Otherwise Settings → Appearance decides:
   * the phone's setting, or the Light or Dark the person picked.
   */
  scheme?: ColorScheme;
  children: React.ReactNode;
}

export function ThemeProvider({ scheme: forced, children }: Props) {
  const system = useColorScheme();
  const preference = useAppearancePreference();
  const parent = useContext(ThemeContext);
  const reduceMotion = useReduceMotionFlag();
  const reduceTransparency = useReduceTransparencyFlag();
  const scheme: ColorScheme =
    forced ?? (preference === 'system' ? (system === 'dark' ? 'dark' : 'light') : preference);

  const value = useMemo<Theme>(
    () => ({
      scheme,
      colors: colorsFor(scheme),
      materials: materials[scheme],
      reduceMotion: parent?.reduceMotion ?? reduceMotion,
      reduceTransparency: parent?.reduceTransparency ?? reduceTransparency,
    }),
    [scheme, parent, reduceMotion, reduceTransparency],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): Theme {
  const theme = useContext(ThemeContext);
  if (!theme) throw new Error('useTheme must be used inside <ThemeProvider>');
  return theme;
}

export const useReduceMotion = () => useTheme().reduceMotion;

type AnyStyle = ViewStyle | TextStyle | ImageStyle;
type NamedStyles = Record<string, AnyStyle>;

/**
 * Themed styles that follow light/dark:
 *   const useStyles = createStyles(t => ({ card: { backgroundColor: t.colors.surface } }));
 */
export function createStyles<S extends NamedStyles>(factory: (t: Theme) => S & NamedStyles) {
  return function useStyles(): Readonly<S> {
    const theme = useTheme();
    return useMemo(() => StyleSheet.create(factory(theme)) as Readonly<S>, [theme]);
  };
}
