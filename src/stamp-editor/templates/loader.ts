/**
 * 模板加载：从 public/templates 异步拉取并校验
 */
import { validateTemplate, type StampTemplate } from './schema';
import { TEMPLATE_PATHS } from './template-paths';

const BASE = '/templates';

let _cachedTemplates: StampTemplate[] | null = null;

/** 加载全部模板（客户端异步，带缓存） */
export async function loadAllTemplates(): Promise<StampTemplate[]> {
  if (_cachedTemplates) return _cachedTemplates;
  const templates: StampTemplate[] = [];
  for (const path of TEMPLATE_PATHS) {
    try {
      const url = `${BASE}/${path}`;
      const res = await fetch(url);
      if (!res.ok) continue;
      const data = await res.json();
      const validated = validateTemplate(data, path);
      templates.push(validated);
    } catch (err) {
      console.warn(`[templates] Skip ${path}:`, err);
    }
  }
  _cachedTemplates = templates;
  return templates;
}

/** 从已加载的模板中提取分类列表（All + 去重排序） */
export function loadCategories(templates: StampTemplate[]): string[] {
  const set = new Set<string>();
  for (const t of templates) set.add(t.category);
  return ['All', ...Array.from(set).sort()];
}

export function getTemplatesByShape(templates: StampTemplate[], shape: string): StampTemplate[] {
  return templates.filter((t) => t.shape === shape);
}

export function getTemplatesByCategory(templates: StampTemplate[], category: string): StampTemplate[] {
  if (category === 'All') return templates;
  return templates.filter((t) => t.category === category);
}
