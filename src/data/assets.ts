const BASE = import.meta.env.BASE_URL;
const asset = (path: string) => `${BASE}assets/${path}`;

export const ASSETS = {
  mila: asset('mila.jpg'),
  milaFace: asset('mila-face.jpg'),
  dante: asset('dante.jpg'),
  danteFace: asset('dante-face.jpg'),
  balcony: asset('balcony.jpg'),
  clip: asset('clip.mp4'),
  gem: asset('gem-heart-4x.png'),
  vthumb: asset('vthumb.jpg'),
  t00: asset('tiles/tile00.jpg'),
  t01: asset('tiles/tile01.jpg'),
  t02: asset('tiles/tile02.jpg'),
  t03: asset('tiles/tile03.jpg'),
  t04: asset('tiles/tile04.jpg'),
  t05: asset('tiles/tile05.jpg'),
  t06: asset('tiles/tile06.jpg'),
  t07: asset('tiles/tile07.jpg'),
  t08: asset('tiles/tile08.jpg'),
  t09: asset('tiles/tile09.jpg'),
  t10: asset('tiles/tile10.jpg'),
} as const;

export type AssetKey = keyof typeof ASSETS;

const ASSET_DIMS_BY_REL: Record<string, { width: number; height: number }> = {
  'assets/balcony.jpg': { width: 900, height: 1200 },
  'assets/dante-face.jpg': { width: 240, height: 240 },
  'assets/dante.jpg': { width: 720, height: 960 },
  'assets/gem-heart-4x.png': { width: 228, height: 208 },
  'assets/mila-face.jpg': { width: 240, height: 240 },
  'assets/mila.jpg': { width: 720, height: 960 },
  'assets/vthumb.jpg': { width: 360, height: 488 },
  'assets/tiles/tile00.jpg': { width: 333, height: 461 },
  'assets/tiles/tile01.jpg': { width: 343, height: 461 },
  'assets/tiles/tile02.jpg': { width: 344, height: 447 },
  'assets/tiles/tile03.jpg': { width: 333, height: 447 },
  'assets/tiles/tile04.jpg': { width: 343, height: 447 },
  'assets/tiles/tile05.jpg': { width: 344, height: 460 },
  'assets/tiles/tile06.jpg': { width: 333, height: 460 },
  'assets/tiles/tile07.jpg': { width: 343, height: 460 },
  'assets/tiles/tile08.jpg': { width: 344, height: 461 },
  'assets/tiles/tile09.jpg': { width: 333, height: 461 },
  'assets/tiles/tile10.jpg': { width: 343, height: 461 },
};

export function getImageDims(src: string): { width: number; height: number } {
  const idx = src.indexOf('assets/');
  const key = idx >= 0 ? src.slice(idx) : src;
  return ASSET_DIMS_BY_REL[key] ?? { width: 360, height: 480 };
}

export const RECENTS_PHOTOS: { id: string; src: string; label: string }[] = [
  { id: 't00', src: ASSETS.t00, label: 'Luca portrait' },
  { id: 't01', src: ASSETS.t01, label: 'Sienna portrait' },
  { id: 't02', src: ASSETS.t02, label: 'Mateo portrait' },
  { id: 't03', src: ASSETS.t03, label: 'Valentina portrait' },
  { id: 'mila', src: ASSETS.mila, label: 'Mila portrait' },
  { id: 't04', src: ASSETS.t04, label: 'Rafael portrait' },
  { id: 't05', src: ASSETS.t05, label: 'Scarlett portrait' },
  { id: 't06', src: ASSETS.t06, label: 'Kai portrait' },
  { id: 'dante', src: ASSETS.dante, label: 'Dante portrait' },
  { id: 't07', src: ASSETS.t07, label: 'Isabela portrait' },
];
