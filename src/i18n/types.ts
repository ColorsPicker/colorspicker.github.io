// Shapes shared by every language file in this folder.
export type Tool = 'colorpicker' | 'picker' | 'palette' | 'contrast' | 'convert' | 'blind';
export type Conv = 'hex' | 'rgb' | 'hsl' | 'cmyk';
export type Block = {
  stepsTitle: string;
  steps: [string, string][];
  featuresTitle: string;
  features: [string, string][];
  faq: [string, string][];
};
export type Pack<D> = {
  ui: D;
  content: Record<Tool, Block>;
  toRgb: Record<Conv, string>;
  fromRgb: Record<Conv, string>;
};
