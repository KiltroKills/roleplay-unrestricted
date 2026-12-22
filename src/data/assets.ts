const BASE = import.meta.env.BASE_URL;
const asset = (path: string) => `${BASE}assets/${path}`;

export const ASSETS = {
  clip: asset('clip.mp4'),
  gem: asset('gem-heart-4x.png'),
} as const;

/** Layout size for an uploaded portrait: the CSS crops every one to its frame. */
export function getImageDims(_src: string): { width: number; height: number } {
  return { width: 360, height: 480 };
}
