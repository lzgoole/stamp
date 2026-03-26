'use client';

import { useCallback, useRef, useState, useMemo } from 'react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Palette, Sparkles, Minus, Plus } from 'lucide-react';
import type { CanvasBgOption } from './CanvasFooter';
import ColorPicker from './ColorPicker';
import type { Layer, BorderStyle } from '../types';
import { getShapePath } from '../lib/shapes';
import { getIconPath } from '../lib/icons';

const CANVAS_SIZE = 600;
const CENTER = 300;
const CANVAS_MAX = 250;

// 根据边框样式返回 stroke 属性（与 fuzzy-link-maker 一致）
function getBorderStrokeProps(
  style: BorderStyle | undefined,
  strokeWidth: number,
  perimeter: number
): { strokeDasharray?: string; strokeLinecap: 'butt' | 'round' } {
  const s = style || 'single';
  switch (s) {
    case 'dashed':
      return { strokeDasharray: `${strokeWidth * 4}, ${strokeWidth * 2}`, strokeLinecap: 'butt' };
    case 'dotted':
      return { strokeDasharray: `${strokeWidth * 0.1}, ${strokeWidth * 2.5}`, strokeLinecap: 'round' };
    case 'rope':
      return { strokeDasharray: `${strokeWidth * 2}, ${strokeWidth * 1.5}`, strokeLinecap: 'round' };
    case 'gear': {
      const toothSize = Math.max(4, strokeWidth * 3);
      return { strokeDasharray: `${toothSize}, ${toothSize}`, strokeLinecap: 'butt' };
    }
    default:
      return { strokeDasharray: undefined, strokeLinecap: 'butt' };
  }
}

function isDraggable(layer: Layer): boolean {
  return (layer.type === 'straight-text' || layer.type === 'icon' || layer.type === 'image') && !(layer as { locked?: boolean }).locked;
}

function getLayerPosition(layer: Layer): { hPos: number; vPos: number } | null {
  if (layer.type === 'straight-text') return { hPos: layer.hPos, vPos: layer.vPos };
  if (layer.type === 'icon') return { hPos: layer.hPos, vPos: layer.vPos };
  if (layer.type === 'image') return { hPos: layer.hPos, vPos: layer.vPos };
  return null;
}

const SNAP_THRESHOLD = 2.5;
function snapToTargets(value: number, targets: number[], threshold: number): { snapped: number } {
  for (const t of targets) {
    if (Math.abs(value - t) <= threshold) return { snapped: t };
  }
  return { snapped: value };
}

interface DragState {
  layerId: number;
  startX: number;
  startY: number;
  startHPos: number;
  startVPos: number;
}

export interface StampCanvasProps {
  layers: Layer[];
  inkColor: string;
  selectedId?: number | null;
  /** 操作栏悬停的图层 id，画布上该图层高亮、其余置灰；为 null 时整枚印章高亮 */
  hoveredLayerId?: number | null;
  onLayerClick?: (id: number) => void;
  onInkColorChange?: (color: string) => void;
  onLayerDrag?: (id: number, hPos: number, vPos: number) => void;
  onLayerDragEnd?: (id: number, hPos: number, vPos: number) => void;
  onDeselect?: () => void;
  /** 仅渲染 SVG，用于左侧模板预览，不包工具栏/底部 */
  preview?: boolean;
  /** preview 模式下 SVG 的额外 className（如缩小、居中） */
  previewClassName?: string;
  /** 画布背景（仅作用于印章区域） */
  canvasBg?: { bg: string; bgImage?: string; bgSize?: string; bgPos?: string };
  /** 印章整体透明度 0–100 */
  canvasOpacity?: number;
  /** 做旧档位 0=关，1–6 对应预生成蒙版图 Effect-1.png～Effect-6.png */
  agingLevel?: number;
  /** 用于导出：挂到印章容器 div 上 */
  stampWrapperRef?: React.RefObject<HTMLDivElement | null>;
  /** 画布上方：背景选项与当前选中（仅非 preview 时显示） */
  backgroundOptions?: CanvasBgOption[];
  activeBgId?: string;
  onBackgroundChange?: (id: string) => void;
  /** 做旧：弹层显隐与回调（画布上方，Background 右侧） */
  showAgingPicker?: boolean;
  onAgingLevelChange?: (level: number) => void;
  onShowAgingPicker?: (show: boolean) => void;
  /** 画布下面：透明度、尺寸（与上方三按钮字体样式统一） */
  onOpacityChange?: (value: number) => void;
  plateSize?: { w: number; h: number };
  onPlateSizeClick?: () => void;
  stampShape?: 'circle' | 'rectangle' | 'triangle';
}

