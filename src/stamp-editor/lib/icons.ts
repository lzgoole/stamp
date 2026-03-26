/**
 * 图标 SVG 路径生成（与 fuzzy-link-maker-main 同步）
 */
import type { IconType } from '../types';

export const ICON_PRESETS: { type: IconType; label: string; emoji: string }[] = [
  { type: 'star', label: 'Star', emoji: '⭐' },
  { type: 'check', label: 'Check', emoji: '✔' },
  { type: 'medical', label: 'Medical', emoji: '⚕' },
  { type: 'building', label: 'Building', emoji: '🏛' },
  { type: 'library', label: 'Library', emoji: '📚' },
  { type: 'veterinary', label: 'Veterinary', emoji: '🐾' },
];

/** 根据图标类型生成以 (cx,cy) 为中心、尺寸为 size 的 SVG path 字符串 */
export function getIconPath(icon: IconType, cx: number, cy: number, size: number): string {
  const s = size;
  switch (icon) {
    case 'star': {
      const pts = 5;
      const outerR = s;
      const innerR = s * 0.4;
      let d = '';
      for (let i = 0; i < pts * 2; i++) {
        const angle = (Math.PI * i) / pts - Math.PI / 2;
        const r = i % 2 === 0 ? outerR : innerR;
        d += (i === 0 ? 'M ' : 'L ') + `${cx + r * Math.cos(angle)},${cy + r * Math.sin(angle)} `;
      }
      return d + 'Z';
    }
    case 'check': {
      const w = s * 0.9;
      return `M ${cx - w * 0.5},${cy} L ${cx - w * 0.1},${cy + w * 0.4} L ${cx + w * 0.6},${cy - w * 0.4}`;
    }
    case 'medical': {
      const h = s;
      const w = s * 0.65;
      return [
        `M ${cx},${cy - h} L ${cx},${cy + h}`,
        `M ${cx - w * 0.4},${cy - h * 0.65} L ${cx + w * 0.4},${cy - h * 0.65}`,
        `M ${cx - w},${cy - h * 0.3} Q ${cx},${cy - h * 0.1} ${cx + w},${cy - h * 0.3}`,
        `M ${cx + w},${cy + h * 0.1} Q ${cx},${cy + h * 0.3} ${cx - w},${cy + h * 0.1}`,
        `M ${cx - w},${cy - h * 0.65} Q ${cx - w * 1.2},${cy - h * 0.9} ${cx - w * 0.5},${cy - h}`,
        `M ${cx + w},${cy - h * 0.65} Q ${cx + w * 1.2},${cy - h * 0.9} ${cx + w * 0.5},${cy - h}`,
      ].join(' ');
    }
    case 'building': {
      const w = s;
      const h = s;
      return [
        `M ${cx - w},${cy - h * 0.3} L ${cx},${cy - h} L ${cx + w},${cy - h * 0.3} Z`,
        `M ${cx - w},${cy + h} L ${cx + w},${cy + h}`,
        `M ${cx - w * 0.9},${cy - h * 0.3} L ${cx + w * 0.9},${cy - h * 0.3}`,
        `M ${cx - w * 0.6},${cy - h * 0.3} L ${cx - w * 0.6},${cy + h}`,
        `M ${cx - w * 0.2},${cy - h * 0.3} L ${cx - w * 0.2},${cy + h}`,
        `M ${cx + w * 0.2},${cy - h * 0.3} L ${cx + w * 0.2},${cy + h}`,
        `M ${cx + w * 0.6},${cy - h * 0.3} L ${cx + w * 0.6},${cy + h}`,
        `M ${cx - w * 1.1},${cy + h} L ${cx + w * 1.1},${cy + h}`,
      ].join(' ');
    }
    case 'library': {
      const w = s;
      const h = s * 0.7;
      return [
        `M ${cx},${cy - h * 0.4} Q ${cx - w * 0.5},${cy - h * 0.6} ${cx - w},${cy - h * 0.3}`,
        `L ${cx - w},${cy + h * 0.5}`,
        `Q ${cx - w * 0.5},${cy + h * 0.3} ${cx},${cy + h * 0.5}`,
        `M ${cx},${cy - h * 0.4} Q ${cx + w * 0.5},${cy - h * 0.6} ${cx + w},${cy - h * 0.3}`,
        `L ${cx + w},${cy + h * 0.5}`,
        `Q ${cx + w * 0.5},${cy + h * 0.3} ${cx},${cy + h * 0.5}`,
        `M ${cx},${cy - h * 0.4} L ${cx},${cy + h * 0.5}`,
        `M ${cx - w * 0.7},${cy - h * 0.1} L ${cx - w * 0.15},${cy - h * 0.05}`,
        `M ${cx - w * 0.7},${cy + h * 0.15} L ${cx - w * 0.15},${cy + h * 0.15}`,
        `M ${cx + w * 0.15},${cy - h * 0.05} L ${cx + w * 0.7},${cy - h * 0.1}`,
        `M ${cx + w * 0.15},${cy + h * 0.15} L ${cx + w * 0.7},${cy + h * 0.15}`,
      ].join(' ');
    }
    case 'veterinary': {
      const pad = s * 0.4;
      const toe = s * 0.22;
      const ty = cy + s * 0.15;
      return [
        `M ${cx - pad},${ty} A ${pad} ${pad * 0.85} 0 1 1 ${cx + pad},${ty} A ${pad} ${pad * 0.85} 0 1 1 ${cx - pad},${ty}`,
        `M ${cx - s * 0.45 - toe},${ty - s * 0.55} A ${toe} ${toe} 0 1 1 ${cx - s * 0.45 + toe},${ty - s * 0.55} A ${toe} ${toe} 0 1 1 ${cx - s * 0.45 - toe},${ty - s * 0.55}`,
        `M ${cx - s * 0.15 - toe},${ty - s * 0.7} A ${toe} ${toe} 0 1 1 ${cx - s * 0.15 + toe},${ty - s * 0.7} A ${toe} ${toe} 0 1 1 ${cx - s * 0.15 - toe},${ty - s * 0.7}`,
        `M ${cx + s * 0.15 - toe},${ty - s * 0.7} A ${toe} ${toe} 0 1 1 ${cx + s * 0.15 + toe},${ty - s * 0.7} A ${toe} ${toe} 0 1 1 ${cx + s * 0.15 - toe},${ty - s * 0.7}`,
        `M ${cx + s * 0.45 - toe},${ty - s * 0.55} A ${toe} ${toe} 0 1 1 ${cx + s * 0.45 + toe},${ty - s * 0.55} A ${toe} ${toe} 0 1 1 ${cx + s * 0.45 - toe},${ty - s * 0.55}`,
      ].join(' ');
    }
    default:
      return '';
  }
}
