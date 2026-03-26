'use client';

import { useTranslations } from 'next-intl';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { ChevronLeft, ChevronRight, ArrowDownUp } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Layer, BorderStyle } from '../types';
import { PRESET_FONTS } from '../lib/fonts';

const BORDER_STYLE_KEYS: BorderStyle[] = ['single', 'double', 'triple', 'dashed', 'dotted', 'vintage', 'rope', 'gear'];

// 与参考框架一致的边框样式 SVG 预览（每种样式对应不同图标）
function BorderPreview({ style, active }: { style: BorderStyle; active: boolean }) {
  const color = active ? 'var(--primary)' : 'var(--muted-foreground)';
  const sw = 2;
  const r = 16;
  const cx = 22;
  const cy = 22;
  const commonProps = { cx, cy, fill: 'none' as const, stroke: color };

  switch (style) {
    case 'single':
      return <circle {...commonProps} r={r} strokeWidth={sw} />;
    case 'double':
      return (
        <>
          <circle {...commonProps} r={r} strokeWidth={sw} />
          <circle {...commonProps} r={r - 4} strokeWidth={sw} />
        </>
      );
    case 'triple':
      return (
        <>
          <circle {...commonProps} r={r} strokeWidth={sw} />
          <circle {...commonProps} r={r - 3.5} strokeWidth={1} />
          <circle {...commonProps} r={r - 7} strokeWidth={sw} />
        </>
      );
    case 'dashed':
      return <circle {...commonProps} r={r} strokeWidth={sw} strokeDasharray="6, 3" />;
    case 'dotted':
      return (
        <circle
          {...commonProps}
          r={r}
          strokeWidth={sw}
          strokeDasharray="1, 4"
          strokeLinecap="round"
        />
      );
    case 'vintage':
      return (
        <>
          <circle {...commonProps} r={r} strokeWidth={sw} />
          <circle {...commonProps} r={r - 3} strokeWidth={0.8} strokeDasharray="2, 3" />
          <circle {...commonProps} r={r - 6} strokeWidth={0.8} />
        </>
      );
    case 'rope':
      return (
        <circle
          {...commonProps}
          r={r}
          strokeWidth={sw + 1}
          strokeDasharray="4, 3"
          strokeLinecap="round"
        />
      );
    case 'gear':
      return (
        <>
          <circle {...commonProps} r={r} strokeWidth={sw} strokeDasharray="5, 5" />
          <circle {...commonProps} r={r - 4} strokeWidth={sw} />
        </>
      );
    default:
      return <circle {...commonProps} r={r} strokeWidth={sw} />;
  }
}

const TEXT_LAYOUT_PRESETS = [
  { key: 'center', labelKey: 'center' as const, icon: '⊡', toType: 'straight-text' as const, props: { hPos: 50, vPos: 50, rotation: 0 } },
  { key: 'top-arc', labelKey: 'topArc' as const, icon: '⌒', toType: 'text' as const, props: { radius: 78, spacing: 80, startPoint: 0, reverse: false } },
  { key: 'bottom-arc', labelKey: 'bottomArc' as const, icon: '⌣', toType: 'text' as const, props: { radius: 78, spacing: 75, startPoint: 50, reverse: true } },
  { key: 'top-left', labelKey: 'topLeft' as const, icon: '◸', toType: 'straight-text' as const, props: { hPos: 25, vPos: 25, rotation: 0 } },
  { key: 'top-right', labelKey: 'topRight' as const, icon: '◹', toType: 'straight-text' as const, props: { hPos: 75, vPos: 25, rotation: 0 } },
  { key: 'bottom', labelKey: 'bottom' as const, icon: '⊥', toType: 'straight-text' as const, props: { hPos: 50, vPos: 75, rotation: 0 } },
];

const PANEL_TITLE_KEYS = [
  'circleProperties',
  'rectProperties',
  'textProperties',
  'straightTextProperties',
  'iconProperties',
  'shapeProperties',
  'imageProperties',
] as const;
type PanelTitleKey = (typeof PANEL_TITLE_KEYS)[number];

