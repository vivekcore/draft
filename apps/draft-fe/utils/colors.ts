// Okabe-Ito inspired palette: chosen for strong separation of hue and
// lightness so strokes stay distinguishable for color-blind users on a dark
// canvas.
export const DRAWING_COLORS = [
  { name: 'Orange', value: '#E69F00' },
  { name: 'Yellow', value: '#F0E442' },
  { name: 'Bluish green', value: '#009E73' },
  { name: 'Sky blue', value: '#56B4E9' },
  { name: 'Blue', value: '#0072B2' },
  { name: 'Vermillion', value: '#D55E00' },
  { name: 'Reddish purple', value: '#CC79A7' },
  { name: 'White', value: '#F4F0E8' },
] as const;

export const DEFAULT_DRAWING_COLOR: string = DRAWING_COLORS[0].value;

export const USER_COLORS = [
  '#56B4E9',
  '#E69F00',
  '#009E73',
  '#F0E442',
  '#0072B2',
  '#D55E00',
  '#CC79A7',
  '#E879F9',
  '#A3E635',
  '#F4F0E8',
] as const;

export function getUserColor(seed: string): string {
  let hash = 0;
  for (let index = 0; index < seed.length; index += 1) {
    hash = (hash * 31 + seed.charCodeAt(index)) >>> 0;
  }
  return USER_COLORS[hash % USER_COLORS.length];
}

function hexToRgb(hex: string): [number, number, number] | null {
  const value = hex.replace('#', '').trim();
  const normalized =
    value.length === 3
      ? value
          .split('')
          .map((character) => character + character)
          .join('')
      : value;
  if (!/^[0-9a-fA-F]{6}$/.test(normalized)) return null;
  return [
    parseInt(normalized.slice(0, 2), 16),
    parseInt(normalized.slice(2, 4), 16),
    parseInt(normalized.slice(4, 6), 16),
  ];
}

export function getContrastTextColor(background: string): string {
  const rgb = hexToRgb(background);
  if (!rgb) return '#ffffff';
  const [red, green, blue] = rgb.map((channel) => {
    const value = channel / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  const luminance = 0.2126 * red + 0.7152 * green + 0.0722 * blue;
  return luminance > 0.45 ? '#171613' : '#ffffff';
}
