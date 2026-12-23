export const FONT_FAMILIES = [
  { name: 'Sans', value: 'ui-sans-serif, system-ui, Arial, sans-serif' },
  { name: 'Serif', value: 'Georgia, "Times New Roman", serif' },
  { name: 'Mono', value: '"Courier New", ui-monospace, monospace' },
  { name: 'Handwritten', value: '"Comic Sans MS", "Segoe Print", cursive' },
] as const;

export const DEFAULT_FONT_FAMILY: string = FONT_FAMILIES[0].value;