const PROPERTIES_TITLE_KEYS: Record<Layer['type'], PanelTitleKey> = {
  circle: 'circleProperties',
  rect: 'rectProperties',
  text: 'textProperties',
  'straight-text': 'straightTextProperties',
  icon: 'iconProperties',
  shape: 'shapeProperties',
  image: 'imageProperties',
};

export interface ControlPanelProps {
  activeLayer: Layer | null;
  onUpdateLayer: (key: string, value: unknown) => void;
  onReplaceLayer?: (partial: Partial<Layer>) => void;
}

type SliderLabelKey =
  | 'width'
  | 'height'
  | 'stroke'
  | 'break'
  | 'radius'
  | 'radiusText'
  | 'distribution'
  | 'startPoint'
  | 'horizontal'
  | 'vertical'
  | 'rotation'
  | 'size';

/** 按官方文档：用字面量 key 调用 t()，避免变量 key 导致类型错误 */
function getPanelTitle(
  t: ReturnType<typeof useTranslations<'StampEditor.panel'>>,
  key: PanelTitleKey
): string {
  switch (key) {
    case 'circleProperties': return t('circleProperties');
    case 'rectProperties': return t('rectProperties');
    case 'textProperties': return t('textProperties');
    case 'straightTextProperties': return t('straightTextProperties');
    case 'iconProperties': return t('iconProperties');
    case 'shapeProperties': return t('shapeProperties');
    case 'imageProperties': return t('imageProperties');
    default: return '';
  }
}

type LayoutLabelKey = 'center' | 'topArc' | 'bottomArc' | 'topLeft' | 'topRight' | 'bottom';
function getLayoutLabel(
  t: ReturnType<typeof useTranslations<'StampEditor.panel'>>,
  key: LayoutLabelKey
): string {
  switch (key) {
    case 'center': return t('center');
    case 'topArc': return t('topArc');
    case 'bottomArc': return t('bottomArc');
    case 'topLeft': return t('topLeft');
    case 'topRight': return t('topRight');
    case 'bottom': return t('bottom');
    default: return '';
  }
}

