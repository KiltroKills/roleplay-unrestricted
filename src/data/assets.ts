const BASE = import.meta.env.BASE_URL;
const asset = (path: string) => `${BASE}assets/${path}`;

export const realisticTile = (id: string) => asset(`tiles/${id}.jpg`);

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
  sofia: asset('tiles/sofia.jpg'),
  nico: asset('tiles/nico.jpg'),
  noelle: asset('tiles/noelle.jpg'),
  holly: asset('tiles/holly.jpg'),
  celeste: asset('tiles/celeste.jpg'),
  bianca: asset('tiles/bianca.jpg'),
  claire: asset('tiles/claire.jpg'),
  gabriel: asset('tiles/gabriel.jpg'),
  nina: asset('tiles/nina.jpg'),
  yuki: asset('tiles/yuki.jpg'),
  clara: asset('tiles/clara.jpg'),
  eve: asset('tiles/eve.jpg'),
  kael: asset('tiles/kael.jpg'),
  mirai: asset('tiles/mirai.jpg'),
  lilith: asset('tiles/lilith.jpg'),
  akari: asset('tiles/akari.jpg'),
  seraphina: asset('tiles/seraphina.jpg'),
  reina: asset('tiles/reina.jpg'),
  sora: asset('tiles/sora.jpg'),
  haruka: asset('tiles/haruka.jpg'),
  damien: asset('tiles/damien.jpg'),
  morgana: asset('tiles/morgana.jpg'),
  kaede: asset('tiles/kaede.jpg'),
  jin: asset('tiles/jin.jpg'),
  camila: asset('tiles/camila.jpg'),
  naomi: asset('tiles/naomi.jpg'),
  elena: asset('tiles/elena.jpg'),
  zara: asset('tiles/zara.jpg'),
  tessa: asset('tiles/tessa.jpg'),
  maya: asset('tiles/maya.jpg'),
  diego: asset('tiles/diego.jpg'),
  roman: asset('tiles/roman.jpg'),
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
};

export function getImageDims(src: string): { width: number; height: number } {
  const idx = src.indexOf('assets/');
  const key = idx >= 0 ? src.slice(idx) : src;
  if (ASSET_DIMS_BY_REL[key]) return ASSET_DIMS_BY_REL[key];
  if (key.startsWith('assets/tiles/')) return { width: 720, height: 960 };
  return { width: 360, height: 480 };
}

export const RECENTS_PHOTOS: { id: string; src: string; label: string }[] = [
  { id: 'valeria', src: realisticTile('valeria'), label: 'Valeria photo' },
  { id: 'savannah', src: realisticTile('savannah'), label: 'Savannah photo' },
  { id: 'kylie', src: realisticTile('kylie'), label: 'Kylie photo' },
  { id: 'alana', src: realisticTile('alana'), label: 'Alana photo' },
  { id: 'marco', src: realisticTile('marco'), label: 'Marco photo' },
  { id: 'adriana', src: realisticTile('adriana'), label: 'Adriana photo' },
  { id: 'brooke', src: realisticTile('brooke'), label: 'Brooke photo' },
  { id: 'enzo', src: realisticTile('enzo'), label: 'Enzo photo' },
  { id: 'camila', src: ASSETS.camila, label: 'Camila photo' },
  { id: 'naomi', src: ASSETS.naomi, label: 'Naomi photo' },
  { id: 'sofia', src: ASSETS.sofia, label: 'Sofia photo' },
  { id: 'elena', src: ASSETS.elena, label: 'Elena photo' },
  { id: 't01', src: ASSETS.t01, label: 'Sienna portrait' },
  { id: 't03', src: ASSETS.t03, label: 'Valentina portrait' },
  { id: 'mila', src: ASSETS.mila, label: 'Mila portrait' },
  { id: 'dante', src: ASSETS.dante, label: 'Dante portrait' },
];
