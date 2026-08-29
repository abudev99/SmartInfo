import { z } from 'zod';

export const SizeClassSchema = z.enum(['A4', 'A3', 'SLIDE_16_9', 'POSTER_A0', 'POSTER_CUSTOM']);

export const SizeDimensions: Record<string, { width: number; height: number }> = {
  A4: { width: 210, height: 297 },
  A3: { width: 297, height: 420 },
  SLIDE_16_9: { width: 254, height: 142.875 },
  POSTER_A0: { width: 841, height: 1189 },
  POSTER_CUSTOM: { width: 2000, height: 2000 }
};

export const BaseBlockSchema = z.object({
  id: z.string(),
  x: z.number(),
  y: z.number(),
  width: z.number(),
  height: z.number(),
});

export const TextBlockSchema = BaseBlockSchema.extend({
  kind: z.literal('text'),
  content: z.string(),
  fontSize: z.number(), // in mm
  colorRole: z.string(),
  textAlign: z.enum(['left', 'center', 'right', 'justify']).optional()
});

export const MetricBlockSchema = BaseBlockSchema.extend({
  kind: z.literal('metric'),
  label: z.string(),
  value: z.string(),
  colorRole: z.string()
});

export const ChartBlockSchema = BaseBlockSchema.extend({
  kind: z.literal('chart'),
  chartType: z.enum(['bar', 'line', 'pie']),
  data: z.array(z.object({
    label: z.string(),
    value: z.number()
  })),
  colorRole: z.string()
});

export const ImageBlockSchema = BaseBlockSchema.extend({
  kind: z.literal('image'),
  url: z.string().url().refine(url => !url.startsWith('data:'), {
    message: "Base64 inline images are not allowed."
  }),
  alt: z.string().optional()
});

export const TableBlockSchema = BaseBlockSchema.extend({
  kind: z.literal('table'),
  headers: z.array(z.string()),
  rows: z.array(z.array(z.string())),
  colorRole: z.string()
});

export const BlockSchema = z.discriminatedUnion('kind', [
  TextBlockSchema,
  MetricBlockSchema,
  ChartBlockSchema,
  ImageBlockSchema,
  TableBlockSchema
]);

export const ZoneSchema = z.object({
  name: z.string(),
  blocks: z.array(BlockSchema)
});

export const SlideSchema = z.object({
  id: z.string(),
  zones: z.array(ZoneSchema)
});

export const PaletteSchema = z.record(z.string(), z.string());

export const SinglePageDocumentSchema = z.object({
  type: z.literal('document'),
  sizeClass: SizeClassSchema,
  orientation: z.enum(['portrait', 'landscape']).optional(),
  palette: PaletteSchema,
  zones: z.array(ZoneSchema)
});

export const PresentationDocumentSchema = z.object({
  type: z.literal('presentation'),
  sizeClass: SizeClassSchema,
  orientation: z.enum(['portrait', 'landscape']).optional(),
  palette: PaletteSchema,
  slides: z.array(SlideSchema).max(8)
});

// Global recolor knobs for an HTML template. These map to CSS custom
// properties (--primary-color etc.) injected as a <style> override in
// HtmlTemplateRenderer — the template's own CSS has to reference
// var(--primary-color) for a given role to actually be affected (see the AI
// authoring prompt in admin/templates). Absent keys simply don't override
// anything, so untouched older templates keep rendering exactly as before.
export const HtmlThemeSchema = z.object({
  primary: z.string().optional(),
  secondary: z.string().optional(),
  accent: z.string().optional(),
  text: z.string().optional(),
});

export const HtmlDocumentSchema = z.object({
  type: z.literal('html'),
  sizeClass: SizeClassSchema.optional(),
  orientation: z.enum(['portrait', 'landscape']).optional(),
  html: z.string(),
  css: z.string(),
  theme: HtmlThemeSchema.optional(),
});

export const DocumentSchema = z.discriminatedUnion('type', [
  SinglePageDocumentSchema,
  PresentationDocumentSchema,
  HtmlDocumentSchema
]);

export type DocumentType = z.infer<typeof DocumentSchema>;
export type HtmlDocumentType = z.infer<typeof HtmlDocumentSchema>;
export type HtmlThemeType = z.infer<typeof HtmlThemeSchema>;
export type SinglePageDocumentType = z.infer<typeof SinglePageDocumentSchema>;
export type PresentationDocumentType = z.infer<typeof PresentationDocumentSchema>;
export type BlockType = z.infer<typeof BlockSchema>;
export type ZoneType = z.infer<typeof ZoneSchema>;
export type SlideType = z.infer<typeof SlideSchema>;
export type PaletteType = z.infer<typeof PaletteSchema>;
export type SizeClassType = z.infer<typeof SizeClassSchema>;
