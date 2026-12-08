/** Names of the five baseline fish, for screens that only have an id or a stored name. */
import { bundledSpeciesProfiles } from '../../services/seedProfilesV2';

export interface SpeciesNames {
  id: string;
  /** "Tilapia" — what people call it here. Leads everywhere. */
  localName: string;
  /** "Nile Tilapia". */
  commonName: string;
  scientificName: string;
}

export const SPECIES: readonly SpeciesNames[] = bundledSpeciesProfiles.map(p => ({
  id: p.id,
  localName: p.localName,
  commonName: p.commonName,
  scientificName: p.scientificName,
}));

export const speciesNamesFor = (id: string): SpeciesNames | undefined => SPECIES.find(s => s.id === id);

/** The species of a stored result: its id when saved with one, else matched by name ("Tilapia"). */
export function speciesIdOf(top: { speciesId?: string; name: string }): string {
  if (top.speciesId) return top.speciesId;
  const name = top.name.trim().toLowerCase();
  return SPECIES.find(s => s.localName.toLowerCase() === name || s.commonName.toLowerCase() === name)?.id ?? 'generic';
}
