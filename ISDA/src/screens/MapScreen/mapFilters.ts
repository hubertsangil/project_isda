/**
 * Map filters: which pins show. Suitability class, species and water body.
 * Within a group a pin matches any chosen value; across groups it must match
 * every group that has a choice. An empty group doesn't filter.
 *
 * The choice lives in a small store shared by the Map and its filter sheet,
 * with how far the sheet is pulled up. It resets when Linaw restarts.
 */
import { useSyncExternalStore } from 'react';
import type { SuitabilityClass } from '../../theme';
import type { SurveyMapPoint } from '../../services/map/surveyMapPoints';
import { markerClass } from './mapFormat';

export interface MapFilters {
  classes: readonly SuitabilityClass[];
  species: readonly string[];
  waterBodies: readonly string[];
}

export const NO_FILTERS: MapFilters = { classes: [], species: [], waterBodies: [] };

export function matchesFilters(point: SurveyMapPoint, filters: MapFilters): boolean {
  if (filters.classes.length > 0) {
    const cls = markerClass(point);
    if (!cls || !filters.classes.includes(cls)) return false;
  }
  if (filters.species.length > 0 && !point.suitable.some(sp => filters.species.includes(sp.speciesId))) {
    return false;
  }
  if (filters.waterBodies.length > 0 && !filters.waterBodies.includes(point.waterBodyType)) return false;
  return true;
}

export function filterPoints(points: readonly SurveyMapPoint[], filters: MapFilters): SurveyMapPoint[] {
  return points.filter(point => matchesFilters(point, filters));
}

/** How many choices are on, for the Filters button's badge. */
export function activeCount(filters: MapFilters): number {
  return filters.classes.length + filters.species.length + filters.waterBodies.length;
}

/** Adds the value when absent, removes it when present. */
export function toggle<T>(list: readonly T[], value: T): T[] {
  return list.includes(value) ? list.filter(v => v !== value) : [...list, value];
}

/** "12 of 30 surveys", spoken and shown when filters are on. */
export function shownLine(shown: number, total: number): string {
  return `${shown} of ${total} ${total === 1 ? 'survey' : 'surveys'}`;
}

let current: MapFilters = NO_FILTERS;
/** The Map's loaded points, so the sheet can count what each choice leaves. */
let source: readonly SurveyMapPoint[] = [];
const listeners = new Set<() => void>();
const notify = () => listeners.forEach(listener => listener());

export function getMapFilters(): MapFilters {
  return current;
}

export function setMapFilters(next: MapFilters): void {
  current = next;
  notify();
}

/** Called by the Map whenever its points load. */
export function setFilterSource(points: readonly SurveyMapPoint[]): void {
  source = points;
  notify();
}

const getSource = () => source;

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useMapFilters(): MapFilters {
  return useSyncExternalStore(subscribe, getMapFilters, getMapFilters);
}

export function useFilterSource(): readonly SurveyMapPoint[] {
  return useSyncExternalStore(subscribe, getSource, getSource);
}

/**
 * How far the filter sheet is pulled up: `closed` shows its head only,
 * `peek` adds the suitability chips (the legend), `open` shows every group.
 */
export type FilterDetent = 'closed' | 'peek' | 'open';
export const FILTER_DETENTS: readonly FilterDetent[] = ['closed', 'peek', 'open'];
export interface FilterCardState {
  detent: FilterDetent;
}
const FIRST_CARD: FilterCardState = { detent: 'peek' };
let card: FilterCardState = FIRST_CARD;
const getCard = () => card;

export function setFilterCard(next: Partial<FilterCardState>): void {
  card = { ...card, ...next };
  notify();
}

export function getFilterCard(): FilterCardState {
  return card;
}

export function useFilterCard(): FilterCardState {
  return useSyncExternalStore(subscribe, getCard, getCard);
}

/** One detent up or down, staying at the ends. */
export function stepDetent(detent: FilterDetent, by: 1 | -1): FilterDetent {
  const i = FILTER_DETENTS.indexOf(detent) + by;
  return FILTER_DETENTS[Math.min(Math.max(i, 0), FILTER_DETENTS.length - 1)];
}

/** Tests only. */
export function resetMapFiltersForTests(): void {
  current = NO_FILTERS;
  source = [];
  card = FIRST_CARD;
  // Screens left mounted by an earlier test must not re-render outside act().
  listeners.clear();
}