export default function StampCanvas({
  layers,
  inkColor,
  selectedId = null,
  hoveredLayerId = null,
  onLayerClick,
  onInkColorChange,
  onLayerDrag,
  onLayerDragEnd,
  onDeselect,
  preview = false,
  previewClassName,
  canvasBg,
  canvasOpacity = 100,
  agingLevel = 0,
  stampWrapperRef,
  backgroundOptions = [],
  activeBgId = '',
  onBackgroundChange,
  showAgingPicker = false,
  onAgingLevelChange,
  onShowAgingPicker,
  onOpacityChange,
  plateSize = { w: 38, h: 38 },
  onPlateSizeClick,
  stampShape = 'circle',
}: StampCanvasProps) {
  const t = useTranslations('StampEditor.canvas');
  const tToolbar = useTranslations('StampEditor.toolbar');
  const svgRef = useRef<SVGSVGElement>(null);
  const dragRef = useRef<DragState | null>(null);
  const layerClickedRef = useRef(false);
  const [isDragging, setIsDragging] = useState(false);

  const snapTargets = useMemo(() => {
    const x = new Set<number>([50]);
    const y = new Set<number>([50]);
    layers.forEach((l) => {
      const pos = getLayerPosition(l);
      if (pos) {
        x.add(pos.hPos);
        y.add(pos.vPos);
      }
    });
    return { x: Array.from(x), y: Array.from(y) };
  }, [layers]);

  const getSVGCoords = useCallback((e: MouseEvent | React.MouseEvent): { x: number; y: number } => {
    if (!svgRef.current) return { x: 0, y: 0 };
    const rect = svgRef.current.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * CANVAS_SIZE,
      y: ((e.clientY - rect.top) / rect.height) * CANVAS_SIZE,
    };
  }, []);

  const handleLayerMouseDown = useCallback(
    (e: React.MouseEvent, layer: Layer) => {
      e.stopPropagation();
      layerClickedRef.current = true;
      onLayerClick?.(layer.id);
      const pos = getLayerPosition(layer);
      if (isDraggable(layer) && pos) {
        const coords = getSVGCoords(e);
        dragRef.current = {
          layerId: layer.id,
          startX: coords.x,
          startY: coords.y,
          startHPos: pos.hPos,
          startVPos: pos.vPos,
        };
        setIsDragging(true);
      }
    },
    [onLayerClick, getSVGCoords]
  );

  const handleMouseMove = useCallback(
    (e: React.MouseEvent) => {
      if (!dragRef.current) return;
      const coords = getSVGCoords(e);
      const deltaX = coords.x - dragRef.current.startX;
      const deltaY = coords.y - dragRef.current.startY;
      const rawH = Math.max(0, Math.min(100, dragRef.current.startHPos + (deltaX / CANVAS_SIZE) * 100));
      const rawV = Math.max(0, Math.min(100, dragRef.current.startVPos + (deltaY / CANVAS_SIZE) * 100));
      const otherX = snapTargets.x.filter((t) => Math.abs(t - dragRef.current!.startHPos) > 1);
      const otherY = snapTargets.y.filter((t) => Math.abs(t - dragRef.current!.startVPos) > 1);
      const { snapped: snappedH } = snapToTargets(rawH, otherX, SNAP_THRESHOLD);
      const { snapped: snappedV } = snapToTargets(rawV, otherY, SNAP_THRESHOLD);
      onLayerDrag?.(dragRef.current.layerId, snappedH, snappedV);
    },
    [getSVGCoords, onLayerDrag, snapTargets]
  );

  const handleMouseUp = useCallback(
    (e: React.MouseEvent) => {
      if (!dragRef.current) return;
      const coords = getSVGCoords(e);
      const deltaX = coords.x - dragRef.current.startX;
      const deltaY = coords.y - dragRef.current.startY;
      const rawH = Math.max(0, Math.min(100, dragRef.current.startHPos + (deltaX / CANVAS_SIZE) * 100));
      const rawV = Math.max(0, Math.min(100, dragRef.current.startVPos + (deltaY / CANVAS_SIZE) * 100));
      const otherX = snapTargets.x.filter((t) => Math.abs(t - dragRef.current!.startHPos) > 1);
      const otherY = snapTargets.y.filter((t) => Math.abs(t - dragRef.current!.startVPos) > 1);
      const { snapped: snappedH } = snapToTargets(rawH, otherX, SNAP_THRESHOLD);
      const { snapped: snappedV } = snapToTargets(rawV, otherY, SNAP_THRESHOLD);
      onLayerDragEnd?.(dragRef.current.layerId, snappedH, snappedV);
      dragRef.current = null;
      setIsDragging(false);
    },
    [getSVGCoords, onLayerDragEnd, snapTargets]
  );

  const handleMouseLeave = useCallback(() => {
    if (dragRef.current) {
      dragRef.current = null;
      setIsDragging(false);
    }
  }, []);

  const renderCircleBorder = (layer: Extract<Layer, { type: 'circle' }>, key: string | number) => {
    const pixelRadius = (layer.radius / 100) * CANVAS_MAX;
    const pixelStroke = layer.strokeWidth === 0 ? 1.5 : (layer.strokeWidth / 100) * pixelRadius;
    const pathRadius = Math.max(0.5, pixelRadius - pixelStroke / 2);
    const bs = layer.borderStyle || 'single';
    const circ = 2 * Math.PI * pathRadius;
    const { strokeDasharray, strokeLinecap } = getBorderStrokeProps(bs, pixelStroke, circ);

    const finalDash =
      strokeDasharray ||
      (() => {
        if (!layer.lineBreak || layer.lineBreak === 0) return '0';
        const count = (layer.lineBreak / 100) * 120;
        const space = circ / Math.max(count, 1);
        return `${space * 0.75}, ${space * 0.25}`;
      })();

    const baseCircle = (r: number, sw: number, extraKey: string) => (
      <circle
        key={`${key}-${extraKey}`}
        cx={CENTER}
        cy={CENTER}
        r={Math.max(0.5, r)}
        fill="none"
        stroke={inkColor}
        strokeWidth={sw}
        strokeDasharray={typeof finalDash === 'string' ? finalDash : undefined}
        strokeLinecap={strokeLinecap}
        transform="rotate(-90 300 300)"
      />
    );

    if (bs === 'double') {
      const gap = pixelStroke * 1.5;
      return (
        <g key={key}>
          {baseCircle(pathRadius, pixelStroke, 'outer')}
          {baseCircle(pathRadius - gap, pixelStroke, 'inner')}
        </g>
      );
    }
    if (bs === 'triple') {
      const gap = pixelStroke * 1.3;
      return (
        <g key={key}>
          {baseCircle(pathRadius, pixelStroke, 'outer')}
          {baseCircle(pathRadius - gap, pixelStroke * 0.5, 'mid')}
          {baseCircle(pathRadius - gap * 2, pixelStroke, 'inner')}
        </g>
      );
    }
    if (bs === 'vintage') {
      const gap = pixelStroke * 2;
      const thinStroke = pixelStroke * 0.4;
      return (
        <g key={key}>
          {baseCircle(pathRadius, pixelStroke, 'outer')}
          {baseCircle(pathRadius - gap, thinStroke, 'inner')}
          <circle
            cx={CENTER}
            cy={CENTER}
            r={Math.max(0.5, pathRadius - gap * 0.5)}
            fill="none"
            stroke={inkColor}
            strokeWidth={thinStroke}
            strokeDasharray="2, 4"
            transform="rotate(-90 300 300)"
          />
        </g>
      );
    }
    if (bs === 'gear') {
      const toothH = pixelStroke * 2;
      const innerR = pathRadius - toothH;
      return (
        <g key={key}>
          {baseCircle(pathRadius, pixelStroke, 'outer')}
          {baseCircle(innerR, pixelStroke, 'inner')}
        </g>
      );
    }
    return baseCircle(pathRadius, pixelStroke, 'main');
  };

  const renderRectBorder = (layer: Extract<Layer, { type: 'rect' }>, key: string | number) => {
    const w = (layer.width / 100) * 500;
    const h = (layer.height / 100) * 500;
    const pixelStroke = layer.strokeWidth === 0 ? 1.5 : (layer.strokeWidth / 100) * 50;
    const bs = layer.borderStyle || 'single';
    const perim = 2 * (w + h);
    const { strokeDasharray, strokeLinecap } = getBorderStrokeProps(bs, pixelStroke, perim);

    const finalDash =
      strokeDasharray ||
      (() => {
        if (!layer.lineBreak || layer.lineBreak === 0) return '0';
        const count = (layer.lineBreak / 100) * 120;
        const space = perim / Math.max(count, 1);
        return `${space * 0.75}, ${space * 0.25}`;
      })();

    const baseRect = (
      x: number,
      y: number,
      rw: number,
      rh: number,
      sw: number,
      extraKey: string
    ) => (
      <rect
        key={`${key}-${extraKey}`}
        x={x}
        y={y}
        width={rw}
        height={rh}
        fill="none"
        stroke={inkColor}
        strokeWidth={sw}
        strokeDasharray={typeof finalDash === 'string' ? finalDash : undefined}
        strokeLinecap={strokeLinecap}
      />
    );

    if (bs === 'double') {
      const gap = pixelStroke * 1.5;
      return (
        <g key={key}>
          {baseRect(CENTER - w / 2, CENTER - h / 2, w, h, pixelStroke, 'outer')}
          {baseRect(CENTER - w / 2 + gap, CENTER - h / 2 + gap, w - gap * 2, h - gap * 2, pixelStroke, 'inner')}
        </g>
      );
    }
    if (bs === 'triple') {
      const gap = pixelStroke * 1.3;
      return (
        <g key={key}>
          {baseRect(CENTER - w / 2, CENTER - h / 2, w, h, pixelStroke, 'outer')}
          {baseRect(CENTER - w / 2 + gap, CENTER - h / 2 + gap, w - gap * 2, h - gap * 2, pixelStroke * 0.5, 'mid')}
          {baseRect(CENTER - w / 2 + gap * 2, CENTER - h / 2 + gap * 2, w - gap * 4, h - gap * 4, pixelStroke, 'inner')}
        </g>
      );
    }
    if (bs === 'vintage') {
      const gap = pixelStroke * 2;
      const thinStroke = pixelStroke * 0.4;
      return (
        <g key={key}>
          {baseRect(CENTER - w / 2, CENTER - h / 2, w, h, pixelStroke, 'outer')}
          {baseRect(CENTER - w / 2 + gap, CENTER - h / 2 + gap, w - gap * 2, h - gap * 2, thinStroke, 'inner')}
          <rect
            x={CENTER - w / 2 + gap * 0.5}
            y={CENTER - h / 2 + gap * 0.5}
            width={w - gap}
            height={h - gap}
            fill="none"
            stroke={inkColor}
            strokeWidth={thinStroke}
            strokeDasharray="2, 4"
          />
        </g>
      );
    }
    if (bs === 'gear') {
      const gap = pixelStroke * 2;
      return (
        <g key={key}>
          {baseRect(CENTER - w / 2, CENTER - h / 2, w, h, pixelStroke, 'outer')}
          {baseRect(CENTER - w / 2 + gap, CENTER - h / 2 + gap, w - gap * 2, h - gap * 2, pixelStroke, 'inner')}
        </g>
      );
    }
    return baseRect(CENTER - w / 2, CENTER - h / 2, w, h, pixelStroke, 'main');
  };

  const renderVisual = (layer: Layer) => {
    if (layer.type === 'circle') return renderCircleBorder(layer, layer.id);
    if (layer.type === 'rect') return renderRectBorder(layer, layer.id);
    if (layer.type === 'text') {
      const pixelRadius = (layer.radius / 100) * CANVAS_MAX;
      const pathId = `path-${layer.id}`;
      const circumference = 2 * Math.PI * pixelRadius;
      const rotation = (layer.startPoint / 100) * 360;
      const charCount = layer.text.length || 1;
      const targetLength = (layer.spacing / 100) * (circumference * ((charCount - 1) / charCount));
      const d = layer.reverse
        ? `M ${CENTER - pixelRadius}, ${CENTER} A ${pixelRadius} ${pixelRadius} 0 0 0 ${CENTER + pixelRadius}, ${CENTER}`
        : `M ${CENTER}, ${CENTER - pixelRadius} A ${pixelRadius} ${pixelRadius} 0 1 1 ${CENTER - 0.01}, ${CENTER - pixelRadius}`;
      if (layer.invert) {
        const bandR = pixelRadius;
        const bandH = layer.fontSize * 1.4;
        return (
          <g key={layer.id} transform={`rotate(${rotation} ${CENTER} ${CENTER})`}>
            <defs><path id={pathId} d={d} /></defs>
            <circle cx={CENTER} cy={CENTER} r={bandR} fill="none" stroke={inkColor} strokeWidth={bandH} opacity={0.25} />
            <text fill={inkColor} fontSize={layer.fontSize} fontFamily={layer.fontFamily} fontWeight={layer.bold ? 'bold' : 'normal'} fontStyle={layer.italic ? 'italic' : 'normal'} textAnchor="middle" dy={layer.reverse ? layer.fontSize * 0.8 : 0}>
              <textPath href={`#${pathId}`} startOffset="50%" textLength={layer.spacing > 0 ? targetLength : undefined} lengthAdjust="spacing">{layer.text}</textPath>
            </text>
          </g>
        );
      }
      return (
        <g key={layer.id} transform={`rotate(${rotation} ${CENTER} ${CENTER})`}>
          <defs><path id={pathId} d={d} /></defs>
          <text fill={inkColor} fontSize={layer.fontSize} fontFamily={layer.fontFamily} fontWeight={layer.bold ? 'bold' : 'normal'} fontStyle={layer.italic ? 'italic' : 'normal'} textAnchor="middle" dy={layer.reverse ? layer.fontSize * 0.8 : 0}>
            <textPath href={`#${pathId}`} startOffset="50%" textLength={layer.spacing > 0 ? targetLength : undefined} lengthAdjust="spacing">{layer.text}</textPath>
          </text>
        </g>
      );
    }
    if (layer.type === 'straight-text') {
      const xPos = (layer.hPos / 100) * CANVAS_SIZE;
      const yPos = (layer.vPos / 100) * CANVAS_SIZE;
      const rot = `rotate(${(layer.rotation / 100) * 360} ${xPos} ${yPos})`;
      if (layer.invert) {
        const padX = layer.fontSize * 0.5;
        const padY = layer.fontSize * 0.3;
        const textW = layer.text.length * layer.fontSize * 0.6;
        return (
          <g key={layer.id}>
            <rect x={xPos - textW / 2 - padX} y={yPos - layer.fontSize / 2 - padY} width={textW + padX * 2} height={layer.fontSize + padY * 2} fill={inkColor} rx={2} transform={rot} />
            <text x={xPos} y={yPos} fill="white" fontSize={layer.fontSize} fontFamily={layer.fontFamily} fontWeight={layer.bold ? 'bold' : 'normal'} fontStyle={layer.italic ? 'italic' : 'normal'} textAnchor="middle" dominantBaseline="middle" transform={rot}>
              {layer.text}
            </text>
          </g>
        );
      }
      return (
        <text
          key={layer.id}
          x={xPos}
          y={yPos}
          fill={inkColor}
          fontSize={layer.fontSize}
          fontFamily={layer.fontFamily}
          fontWeight={layer.bold ? 'bold' : 'normal'}
          fontStyle={layer.italic ? 'italic' : 'normal'}
          textAnchor="middle"
          dominantBaseline="middle"
          transform={rot}
        >
          {layer.text}
        </text>
      );
    }
    if (layer.type === 'shape') {
      const pixelSize = (layer.size / 100) * CANVAS_MAX;
      const pixelStroke = layer.strokeWidth === 0 ? 1.5 : (layer.strokeWidth / 100) * 30;
      const d = getShapePath(layer.shapeType, CENTER, CENTER, pixelSize);
      const bs = layer.borderStyle || 'single';
      const { strokeDasharray, strokeLinecap } = getBorderStrokeProps(bs, pixelStroke, pixelSize * 6);
      const basePath = (extraKey: string, pathD: string, sw: number, scale?: number) => (
        <path
          key={`${layer.id}-${extraKey}`}
          d={scale ? getShapePath(layer.shapeType, CENTER, CENTER, pixelSize * scale) : pathD}
          fill="none"
          stroke={inkColor}
          strokeWidth={sw}
          strokeLinejoin="round"
          strokeLinecap={strokeLinecap}
          strokeDasharray={strokeDasharray}
          transform={layer.rotation ? `rotate(${(layer.rotation / 100) * 360} ${CENTER} ${CENTER})` : undefined}
        />
      );
      if (bs === 'double') {
        return <g key={layer.id}>{basePath('outer', d, pixelStroke)}{basePath('inner', d, pixelStroke, 0.88)}</g>;
      }
      if (bs === 'triple') {
        return <g key={layer.id}>{basePath('outer', d, pixelStroke)}{basePath('mid', d, pixelStroke * 0.5, 0.92)}{basePath('inner', d, pixelStroke, 0.84)}</g>;
      }
      if (bs === 'vintage') {
        return (
          <g key={layer.id}>
            {basePath('outer', d, pixelStroke)}
            <path d={getShapePath(layer.shapeType, CENTER, CENTER, pixelSize * 0.93)} fill="none" stroke={inkColor} strokeWidth={pixelStroke * 0.3} strokeDasharray="2, 4" strokeLinejoin="round" transform={layer.rotation ? `rotate(${(layer.rotation / 100) * 360} ${CENTER} ${CENTER})` : undefined} />
            {basePath('inner', d, pixelStroke * 0.4, 0.86)}
          </g>
        );
      }
      if (bs === 'gear') {
        return <g key={layer.id}>{basePath('outer', d, pixelStroke)}{basePath('inner', d, pixelStroke, 0.85)}</g>;
      }
      return basePath('main', d, pixelStroke);
    }
    if (layer.type === 'icon') {
      const pixelSize = (layer.size / 100) * CANVAS_MAX * 0.5;
      const xPos = (layer.hPos / 100) * CANVAS_SIZE;
      const yPos = (layer.vPos / 100) * CANVAS_SIZE;
      const d = getIconPath(layer.iconType, xPos, yPos, pixelSize);
      return (
        <path
          key={layer.id}
          d={d}
          fill={layer.filled ? inkColor : 'none'}
          stroke={inkColor}
          strokeWidth={layer.filled ? 0 : 1.5}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      );
    }
    if (layer.type === 'image') {
      const pixelSize = (layer.size / 100) * CANVAS_MAX;
      const xPos = (layer.hPos / 100) * CANVAS_SIZE;
      const yPos = (layer.vPos / 100) * CANVAS_SIZE;
      const rot = layer.rotation ? (layer.rotation / 100) * 360 : 0;
      const transform = rot ? `rotate(${rot} ${xPos} ${yPos})` : undefined;
      if (layer.dataUrl) {
        return (
          <image
            key={layer.id}
            href={layer.dataUrl}
            x={xPos - pixelSize}
            y={yPos - pixelSize}
            width={pixelSize * 2}
            height={pixelSize * 2}
            preserveAspectRatio="xMidYMid meet"
            transform={transform}
          />
        );
      }
      if (layer.clipartPaths?.length) {
        const scale = (pixelSize * 2) / 100;
        const rot = layer.rotation ? (layer.rotation / 100) * 360 : 0;
        const gTransform = `translate(${xPos - pixelSize},${yPos - pixelSize}) scale(${scale})${rot ? ` rotate(${rot} 50 50)` : ''}`;
        return (
          <g key={layer.id} transform={gTransform}>
            {layer.clipartPaths.map((pathD, i) => (
              <path key={i} d={pathD} fill={layer.clipartFilled ? inkColor : 'none'} stroke={inkColor} strokeWidth={layer.clipartFilled ? 0 : 2} strokeLinejoin="round" strokeLinecap="round" />
            ))}
          </g>
        );
      }
      return null;
    }
    return null;
  };

  const cursorStyle = (layer: Layer) =>
    (layer as { locked?: boolean }).locked ? 'not-allowed' : isDraggable(layer) ? 'move' : 'pointer';

  const renderHitArea = (layer: Layer) => {
    const handleMouseDown = (e: React.MouseEvent) => handleLayerMouseDown(e, layer);
    if (layer.type === 'circle') {
      const pixelRadius = (layer.radius / 100) * CANVAS_MAX;
      const pixelStroke = layer.strokeWidth === 0 ? 1.5 : (layer.strokeWidth / 100) * pixelRadius;
      const pathRadius = Math.max(0.5, pixelRadius - pixelStroke / 2);
      const hitStroke = Math.max(14, pixelStroke + 12);
      return (
        <circle
          cx={CENTER}
          cy={CENTER}
          r={pathRadius}
          fill="none"
          stroke="transparent"
          strokeWidth={hitStroke}
          pointerEvents="stroke"
          style={{ cursor: cursorStyle(layer) }}
          onMouseDown={handleMouseDown}
        />
      );
    }
    if (layer.type === 'rect') {
      const w = (layer.width / 100) * 500;
      const h = (layer.height / 100) * 500;
      const pixelStroke = layer.strokeWidth === 0 ? 1.5 : (layer.strokeWidth / 100) * 50;
      const hitStroke = Math.max(14, pixelStroke + 12);
      return (
        <rect
          x={CENTER - w / 2}
          y={CENTER - h / 2}
          width={w}
          height={h}
          fill="none"
          stroke="transparent"
          strokeWidth={hitStroke}
          pointerEvents="stroke"
          style={{ cursor: cursorStyle(layer) }}
          onMouseDown={handleMouseDown}
        />
      );
    }
    if (layer.type === 'text') {
      const pixelRadius = (layer.radius / 100) * CANVAS_MAX;
      const hitStroke = Math.max(16, layer.fontSize * 1.2);
      return (
        <circle
          cx={CENTER}
          cy={CENTER}
          r={pixelRadius}
          fill="none"
          stroke="transparent"
          strokeWidth={hitStroke}
          pointerEvents="stroke"
          style={{ cursor: cursorStyle(layer) }}
          onMouseDown={handleMouseDown}
        />
      );
    }
    if (layer.type === 'straight-text') {
      const xPos = (layer.hPos / 100) * CANVAS_SIZE;
      const yPos = (layer.vPos / 100) * CANVAS_SIZE;
      const boxSize = Math.max(layer.fontSize * 2, 40);
      const rotDeg = (layer.rotation / 100) * 360;
      const rot = rotDeg ? `rotate(${rotDeg} ${xPos} ${yPos})` : undefined;
      return (
        <rect
          x={xPos - boxSize / 2}
          y={yPos - boxSize / 2}
          width={boxSize}
          height={boxSize}
          fill="transparent"
          style={{ cursor: cursorStyle(layer) }}
          transform={rot}
          onMouseDown={handleMouseDown}
        />
      );
    }
    if (layer.type === 'icon') {
      const pixelSize = (layer.size / 100) * CANVAS_MAX * 0.5;
      const xPos = (layer.hPos / 100) * CANVAS_SIZE;
      const yPos = (layer.vPos / 100) * CANVAS_SIZE;
      return (
        <rect
          x={xPos - pixelSize}
          y={yPos - pixelSize}
          width={pixelSize * 2}
          height={pixelSize * 2}
          fill="transparent"
          style={{ cursor: cursorStyle(layer) }}
          onMouseDown={handleMouseDown}
        />
      );
    }
    if (layer.type === 'shape') {
      const pixelSize = (layer.size / 100) * CANVAS_MAX;
      const pixelStroke = layer.strokeWidth === 0 ? 1.5 : (layer.strokeWidth / 100) * 30;
      const hitStroke = Math.max(16, pixelStroke + 12);
      const d = getShapePath(layer.shapeType, CENTER, CENTER, pixelSize);
      const rotDeg = (layer.rotation / 100) * 360;
      const rot = rotDeg ? `rotate(${rotDeg} ${CENTER} ${CENTER})` : undefined;
      return (
        <path
          d={d}
          fill="none"
          stroke="transparent"
          strokeWidth={hitStroke}
          strokeLinejoin="round"
          strokeLinecap="round"
          pointerEvents="stroke"
          style={{ cursor: cursorStyle(layer) }}
          transform={rot}
          onMouseDown={handleMouseDown}
        />
      );
    }
    if (layer.type === 'image') {
      const pixelSize = (layer.size / 100) * CANVAS_MAX;
      const xPos = (layer.hPos / 100) * CANVAS_SIZE;
      const yPos = (layer.vPos / 100) * CANVAS_SIZE;
      const rotDeg = layer.rotation ? (layer.rotation / 100) * 360 : 0;
      const rot = rotDeg ? `rotate(${rotDeg} ${xPos} ${yPos})` : undefined;
      return (
        <rect
          x={xPos - pixelSize}
          y={yPos - pixelSize}
          width={pixelSize * 2}
          height={pixelSize * 2}
          fill="transparent"
          style={{ cursor: cursorStyle(layer) }}
          transform={rot}
          onMouseDown={handleMouseDown}
        />
      );
    }
    return null;
  };

  const renderSelectionIndicator = (layer: Layer) => {
    if (selectedId !== layer.id) return null;
    const strokeColor = '#3b82f6';
    const strokeWidth = 2;
    if (layer.type === 'straight-text') {
      const xPos = (layer.hPos / 100) * CANVAS_SIZE;
      const yPos = (layer.vPos / 100) * CANVAS_SIZE;
      const textW = Math.max(layer.text.length * layer.fontSize * 0.65, 30);
      const textH = layer.fontSize * 1.4;
      const pad = 6;
      const rotDeg = (layer.rotation / 100) * 360;
      const rot = rotDeg ? `rotate(${rotDeg} ${xPos} ${yPos})` : undefined;
      return (
        <rect
          key={`sel-${layer.id}`}
          x={xPos - textW / 2 - pad}
          y={yPos - textH / 2 - pad}
          width={textW + pad * 2}
          height={textH + pad * 2}
          fill="none"
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeDasharray="6,4"
          rx={4}
          pointerEvents="none"
          transform={rot}
        />
      );
    }
    if (layer.type === 'icon') {
      const pixelSize = (layer.size / 100) * CANVAS_MAX * 0.5;
      const xPos = (layer.hPos / 100) * CANVAS_SIZE;
      const yPos = (layer.vPos / 100) * CANVAS_SIZE;
      return (
        <rect
          key={`sel-${layer.id}`}
          x={xPos - pixelSize - 4}
          y={yPos - pixelSize - 4}
          width={pixelSize * 2 + 8}
          height={pixelSize * 2 + 8}
          fill="none"
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeDasharray="6,4"
          rx={4}
          pointerEvents="none"
        />
      );
    }
    if (layer.type === 'image') {
      const pixelSize = (layer.size / 100) * CANVAS_MAX;
      const xPos = (layer.hPos / 100) * CANVAS_SIZE;
      const yPos = (layer.vPos / 100) * CANVAS_SIZE;
      return (
        <rect
          key={`sel-${layer.id}`}
          x={xPos - pixelSize - 4}
          y={yPos - pixelSize - 4}
          width={pixelSize * 2 + 8}
          height={pixelSize * 2 + 8}
          fill="none"
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeDasharray="6,4"
          rx={4}
          pointerEvents="none"
        />
      );
    }
    if (layer.type === 'shape') {
      const pixelSize = (layer.size / 100) * CANVAS_MAX;
      const d = getShapePath(layer.shapeType, CENTER, CENTER, pixelSize + 6);
      const rot = layer.rotation ? `rotate(${(layer.rotation / 100) * 360} ${CENTER} ${CENTER})` : undefined;
      return (
        <path
          key={`sel-${layer.id}`}
          d={d}
          fill="none"
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeDasharray="6,4"
          strokeLinejoin="round"
          pointerEvents="none"
          transform={rot}
        />
      );
    }
    if (layer.type === 'circle') {
      const pixelRadius = (layer.radius / 100) * CANVAS_MAX;
      return (
        <circle
          key={`sel-${layer.id}`}
          cx={CENTER}
          cy={CENTER}
          r={pixelRadius + 6}
          fill="none"
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeDasharray="6,4"
          pointerEvents="none"
        />
      );
    }
    if (layer.type === 'rect') {
      const w = (layer.width / 100) * 500;
      const h = (layer.height / 100) * 500;
      return (
        <rect
          key={`sel-${layer.id}`}
          x={CENTER - w / 2 - 6}
          y={CENTER - h / 2 - 6}
          width={w + 12}
          height={h + 12}
          fill="none"
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeDasharray="6,4"
          rx={2}
          pointerEvents="none"
        />
      );
    }
    return null;
  };

  if (preview) {
    return (
      <svg
        viewBox={`0 0 ${CANVAS_SIZE} ${CANVAS_SIZE}`}
        className={`aspect-square w-full max-h-full max-w-full shrink-0 bg-transparent ${previewClassName ?? ''}`}
        style={{ display: 'block' }}
        preserveAspectRatio="xMidYMid meet"
      >
        <rect x={0} y={0} width={CANVAS_SIZE} height={CANVAS_SIZE} fill="transparent" />
        {layers.filter((l) => l.visible !== false).map((layer) => (
          <g key={layer.id}>{renderVisual(layer)}</g>
        ))}
      </svg>
    );
  }

  const activeBg = backgroundOptions.find((o) => o.id === activeBgId) ?? backgroundOptions[0];

  const btnLabel = 'text-sm font-medium';
  return (
    <main className="flex min-h-[480px] flex-1 flex-col bg-muted/50 p-4">
      <div className="flex flex-wrap items-center justify-center gap-2 pb-2 shrink-0">
        {backgroundOptions.length > 0 && onBackgroundChange && (
          <Popover>
            <PopoverTrigger asChild>
              <Button size="sm" variant="outline" className={`gap-1.5 ${btnLabel}`}>
                <span
                  className="w-4 h-4 shrink-0 rounded border border-border"
                  style={{
                    backgroundColor: activeBg?.bg,
                    backgroundImage: activeBg?.bgImage,
                    backgroundSize: activeBg?.bgSize,
                  }}
                />
                {t('background')}
              </Button>
            </PopoverTrigger>
            <PopoverContent align="center" side="bottom" className="w-auto p-4">
              <div className="flex items-center gap-2">
                {backgroundOptions.map((bg) => {
                  const isActive = activeBgId === bg.id;
                  return (
                    <button
                      key={bg.id}
                      type="button"
                      onClick={() => onBackgroundChange(bg.id)}
                      className={`w-8 h-8 rounded-full border-2 transition-all shrink-0 ${
                        isActive ? 'border-primary scale-110' : 'border-border hover:border-muted-foreground/50'
                      }`}
                      title={bg.label}
                      style={{
                        backgroundColor: bg.bg,
                        backgroundImage: bg.bgImage,
                        backgroundSize: bg.bgSize,
                        backgroundPosition: bg.bgPos ?? '0 0',
                      }}
                    />
                  );
                })}
              </div>
            </PopoverContent>
          </Popover>
        )}
        {onAgingLevelChange && onShowAgingPicker && (
          <Popover open={showAgingPicker} onOpenChange={onShowAgingPicker}>
            <PopoverTrigger asChild>
              <Button
                size="sm"
                variant="outline"
                className={`gap-1.5 ${btnLabel} ${showAgingPicker ? 'border-primary text-primary' : ''}`}
              >
                <Sparkles size={14} />
                {t('agingEffect')}
                {agingLevel > 0 && <span className="ml-0.5 font-bold text-primary">({agingLevel})</span>}
              </Button>
            </PopoverTrigger>
            <PopoverContent align="center" side="bottom" className="w-auto p-2">
              <div className="flex gap-1.5">
                {[0, 1, 2, 3, 4, 5, 6].map((level) => (
                  <button
                    key={level}
                    type="button"
                    onClick={() => onAgingLevelChange(level)}
                    className={`w-9 h-9 rounded-lg text-sm font-bold transition-all border shrink-0 ${
                      agingLevel === level ? 'bg-neutral-800 text-white border-neutral-800 hover:bg-neutral-700' : 'bg-muted text-foreground hover:bg-muted/80 border-border'
                    }`}
                  >
                    {level}
                  </button>
                ))}
              </div>
            </PopoverContent>
          </Popover>
        )}
        {onInkColorChange && (
          <Popover>
            <PopoverTrigger asChild>
              <Button size="sm" variant="outline" className={`gap-1.5 ${btnLabel}`}>
                <span
                  className="h-4 w-4 shrink-0 rounded border border-border"
                  style={{ backgroundColor: inkColor }}
                />
                <Palette size={14} />
                {tToolbar('chooseColor')}
              </Button>
            </PopoverTrigger>
            <PopoverContent align="center" side="bottom" className="w-auto p-4">
              <ColorPicker
                color={inkColor}
                onChange={(c) => onInkColorChange(c)}
                label={tToolbar('chooseColor')}
              />
            </PopoverContent>
          </Popover>
        )}
      </div>
      <div className="flex flex-1 min-h-0 items-center justify-center min-w-0">
        <div
          ref={stampWrapperRef}
          className="flex aspect-square w-full max-w-xl items-center justify-center rounded-xl border border-border shadow-sm overflow-hidden p-4"
          style={{
            opacity: canvasOpacity / 100,
            backgroundColor: canvasBg?.bg,
            backgroundImage: canvasBg?.bgImage,
            backgroundSize: canvasBg?.bgSize,
            backgroundPosition: canvasBg?.bgPos ?? '0 0',
          }}
        >
          <div className="relative w-full h-full flex items-center justify-center">
          <svg
            ref={svgRef}
            viewBox={`0 0 ${CANVAS_SIZE} ${CANVAS_SIZE}`}
            className="w-full h-full touch-none bg-transparent"
            style={{ maxHeight: '100%', maxWidth: '100%', cursor: isDragging ? 'move' : undefined }}
            filter={agingLevel >= 1 && agingLevel <= 6 ? `url(#aging-mask-${agingLevel})` : undefined}
            onMouseMove={isDragging ? handleMouseMove : undefined}
            onMouseUp={isDragging ? handleMouseUp : undefined}
            onMouseLeave={isDragging ? handleMouseLeave : undefined}
            onClick={() => {
              if (layerClickedRef.current) {
                layerClickedRef.current = false;
                return;
              }
              if (!isDragging) onDeselect?.();
            }}
          >
            {/* 蒙版做旧：1/2/3 档放大 2 倍+很强对比，4/5/6 档适度，做旧明显 */}
            {agingLevel >= 1 && agingLevel <= 6 && (() => {
              const strong = agingLevel <= 3;
              const scale = strong ? 2 : 1.2;
              const slope = strong ? 3.2 : 1.5;
              const intercept = strong ? -1.1 : -0.25;
              const off = (scale - 1) / 2;
              return (
                <defs>
                  <filter id={`aging-mask-${agingLevel}`} x="0" y="0" width="100%" height="100%" filterUnits="objectBoundingBox" primitiveUnits="objectBoundingBox">
                    <feImage href={`/old/Effect-${agingLevel}.png`} result="agingTex" x={String(-off)} y={String(-off)} width={String(scale)} height={String(scale)} preserveAspectRatio="xMidYMid slice" />
                    <feColorMatrix in="agingTex" result="agingMaskRaw" type="luminanceToAlpha" />
                    <feComponentTransfer in="agingMaskRaw" result="agingMaskInv">
                      <feFuncA type="linear" slope="-1" intercept="1" />
                    </feComponentTransfer>
                    <feComponentTransfer in="agingMaskInv" result="agingMask">
                      <feFuncA type="linear" slope={slope} intercept={intercept} />
                    </feComponentTransfer>
                    <feComposite in="SourceGraphic" in2="agingMask" operator="in" />
                  </filter>
                </defs>
              );
            })()}
            <rect x={0} y={0} width={CANVAS_SIZE} height={CANVAS_SIZE} fill="transparent" />
            {layers.filter((l) => l.visible !== false).map((layer) => {
              const isHighlight = hoveredLayerId == null || hoveredLayerId === layer.id;
              return (
                <g
                  key={layer.id}
                  style={
                    !preview && hoveredLayerId != null && !isHighlight
                      ? { opacity: 0.35, filter: 'grayscale(1)', transition: 'opacity 0.15s ease, filter 0.15s ease' }
                      : !preview ? { transition: 'opacity 0.15s ease, filter 0.15s ease' } : undefined
                  }
                >
                  {renderVisual(layer)}
                  {renderHitArea(layer)}
                </g>
              );
            })}
            {/* 选中图层辅助线（蓝色虚线）：导出前先取消选中，此处自然不渲染 */}
            {layers.filter((l) => l.visible !== false).map((layer) => (
              <g key={`ind-${layer.id}`}>{renderSelectionIndicator(layer)}</g>
            ))}
          </svg>
          </div>
        </div>
      </div>
      {!preview && (onOpacityChange != null || onPlateSizeClick != null) && (
        <div className="flex flex-wrap items-center justify-center gap-2 pt-2 shrink-0">
          {onOpacityChange != null && (
            <div className={`flex h-9 items-center gap-2 rounded-lg border border-border bg-background px-3 shadow-sm ${btnLabel}`}>
              <span className="shrink-0 text-foreground">{t('opacity')}:</span>
              <button
                type="button"
                onClick={() => onOpacityChange(Math.max(0, canvasOpacity - 5))}
                className="w-7 h-7 shrink-0 rounded-md border border-border flex items-center justify-center text-muted-foreground hover:bg-muted transition-colors"
              >
                <Minus size={12} />
              </button>
              <span className="font-bold text-primary w-6 text-center tabular-nums shrink-0 text-sm">{canvasOpacity}</span>
              <button
                type="button"
                onClick={() => onOpacityChange(Math.min(100, canvasOpacity + 5))}
                className="w-7 h-7 shrink-0 rounded-md border border-border flex items-center justify-center text-muted-foreground hover:bg-muted transition-colors"
              >
                <Plus size={12} />
              </button>
            </div>
          )}
          {onPlateSizeClick != null && (
            <button
              type="button"
              onClick={onPlateSizeClick}
              className={`flex h-9 items-center gap-2 rounded-lg border border-border bg-background px-3 shadow-sm hover:border-primary/50 transition-colors shrink-0 ${btnLabel} text-foreground`}
            >
              <span className="shrink-0">{t('plateSize')}:</span>
              <span className="font-bold text-primary underline underline-offset-2">
                {stampShape === 'circle' || stampShape === 'triangle' ? `${plateSize.w}` : `${plateSize.w}×${plateSize.h}`}
              </span>
              <span className="shrink-0">/{t('mm')}</span>
            </button>
          )}
        </div>
      )}
    </main>
  );
}
