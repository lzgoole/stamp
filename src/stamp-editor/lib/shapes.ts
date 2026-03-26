/**
 * 形状 SVG 路径生成（与 fuzzy-link-maker-main 同步）
 */
import type { ShapeType } from '../types';

/** 根据形状类型生成以 (cx,cy) 为中心、尺寸为 size 的 SVG path 字符串 */
export function getShapePath(shapeType: ShapeType, cx: number, cy: number, size: number): string {
  const r = size;
  switch (shapeType) {
    case 'circle':
      return `M ${cx - r},${cy} A ${r} ${r} 0 1 1 ${cx + r},${cy} A ${r} ${r} 0 1 1 ${cx - r},${cy} Z`;
    case 'rectangle':
      return `M ${cx - r},${cy - r * 0.7} L ${cx + r},${cy - r * 0.7} L ${cx + r},${cy + r * 0.7} L ${cx - r},${cy + r * 0.7} Z`;
    case 'triangle':
      return `M ${cx},${cy - r} L ${cx + r * 0.866},${cy + r * 0.5} L ${cx - r * 0.866},${cy + r * 0.5} Z`;
    case 'starburst': {
      const points = 12;
      const outerR = r;
      const innerR = r * 0.7;
      let d = '';
      for (let i = 0; i < points * 2; i++) {
        const angle = (Math.PI * i) / points - Math.PI / 2;
        const rad = i % 2 === 0 ? outerR : innerR;
        const x = cx + rad * Math.cos(angle);
        const y = cy + rad * Math.sin(angle);
        d += (i === 0 ? 'M ' : 'L ') + `${x},${y} `;
      }
      return d + 'Z';
    }
    case 'hexagon':
      return polygon(cx, cy, r, 6);
    case 'rounded-rect': {
      const w = r;
      const h = r * 0.6;
      const rr = r * 0.15;
      return `M ${cx - w + rr},${cy - h} L ${cx + w - rr},${cy - h} Q ${cx + w},${cy - h} ${cx + w},${cy - h + rr} L ${cx + w},${cy + h - rr} Q ${cx + w},${cy + h} ${cx + w - rr},${cy + h} L ${cx - w + rr},${cy + h} Q ${cx - w},${cy + h} ${cx - w},${cy + h - rr} L ${cx - w},${cy - h + rr} Q ${cx - w},${cy - h} ${cx - w + rr},${cy - h} Z`;
    }
    case 'star-of-david': {
      const t1 = `M ${cx},${cy - r} L ${cx + r * 0.866},${cy + r * 0.5} L ${cx - r * 0.866},${cy + r * 0.5} Z`;
      const t2 = `M ${cx},${cy + r} L ${cx + r * 0.866},${cy - r * 0.5} L ${cx - r * 0.866},${cy - r * 0.5} Z`;
      return t1 + ' ' + t2;
    }
    case 'line':
      return `M ${cx - r},${cy} L ${cx + r},${cy}`;
    case 'star-8': {
      const points = 8;
      const outerR = r;
      const innerR = r * 0.55;
      let d = '';
      for (let i = 0; i < points * 2; i++) {
        const angle = (Math.PI * i) / points - Math.PI / 2;
        const rad = i % 2 === 0 ? outerR : innerR;
        const x = cx + rad * Math.cos(angle);
        const y = cy + rad * Math.sin(angle);
        d += (i === 0 ? 'M ' : 'L ') + `${x},${y} `;
      }
      return d + 'Z';
    }
    case 'octagon':
      return polygon(cx, cy, r, 8);
    case 'ellipse':
      return `M ${cx - r},${cy} A ${r} ${r * 0.7} 0 1 1 ${cx + r},${cy} A ${r} ${r * 0.7} 0 1 1 ${cx - r},${cy} Z`;
    case 'pentagon':
      return polygon(cx, cy, r, 5);
    case 'diamond':
      return `M ${cx},${cy - r} L ${cx + r * 0.7},${cy} L ${cx},${cy + r} L ${cx - r * 0.7},${cy} Z`;
    case 'rounded-rect-2': {
      const w = r * 0.8;
      const h = r * 0.55;
      const rr = r * 0.25;
      return `M ${cx - w + rr},${cy - h} L ${cx + w - rr},${cy - h} Q ${cx + w},${cy - h} ${cx + w},${cy - h + rr} L ${cx + w},${cy + h - rr} Q ${cx + w},${cy + h} ${cx + w - rr},${cy + h} L ${cx - w + rr},${cy + h} Q ${cx - w},${cy + h} ${cx - w},${cy + h - rr} L ${cx - w},${cy - h + rr} Q ${cx - w},${cy - h} ${cx - w + rr},${cy - h} Z`;
    }
    case 'star':
      return star(cx, cy, r, 5);
    default:
      return polygon(cx, cy, r, 6);
  }
}

function polygon(cx: number, cy: number, r: number, sides: number): string {
  let d = '';
  for (let i = 0; i < sides; i++) {
    const angle = (2 * Math.PI * i) / sides - Math.PI / 2;
    const x = cx + r * Math.cos(angle);
    const y = cy + r * Math.sin(angle);
    d += (i === 0 ? 'M ' : 'L ') + `${x},${y} `;
  }
  return d + 'Z';
}

function star(cx: number, cy: number, r: number, points: number): string {
  const outerR = r;
  const innerR = r * 0.4;
  let d = '';
  for (let i = 0; i < points * 2; i++) {
    const angle = (Math.PI * i) / points - Math.PI / 2;
    const rad = i % 2 === 0 ? outerR : innerR;
    const x = cx + rad * Math.cos(angle);
    const y = cy + rad * Math.sin(angle);
    d += (i === 0 ? 'M ' : 'L ') + `${x},${y} `;
  }
  return d + 'Z';
}

/** 形状选择器用预设（与参考一致） */
export const SHAPE_PRESETS: { type: ShapeType; label: string }[] = [
  { type: 'circle', label: 'Circle' },
  { type: 'rectangle', label: 'Rectangle' },
  { type: 'triangle', label: 'Triangle' },
  { type: 'starburst', label: 'Starburst' },
  { type: 'hexagon', label: 'Hexagon' },
  { type: 'rounded-rect', label: 'Rounded Rect' },
  { type: 'star-of-david', label: 'Star of David' },
  { type: 'line', label: 'Line' },
  { type: 'star-8', label: '8-Point Star' },
  { type: 'octagon', label: 'Octagon' },
  { type: 'ellipse', label: 'Ellipse' },
  { type: 'pentagon', label: 'Pentagon' },
  { type: 'diamond', label: 'Diamond' },
  { type: 'rounded-rect-2', label: 'Pill Rect' },
  { type: 'star', label: 'Star' },
];
