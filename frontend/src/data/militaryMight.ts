import type { PickConfig } from '@/config/editorsPicks';

export const MILITARY_MIGHT_LABEL = 'Military Might';
export const MILITARY_MIGHT_SUBTITLE = 'Frontlines, courage, strategy and stories shaped by war.';

/** Editorially curated military films; metadata is resolved live by our backend. */
export const MILITARY_MIGHT_MOVIES: readonly PickConfig[] = [
  { id: 'tt0050825' }, // The Bridge on the River Kwai
  { id: 'tt0082096' }, // Das Boot
  { id: 'tt0093058' }, // Full Metal Jacket
  { id: 'tt0108052' }, // Schindler's List
  { id: 'tt0120815' }, // Saving Private Ryan
  { id: 'tt0265086' }, // Black Hawk Down
  { id: 'tt0374584' }, // The Hurt Locker
  { id: 'tt0443272' }, // The Patriot
  { id: 'tt1790809' }, // Zero Dark Thirty
  { id: 'tt2024544' }, // 12 Strong
  { id: 'tt2119532' }, // Hacksaw Ridge
  { id: 'tt3006652' }, // 1917
  { id: 'tt5013056' }, // Dunkirk
  { id: 'tt8579674' }, // All Quiet on the Western Front (2022)
  { id: 'tt1345836' }, // The Dark Knight Rises (removed below)
];
