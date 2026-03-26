/**
 * 印章编辑器图层与边框类型（与 fuzzy-link-maker 对齐）
 */

export type BorderStyle =
  | 'single'
  | 'double'
  | 'triple'
  | 'dashed'
  | 'dotted'
  | 'vintage'
  | 'rope'
  | 'gear';

export interface CircleLayer {
  id: number;
  type: 'circle';
  name: string;
  visible?: boolean;
  locked?: boolean;
  radius: number;
  strokeWidth: number;
  lineBreak: number;
  borderStyle?: BorderStyle;
}

export interface RectLayer {
  id: number;
  type: 'rect';
  name: string;
  visible?: boolean;
  locked?: boolean;
  width: number;
  height: number;
  strokeWidth: number;
  lineBreak: number;
  borderStyle?: BorderStyle;
}

export interface TextLayer {
  id: number;
  type: 'text';
  name: string;
  visible?: boolean;
  locked?: boolean;
  text: string;
  radius: number;
  spacing: number;
  startPoint: number;
  fontSize: number;
  fontFamily: string;
  bold: boolean;
  italic: boolean;
  reverse: boolean;
  invert?: boolean;
}

export interface StraightTextLayer {
  id: number;
  type: 'straight-text';
  name: string;
  visible?: boolean;
  locked?: boolean;
  text: string;
  hPos: number;
  vPos: number;
  rotation: number;
  fontSize: number;
  fontFamily: string;
  bold: boolean;
  italic: boolean;
  invert?: boolean;
}

export type ShapeType =
  | 'circle'
  | 'rectangle'
  | 'triangle'
  | 'starburst'
  | 'hexagon'
  | 'rounded-rect'
  | 'star-of-david'
  | 'line'
  | 'star-8'
  | 'octagon'
  | 'ellipse'
  | 'pentagon'
  | 'diamond'
  | 'rounded-rect-2'
  | 'star';

export interface ShapeLayer {
  id: number;
  type: 'shape';
  name: string;
  visible?: boolean;
  locked?: boolean;
  shapeType: ShapeType;
  size: number;
  strokeWidth: number;
  rotation: number;
  borderStyle?: BorderStyle;
}

export type IconType = 'star' | 'check' | 'medical' | 'building' | 'library' | 'veterinary';

export interface IconLayer {
  id: number;
  type: 'icon';
  name: string;
  visible?: boolean;
  locked?: boolean;
  iconType: IconType;
  size: number;
  hPos: number;
  vPos: number;
  filled: boolean;
}

export interface ImageLayer {
  id: number;
  type: 'image';
  name: string;
  visible?: boolean;
  locked?: boolean;
  clipartId?: string;
  clipartPaths?: string[];
  clipartFilled?: boolean;
  dataUrl?: string;
  size: number;
  hPos: number;
  vPos: number;
  rotation: number;
}

export type Layer =
  | CircleLayer
  | RectLayer
  | TextLayer
  | StraightTextLayer
  | ShapeLayer
  | IconLayer
  | ImageLayer;

export type LayerType =
  | 'circle'
  | 'rect'
  | 'text'
  | 'straight-text'
  | 'shape'
  | 'icon'
  | 'image';
