/**
 * 用户保存的模板（存为模板功能）
 * 存到 localStorage，格式与 fuzzy-link-maker 对齐
 */
import type { Layer } from '../types';

const STORAGE_KEY = 'editstamp-user-templates';

export interface UserTemplate {
  id: string;
  name: string;
  createdAt: number;
  /** 图层（不含 id，加载时重新分配） */
  layers: Omit<Layer, 'id'>[];
  color: string;
}

export function getUserTemplates(): UserTemplate[] {
  try {
    const raw = typeof window !== 'undefined' ? localStorage.getItem(STORAGE_KEY) : null;
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveUserTemplate(
  name: string,
  layers: Layer[],
  color: string
): UserTemplate {
  const list = getUserTemplates();
  const template: UserTemplate = {
    id: `ut-${Date.now()}`,
    name: name.trim() || 'Untitled',
    createdAt: Date.now(),
    layers: layers.map(({ id: _id, ...rest }) => rest),
    color,
  };
  list.unshift(template);
  if (typeof window !== 'undefined') {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  }
  return template;
}

export function deleteUserTemplate(id: string): void {
  const list = getUserTemplates().filter((t) => t.id !== id);
  if (typeof window !== 'undefined') {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  }
}

/**
 * 将用户模板转为当前编辑器可用的 layers（分配新 id）。
 * @param baseId 可选，用于默认展示模板以保证服务端/客户端水合一致；不传则用 Date.now()
 */
export function applyUserTemplate(template: UserTemplate, baseId?: number): { layers: Layer[]; color: string } {
  const base = baseId ?? Date.now();
  const layers: Layer[] = template.layers.map((l, i) => ({ ...l, id: base + i } as Layer));
  return { layers, color: template.color };
}

/**
 * 默认展示模板，用于编辑器初始画布。
 * 数组需与 types.ts 中 Layer 联合类型一致，新增/修改图层时请对照 Layer 各子类型（CircleLayer/TextLayer 等）。
 */
export const DEFAULT_SHOWCASE_TEMPLATE: UserTemplate = {
  id: 'default-showcase',
  name: 'Default',
  createdAt: 0,
  color: '#1264be',
  layers: [
    { type: 'circle', name: 'Outer', radius: 100, strokeWidth: 7, lineBreak: 0 },
    {
      type: 'text',
      name: 'Name',
      text: 'EDITSTAMP',
      radius: 68.3,
      spacing: 69.2,
      startPoint: 49.9,
      fontSize: 33,
      fontFamily: 'Georgia',
      bold: true,
      italic: false,
      reverse: false,
    },
    {
      type: 'icon',
      name: 'Star',
      iconType: 'star',
      size: 71,
      hPos: 50,
      vPos: 50,
      filled: true,
    },
    {
      type: 'straight-text',
      name: 'Center',
      text: 'EditStamp',
      hPos: 50,
      vPos: 75,
      rotation: 0,
      fontSize: 24,
      fontFamily: 'Arial',
      bold: true,
      italic: false,
    },
  ] as unknown as Omit<Layer, 'id'>[],
};
