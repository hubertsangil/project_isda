/**
 * Settings → Appearance: follow the phone, or keep Linaw light or dark.
 *
 * The choice lives here, beside the theme, so ThemeProvider can read it
 * without reaching into services. Applying it also tells the platform
 * (Appearance.setColorScheme), so native pieces Linaw doesn't draw (switches,
 * alerts, action sheets, the keyboard, the iOS system tab bar) match the app.
 * Storing it is services/preferences/appearancePreference.ts's job.
 */
import { useSyncExternalStore } from 'react';
import { Appearance } from 'react-native';
import type { ColorScheme } from './colors';

export type AppearancePreference = 'system' | ColorScheme;

export const APPEARANCE_OPTIONS: ReadonlyArray<{ value: AppearancePreference; label: string }> = [
  { value: 'system', label: 'Match phone' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];

let current: AppearancePreference = 'system';
const listeners = new Set<() => void>();

export function isAppearancePreference(value: unknown): value is AppearancePreference {
  return value === 'system' || value === 'light' || value === 'dark';
}

/** Applies the choice now, app-wide. */
export function setAppearancePreference(next: AppearancePreference): void {
  try {
    // 'unspecified' hands the scheme back to the phone.
    Appearance.setColorScheme(next === 'system' ? 'unspecified' : next);
  } catch {
    // No native Appearance module (tests, out-of-tree platforms): the theme still follows the choice.
  }
  if (next === current) return;
  current = next;
  listeners.forEach(listener => listener());
}

export function getAppearancePreference(): AppearancePreference {
  return current;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** The current choice; re-renders when it changes. */
export function useAppearancePreference(): AppearancePreference {
  return useSyncExternalStore(subscribe, getAppearancePreference, getAppearancePreference);
}

/** Tests only. */
export function resetAppearancePreferenceForTests(): void {
  current = 'system';
  listeners.forEach(listener => listener());
}