export default function ControlPanel({ activeLayer, onUpdateLayer, onReplaceLayer }: ControlPanelProps) {
  const t = useTranslations('StampEditor.panel');

  const renderSliderRow = (
    labelKey: SliderLabelKey,
    value: number,
    setValue: (v: number) => void,
    min = 0,
    max = 100,
    step = 1,
    options?: { labelUppercase?: boolean }
  ) => (
    <div key={labelKey} className="space-y-1.5">
      <div className="flex justify-between items-center">
        <Label
          className={
            options?.labelUppercase
              ? 'text-[10px] font-bold text-muted-foreground uppercase'
              : 'text-xs font-medium text-foreground'
          }
        >
          {t(labelKey)}
        </Label>
        <span className="text-primary font-mono text-[10px] font-bold">[{value.toFixed(1)}]</span>
      </div>
      <div className="flex items-center gap-2">
        <Button
          type="button"
          size="icon"
          variant="ghost"
          className="h-7 w-7 shrink-0 text-muted-foreground hover:text-primary"
          onClick={() => setValue(Math.max(min, value - step))}
        >
          <ChevronLeft size={14} />
        </Button>
        <Slider
          className="flex-1"
          value={[value]}
          onValueChange={([v]) => setValue(v)}
          min={min}
          max={max}
          step={step}
        />
        <Button
          type="button"
          size="icon"
          variant="ghost"
          className="h-7 w-7 shrink-0 text-muted-foreground hover:text-primary"
          onClick={() => setValue(Math.min(max, value + step))}
        >
          <ChevronRight size={14} />
        </Button>
      </div>
    </div>
  );

  const renderBorderStyle = (borderStyle: BorderStyle) => (
    <div className="mt-4">
      <Label className="mb-2 block text-xs font-medium text-foreground">{t('borderStyle')}</Label>
      <div className="grid grid-cols-4 gap-1.5">
        {BORDER_STYLE_KEYS.map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => onUpdateLayer('borderStyle', key)}
            className={cn(
              'flex flex-col items-center gap-1 rounded-md border p-1.5 transition-all',
              borderStyle === key
                ? 'border-primary bg-primary/10'
                : 'border-border hover:bg-muted/50'
            )}
            title={t(key)}
          >
            <svg width="44" height="44" viewBox="0 0 44 44" className="shrink-0">
              <BorderPreview style={key} active={borderStyle === key} />
            </svg>
            <span
              className={cn(
                'text-[9px] font-bold',
                borderStyle === key ? 'text-primary' : 'text-muted-foreground'
              )}
            >
              {t(key)}
            </span>
          </button>
        ))}
      </div>
    </div>
  );

  if (activeLayer == null) {
    return (
      <aside className="flex w-72 shrink-0 flex-col min-h-0 overflow-y-auto border-l border-border bg-background">
        <div className="border-b border-border px-4 py-3">
          <p className="text-center text-xs italic text-muted-foreground">{t('selectLayer')}</p>
        </div>
        <div className="flex flex-1 flex-col p-4" />
      </aside>
    );
  }

  const titleKey = PROPERTIES_TITLE_KEYS[activeLayer.type];

  return (
    <aside className="flex w-72 shrink-0 flex-col min-h-0 overflow-y-auto border-l border-border bg-background">
      <div className="shrink-0 border-b border-border px-4 py-3">
        <p className="text-center text-xs font-medium text-foreground truncate" title={activeLayer.name}>
          {activeLayer.name}
        </p>
      </div>
      <div className="flex flex-1 flex-col p-4">
        <h3 className="border-b border-border pb-2 text-sm font-semibold text-foreground">
          {getPanelTitle(t, titleKey)}
        </h3>

        <div className="mt-4 space-y-4">
          {/* ---------- text / straight-text：文字内容、字体、字号、B/I、反向、反白 ---------- */}
          {(activeLayer.type === 'text' || activeLayer.type === 'straight-text') && (
            <>
              <div className="space-y-1.5">
                <Input
                  type="text"
                  value={activeLayer.text}
                  onChange={(e) => onUpdateLayer('text', e.target.value)}
                  className="w-full border-0 border-b-2 border-primary rounded-none px-0 py-1 text-lg font-bold outline-none bg-transparent focus-visible:ring-0"
                />
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex-1 min-w-[100px] space-y-1.5">
                  <Label className="text-xs font-medium text-foreground">{t('fontFamily')}</Label>
                  <select
                    value={activeLayer.fontFamily}
                    onChange={(e) => onUpdateLayer('fontFamily', e.target.value)}
                    className="w-full h-9 rounded-md border border-input bg-transparent px-3 py-1 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {PRESET_FONTS.map((font) => (
                      <option key={font.value} value={font.value}>
                        {font.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium text-foreground">{t('fontSize')}</Label>
                  <Input
                    type="number"
                    min={8}
                    max={120}
                    value={activeLayer.fontSize}
                    onChange={(e) => onUpdateLayer('fontSize', Number(e.target.value) || 24)}
                    className="w-14 h-9 text-center text-sm"
                  />
                </div>
                <div className="flex items-end gap-1">
                  <Button
                    type="button"
                    variant={activeLayer.bold ? 'default' : 'outline'}
                    size="icon"
                    className="h-9 w-9 font-bold"
                    onClick={() => onUpdateLayer('bold', !activeLayer.bold)}
                    title={t('bold')}
                  >
                    B
                  </Button>
                  <Button
                    type="button"
                    variant={activeLayer.italic ? 'default' : 'outline'}
                    size="icon"
                    className="h-9 w-9 italic"
                    onClick={() => onUpdateLayer('italic', !activeLayer.italic)}
                    title={t('italic')}
                  >
                    I
                  </Button>
                  {activeLayer.type === 'text' && (
                    <Button
                      type="button"
                      variant={activeLayer.reverse ? 'default' : 'outline'}
                      size="icon"
                      className="h-9 w-9"
                      onClick={() => onUpdateLayer('reverse', !activeLayer.reverse)}
                      title={t('reverse')}
                    >
                      <ArrowDownUp size={14} />
                    </Button>
                  )}
                </div>
              </div>
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <Checkbox
                  checked={!!activeLayer.invert}
                  onCheckedChange={(checked) => onUpdateLayer('invert', !!checked)}
                />
                <span className="text-xs font-bold text-muted-foreground">{t('invert')}</span>
              </label>
            </>
          )}

          {/* ---------- Text Layout 预设（仅文字/直线文字，与参考框架一致） ---------- */}
          {(activeLayer.type === 'text' || activeLayer.type === 'straight-text') && onReplaceLayer && (
            <section>
              <p className="text-[10px] font-bold text-muted-foreground uppercase mb-2">{t('textLayout')}</p>
              <div className="grid grid-cols-3 gap-1.5">
                {TEXT_LAYOUT_PRESETS.map((preset) => {
                  const isActive =
                    preset.toType === activeLayer.type &&
                    Object.entries(preset.props).every(([k, v]) => (activeLayer as unknown as Record<string, unknown>)[k] === v);
                  return (
                    <button
                      type="button"
                      key={preset.key}
                      onClick={() => {
                        const text = activeLayer.text || 'TEXT';
                        const fontSize = activeLayer.fontSize ?? 24;
                        const fontFamily = activeLayer.fontFamily || 'Arial';
                        const bold = activeLayer.bold ?? false;
                        const italic = activeLayer.italic ?? false;
                        if (preset.toType === 'text') {
                          onReplaceLayer({
                            type: 'text',
                            name: activeLayer.name,
                            text,
                            fontSize,
                            fontFamily,
                            bold,
                            italic,
                            ...preset.props,
                          } as Partial<Layer>);
                        } else {
                          onReplaceLayer({
                            type: 'straight-text',
                            name: activeLayer.name,
                            text,
                            fontSize,
                            fontFamily,
                            bold,
                            italic,
                            ...preset.props,
                          } as Partial<Layer>);
                        }
                      }}
                      className={cn(
                        'flex flex-col items-center gap-1 p-2 rounded-md border transition-all',
                        isActive
                          ? 'border-primary/40 bg-primary/10'
                          : 'border-border hover:border-border/70 hover:bg-muted/30'
                      )}
                      title={getLayoutLabel(t, preset.labelKey)}
                    >
                      <span className="text-lg leading-none">{preset.icon}</span>
                      <span
                        className={cn(
                          'text-[8px] font-bold',
                          isActive ? 'text-primary' : 'text-muted-foreground'
                        )}
                      >
                        {getLayoutLabel(t, preset.labelKey)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* ---------- text：Radius text, Distribution, Start point（与参考框架一致） ---------- */}
          {activeLayer.type === 'text' && (
            <>
              {renderSliderRow('radiusText', activeLayer.radius, (v) => onUpdateLayer('radius', v), 1, 100, 0.1, { labelUppercase: true })}
              {renderSliderRow('distribution', activeLayer.spacing, (v) => onUpdateLayer('spacing', v), 0, 100, 0.1, { labelUppercase: true })}
              {renderSliderRow('startPoint', activeLayer.startPoint, (v) => onUpdateLayer('startPoint', v), 0, 100, 0.1, { labelUppercase: true })}
            </>
          )}

          {/* ---------- straight-text：Horizontal, Vertical, Rotation ---------- */}
          {activeLayer.type === 'straight-text' && (
            <>
              {renderSliderRow('horizontal', activeLayer.hPos, (v) => onUpdateLayer('hPos', v), 0, 100, 0.1, { labelUppercase: true })}
              {renderSliderRow('vertical', activeLayer.vPos, (v) => onUpdateLayer('vPos', v), 0, 100, 0.1, { labelUppercase: true })}
              {renderSliderRow('rotation', activeLayer.rotation, (v) => onUpdateLayer('rotation', v), 0, 100, 0.1, { labelUppercase: true })}
            </>
          )}

          {/* ---------- circle：半径、描边、断线、边框样式 ---------- */}
          {activeLayer.type === 'circle' && (
            <>
              {renderSliderRow('radius', activeLayer.radius, (v) => onUpdateLayer('radius', v), 1, 100, 1)}
              {renderSliderRow('stroke', activeLayer.strokeWidth, (v) => onUpdateLayer('strokeWidth', v), 0, 100, 0.5)}
              {renderSliderRow('break', activeLayer.lineBreak, (v) => onUpdateLayer('lineBreak', v), 0, 100, 0.5)}
              {renderBorderStyle(activeLayer.borderStyle ?? 'single')}
            </>
          )}

          {/* ---------- rect：宽度、高度、描边、断线、边框样式 ---------- */}
          {activeLayer.type === 'rect' && (
            <>
              {renderSliderRow('width', activeLayer.width, (v) => onUpdateLayer('width', v), 1, 100, 1)}
              {renderSliderRow('height', activeLayer.height, (v) => onUpdateLayer('height', v), 1, 100, 1)}
              {renderSliderRow('stroke', activeLayer.strokeWidth, (v) => onUpdateLayer('strokeWidth', v), 0, 100, 0.5)}
              {renderSliderRow('break', activeLayer.lineBreak, (v) => onUpdateLayer('lineBreak', v), 0, 100, 0.5)}
              {renderBorderStyle(activeLayer.borderStyle ?? 'single')}
            </>
          )}

          {/* ---------- icon：大小、水平、垂直、填充 ---------- */}
          {activeLayer.type === 'icon' && (
            <>
              {renderSliderRow('size', activeLayer.size, (v) => onUpdateLayer('size', v), 1, 100, 1)}
              {renderSliderRow('horizontal', activeLayer.hPos, (v) => onUpdateLayer('hPos', v), 0, 100, 1)}
              {renderSliderRow('vertical', activeLayer.vPos, (v) => onUpdateLayer('vPos', v), 0, 100, 1)}
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-foreground">{t('fill')}</Label>
                <Button
                  type="button"
                  variant={activeLayer.filled ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => onUpdateLayer('filled', !activeLayer.filled)}
                >
                  {activeLayer.filled ? t('filled') : t('outline')}
                </Button>
              </div>
            </>
          )}

          {/* ---------- shape：大小、描边、旋转、边框样式 ---------- */}
          {activeLayer.type === 'shape' && (
            <>
              {renderSliderRow('size', activeLayer.size, (v) => onUpdateLayer('size', v), 1, 100, 1)}
              {renderSliderRow('stroke', activeLayer.strokeWidth, (v) => onUpdateLayer('strokeWidth', v), 0, 100, 0.5)}
              {renderSliderRow('rotation', activeLayer.rotation, (v) => onUpdateLayer('rotation', v), 0, 100, 1)}
              {renderBorderStyle(activeLayer.borderStyle ?? 'single')}
            </>
          )}

          {/* ---------- image：大小、水平、垂直、旋转 ---------- */}
          {activeLayer.type === 'image' && (
            <>
              {renderSliderRow('size', activeLayer.size, (v) => onUpdateLayer('size', v), 1, 100, 1)}
              {renderSliderRow('horizontal', activeLayer.hPos, (v) => onUpdateLayer('hPos', v), 0, 100, 1)}
              {renderSliderRow('vertical', activeLayer.vPos, (v) => onUpdateLayer('vPos', v), 0, 100, 1)}
              {renderSliderRow('rotation', activeLayer.rotation, (v) => onUpdateLayer('rotation', v), 0, 100, 1)}
            </>
          )}
        </div>

      </div>
    </aside>
  );
}
