/**
 * 模板数据结构与校验（与参考框架 fuzzy-link-maker 对齐）
 * 模板仅包含 circle / rect / text / straight-text / image 图层
 */
import type {
  Layer,
  CircleLayer,
  RectLayer,
  TextLayer,
  StraightTextLayer,
  ImageLayer,
} from '../types';

export type TemplateShapeType = 'circle' | 'square' | 'triangle';

type TemplateLayer =
  | Omit<CircleLayer, 'id'>
  | Omit<RectLayer, 'id'>
  | Omit<TextLayer, 'id'>
  | Omit<StraightTextLayer, 'id'>
  | Omit<ImageLayer, 'id'>;

export interface StampTemplate {
  name: string;
  category: string;
  color: string;
  shape: TemplateShapeType;
  layers: TemplateLayer[];
}

export interface StampTemplateFile {
  name: string;
  category: string;
  color: string;
  shape: string;
  layers: Record<string, unknown>[];
}

const VALID_SHAPES: TemplateShapeType[] = ['circle', 'square', 'triangle'];
const VALID_LAYER_TYPES = ['circle', 'rect', 'text', 'straight-text', 'image'];

export function validateTemplate(data: unknown, fileName: string): StampTemplate {
  if (!data || typeof data !== 'object') {
    throw new Error(`Template ${fileName}: invalid data`);
  }
  const t = data as StampTemplateFile;
  if (!t.name || typeof t.name !== 'string') {
    throw new Error(`Template ${fileName}: missing or invalid "name"`);
  }
  if (!t.category || typeof t.category !== 'string') {
    throw new Error(`Template ${fileName}: missing or invalid "category"`);
  }
  if (!t.color || typeof t.color !== 'string') {
    throw new Error(`Template ${fileName}: missing or invalid "color"`);
  }
  if (!VALID_SHAPES.includes(t.shape as TemplateShapeType)) {
    throw new Error(`Template ${fileName}: invalid shape "${t.shape}"`);
  }
  if (!Array.isArray(t.layers) || t.layers.length === 0) {
    throw new Error(`Template ${fileName}: layers must be a non-empty array`);
  }
  for (const layer of t.layers) {
    if (!VALID_LAYER_TYPES.includes((layer as { type?: string }).type as string)) {
      throw new Error(`Template ${fileName}: invalid layer type`);
    }
  }
  return t as unknown as StampTemplate;
}

let _id = 0;
const nextId = () => ++_id;

/** 应用模板：为每层分配 id，返回 layers 与 inkColor */
export function applyTemplate(template: StampTemplate): { layers: Layer[]; color: string } {
  _id = 0;
  const layers: Layer[] = template.layers.map((l) => ({ ...l, id: nextId() } as Layer));
  return { layers, color: template.color };
}
