export type FontGroup = 'sans' | 'serif' | 'display' | 'handwriting' | 'mono';

export const FONT_GROUPS: { id: FontGroup; label: string }[] = [
  { id: 'sans', label: 'Sans' },
  { id: 'serif', label: 'Serif' },
  { id: 'display', label: 'Display' },
  { id: 'handwriting', label: 'Handwriting' },
  { id: 'mono', label: 'Mono' },
];

/**
 * SF Pro and Verdana may not be hosted, so they use the copy on the visitor's
 * device. The rest are served from src/assets/fonts; run
 * scripts/build-font-css.py after adding one.
 */
export const FONTS = [
  { id: 'inter', label: 'Inter', group: 'sans' },
  { id: 'roboto', label: 'Roboto', group: 'sans' },
  { id: 'poppins', label: 'Poppins', group: 'sans' },
  { id: 'geist', label: 'Geist', group: 'sans' },
  { id: 'open-sans', label: 'Open Sans', group: 'sans' },
  { id: 'pretendard', label: 'Pretendard', group: 'sans' },
  { id: 'manrope', label: 'Manrope', group: 'sans' },
  { id: 'montserrat', label: 'Montserrat', group: 'sans' },
  { id: 'space-grotesk', label: 'Space Grotesk', group: 'sans' },
  { id: 'noto-sans', label: 'Noto Sans', group: 'sans' },
  { id: 'dm-sans', label: 'DM Sans', group: 'sans' },
  { id: 'sf-pro', label: 'SF Pro', group: 'sans' },
  { id: 'verdana', label: 'Verdana', group: 'sans' },
  { id: 'outfit', label: 'Outfit', group: 'sans' },
  { id: 'barlow', label: 'Barlow', group: 'sans' },
  { id: 'onest', label: 'Onest', group: 'sans' },
  { id: 'plus-jakarta-sans', label: 'Plus Jakarta Sans', group: 'sans' },
  { id: 'raleway', label: 'Raleway', group: 'sans' },
  { id: 'lexend', label: 'Lexend', group: 'sans' },
  { id: 'lato', label: 'Lato', group: 'sans' },
  { id: 'exo-2', label: 'Exo 2', group: 'sans' },
  { id: 'nunito', label: 'Nunito', group: 'sans' },
  { id: 'merriweather', label: 'Merriweather', group: 'serif' },
  { id: 'fraunces', label: 'Fraunces', group: 'serif' },
  { id: 'libre-baskerville', label: 'Libre Baskerville', group: 'serif' },
  { id: 'playfair-display', label: 'Playfair Display', group: 'serif' },
  { id: 'cormorant-garamond', label: 'Cormorant Garamond', group: 'serif' },
  { id: 'crimson-text', label: 'Crimson Text', group: 'serif' },
  { id: 'instrument-serif', label: 'Instrument Serif', group: 'serif' },
  { id: 'pt-serif', label: 'PT Serif', group: 'serif' },
  { id: 'lora', label: 'Lora', group: 'serif' },
  { id: 'noto-serif', label: 'Noto Serif', group: 'serif' },
  { id: 'maruburi', label: 'MaruBuri', group: 'serif' },
  { id: 'cinzel', label: 'Cinzel', group: 'display' },
  { id: 'oswald', label: 'Oswald', group: 'display' },
  { id: 'orbitron', label: 'Orbitron', group: 'display' },
  { id: 'anton', label: 'Anton', group: 'display' },
  { id: 'bebas-neue', label: 'Bebas Neue', group: 'display' },
  { id: 'cinzel-decorative', label: 'Cinzel Decorative', group: 'display' },
  { id: 'vt323', label: 'VT323', group: 'display' },
  { id: 'special-elite', label: 'Special Elite', group: 'display' },
  { id: 'caveat', label: 'Caveat', group: 'handwriting' },
  { id: 'comic-neue', label: 'Comic Neue', group: 'handwriting' },
  { id: 'dancing-script', label: 'Dancing Script', group: 'handwriting' },
  { id: 'great-vibes', label: 'Great Vibes', group: 'handwriting' },
  { id: 'pacifico', label: 'Pacifico', group: 'handwriting' },
  { id: 'geist-mono', label: 'Geist Mono', group: 'mono' },
  { id: 'ibm-plex-mono', label: 'IBM Plex Mono', group: 'mono' },
  { id: 'jetbrains-mono', label: 'JetBrains Mono', group: 'mono' },
  { id: 'roboto-mono', label: 'Roboto Mono', group: 'mono' },
] as const satisfies readonly { id: string; label: string; group: FontGroup }[];

export type FontId = (typeof FONTS)[number]['id'];

/** What the app wears until another font is picked. */
export const DEFAULT_FONT = 'sf-pro' satisfies FontId;

const FALLBACK: Record<FontGroup, string> = {
  sans: '-apple-system, BlinkMacSystemFont, "Helvetica Neue", Arial, sans-serif',
  serif: 'ui-serif, Georgia, "Times New Roman", serif',
  display: '-apple-system, BlinkMacSystemFont, "Helvetica Neue", Arial, sans-serif',
  handwriting: 'cursive',
  mono: 'ui-monospace, Menlo, Consolas, monospace',
};

const DEVICE_STACK: Partial<Record<FontId, string>> = {
  'sf-pro': '-apple-system, BlinkMacSystemFont, "SF Pro Text", "Helvetica Neue", Arial, sans-serif',
  verdana: 'Verdana, Geneva, "DejaVu Sans", sans-serif',
};

export function getFont(id: FontId) {
  return FONTS.find((f) => f.id === id) ?? FONTS[0];
}

export function fontStack(id: FontId): string {
  const font = getFont(id);
  return DEVICE_STACK[id] ?? `"${font.label}", ${FALLBACK[font.group]}`;
}

/** The small cut of a font that holds only the letters of its own name. */
export function previewStack(id: FontId): string {
  const font = getFont(id);
  return DEVICE_STACK[id] ?? `"${font.label} Preview", ${FALLBACK[font.group]}`;
}
