/**
 * 默认使用的印章模板（Classic Rubber），与 public/templates/data/rubber-stamp/classic-rubber.json 一致
 */
import type { StampTemplate } from './schema';

export const DEFAULT_TEMPLATE: StampTemplate = {
  name: 'Classic Rubber',
  category: 'Rubber Stamp',
  color: '#be123c',
  shape: 'circle',
  layers: [
    { type: 'circle', name: 'Outer', radius: 96, strokeWidth: 4, lineBreak: 0 },
    { type: 'circle', name: 'Inner', radius: 88, strokeWidth: 2, lineBreak: 0 },
    { type: 'text', name: 'Top', text: 'RUBBER STAMP CO.', radius: 78, spacing: 85, startPoint: 0, fontSize: 15, fontFamily: 'Impact', bold: false, italic: false, reverse: false },
    { type: 'text', name: 'Bottom', text: 'ORIGINAL BRAND', radius: 78, spacing: 75, startPoint: 0, fontSize: 12, fontFamily: 'Impact', bold: false, italic: false, reverse: true },
    { type: 'straight-text', name: 'Center', text: 'STAMP', hPos: 50, vPos: 50, rotation: 0, fontSize: 28, fontFamily: 'Impact', bold: false, italic: false },
  ],
};
