import { formulaOf, type Lang } from './i18n';
export const CONV = ['hex', 'rgb', 'hsl', 'cmyk'] as const;
export type Conv = (typeof CONV)[number];
export const PAIRS = CONV.flatMap((a) => CONV.filter((b) => b !== a).map((b) => [a, b] as [Conv, Conv]));
export const EXAMPLE: Record<Conv, string> = { hex: '#2596be', rgb: 'rgb(37, 150, 190)', hsl: 'hsl(196, 67%, 45%)', cmyk: 'cmyk(81%, 21%, 0%, 25%)' };

export function formula(lang: Lang, from: Conv, to: Conv) {
  return formulaOf(lang, from, to);
}
