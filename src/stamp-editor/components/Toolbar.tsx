'use client';

import { useState, useRef, useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import {
  Undo2,
  Redo2,
  Circle,
  Square,
  Type,
  AlignCenter,
  Shapes,
  Stamp,
  ImageIcon,
  ImagePlus,
  ChevronDown,
  Download,
} from 'lucide-react';
import type { LayerType, ShapeType, IconType } from '../types';
import { SHAPE_PRESETS, getShapePath } from '../lib/shapes';
import { ICON_PRESETS, getIconPath } from '../lib/icons';
import { CLIPART_CATEGORIES, DEFAULT_CLIPART_CATEGORY, loadClipartPaths, getClipartByCategory, preloadCategory, preloadDefaultCategory, type ClipartItem } from '../lib/clipart';

/** 前 4 个为直接点击添加，与参考一致 */
const SIMPLE_ADD_ITEMS: {
  type: LayerType;
  labelKey: 'circle' | 'rect' | 'text' | 'straightText';
  Icon: React.ComponentType<{ size?: number; className?: string }>;
}[] = [
  { type: 'circle', labelKey: 'circle', Icon: Circle },
  { type: 'rect', labelKey: 'rect', Icon: Square },
  { type: 'text', labelKey: 'text', Icon: Type },
  { type: 'straight-text', labelKey: 'straightText', Icon: AlignCenter },
];


export interface ToolbarProps {
  onUndo?: () => void;
  onRedo?: () => void;
  canUndo?: boolean;
  canRedo?: boolean;
  /** 打开「上传图片生成模板」文件选择 */
  onOpenUploadTemplate?: () => void;
  /** 导出（弹窗或单按钮，与 exportHandlers 二选一） */
  onExport?: () => void;
  /** 导出下拉各格式回调，传入时显示橙色 EXPORT 下拉 */
  exportHandlers?: {
    onPng?: () => void;
    onPng3x?: () => void;
    onSvg?: () => void;
    onPdf?: () => void;
    onEps?: () => void;
    onDocx?: () => void;
  };
  /** (type, displayName, extra?) 与参考框架一致；Image 可传 imageDataUrl 或 clipartId/clipartPaths/clipartFilled */
  onAddLayer?: (type: LayerType, displayName: string, extra?: {
    shapeType?: ShapeType;
    iconType?: IconType;
    imageDataUrl?: string;
    clipartId?: string;
    clipartPaths?: string[];
    clipartFilled?: boolean;
  }) => void;
}

export default function Toolbar({ onUndo, onRedo, canUndo = false, canRedo = false, onOpenUploadTemplate, onExport, exportHandlers, onAddLayer }: ToolbarProps) {
  const t = useTranslations('StampEditor.toolbar');
  const tExport = useTranslations('StampEditor.export');
  const tSidebar = useTranslations('StampEditor.sidebar');
  const [shapeOpen, setShapeOpen] = useState(false);
  const [iconOpen, setIconOpen] = useState(false);
  const [imageOpen, setImageOpen] = useState(false);
  const [imageCategory, setImageCategory] = useState(DEFAULT_CLIPART_CATEGORY);
  const imageInputRef = useRef<HTMLInputElement>(null);

  // 只预加载默认分类（如 Sport），避免同时加载全部分类造成延迟；切换分类时再按需加载
  useEffect(() => {
    preloadDefaultCategory();
  }, []);

  const handleAddShape = (shapeType: ShapeType) => {
    const preset = SHAPE_PRESETS.find((p) => p.type === shapeType);
    onAddLayer?.('shape', preset?.label ?? t('shape'), { shapeType });
    setShapeOpen(false);
  };

  const handleAddIcon = (iconType: IconType) => {
    const preset = ICON_PRESETS.find((p) => p.type === iconType);
    onAddLayer?.('icon', preset?.label ?? t('icon'), { iconType });
    setIconOpen(false);
  };

  const clipartItems = getClipartByCategory(imageCategory);
  const handleImageCategoryChange = (category: string) => {
    setImageCategory(category);
    preloadCategory(category);
  };
  const handleImageOpenChange = (open: boolean) => {
    setImageOpen(open);
    if (open) preloadCategory(imageCategory);
  };

  const handleAddClipart = async (clipart: ClipartItem) => {
    const paths = clipart.paths.length > 0 ? clipart.paths : await loadClipartPaths(clipart.id, clipart.category);
    if (paths.length) {
      onAddLayer?.('image', clipart.label, {
        clipartId: clipart.id,
        clipartPaths: paths,
        clipartFilled: clipart.filled ?? false,
      });
    }
    setImageOpen(false);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      const label = t('image');
      onAddLayer?.('image', label, { imageDataUrl: dataUrl });
      setImageOpen(false);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  return (
    <header className="relative flex h-12 shrink-0 items-center justify-between border-b border-border bg-background px-4">
      <div className="flex items-center gap-2">
        <Button
          type="button"
          size="sm"
          variant="default"
          className="h-9 gap-1.5 px-4 bg-blue-500 text-white hover:bg-blue-400 border-0"
          onClick={onOpenUploadTemplate}
          title={tSidebar('uploadImageTemplate')}
        >
          <ImagePlus size={14} className="shrink-0" />
          <span className="hidden sm:inline">{tSidebar('uploadImageShort')}</span>
        </Button>
      </div>
      <div className="absolute left-1/2 flex -translate-x-1/2 items-center gap-2">
        <Button type="button" size="icon" variant="outline" className="h-8 w-8" title={t('undo')} disabled={!canUndo} onClick={onUndo}>
          <Undo2 size={14} />
        </Button>
        <Button type="button" size="icon" variant="outline" className="h-8 w-8" title={t('redo')} disabled={!canRedo} onClick={onRedo}>
          <Redo2 size={14} />
        </Button>

        {SIMPLE_ADD_ITEMS.map(({ type, labelKey, Icon }) => {
          const label = t(labelKey);
          return (
            <Button
              key={type}
              type="button"
              size="sm"
              variant="outline"
              className="gap-1.5"
              title={label}
              onClick={() => onAddLayer?.(type, label)}
            >
              <Icon size={14} className="shrink-0" />
              {label}
            </Button>
          );
        })}

        {/* Shape 下拉：与参考一致，用 lib 的 SHAPE_PRESETS + 真实形状 SVG 预览 */}
        <Popover open={shapeOpen} onOpenChange={setShapeOpen}>
          <PopoverTrigger asChild>
            <Button type="button" size="sm" variant="outline" className="gap-1.5">
              <Shapes size={14} className="shrink-0" />
              {t('shape')}
              <ChevronDown size={12} className="opacity-70" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-2" align="center">
            <div className="grid grid-cols-5 gap-1">
              {SHAPE_PRESETS.map((shape) => (
                <button
                  key={shape.type}
                  type="button"
                  className="w-12 h-12 flex items-center justify-center rounded border border-border transition-colors hover:border-primary hover:bg-muted"
                  title={shape.label}
                  onClick={() => handleAddShape(shape.type)}
                >
                  <svg width="32" height="32" viewBox="0 0 40 40" className="shrink-0 text-muted-foreground">
                    <path
                      d={getShapePath(shape.type, 20, 20, 14)}
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinejoin="round"
                      strokeLinecap="round"
                    />
                  </svg>
                </button>
              ))}
            </div>
          </PopoverContent>
        </Popover>

        {/* Icon 下拉：与参考一致，ICON_PRESETS 顺序 + getIconPath SVG（viewBox/尺寸/描边一致） */}
        <Popover open={iconOpen} onOpenChange={setIconOpen}>
          <PopoverTrigger asChild>
            <Button type="button" size="sm" variant="outline" className="gap-1.5">
              <Stamp size={14} className="shrink-0" />
              {t('icon')}
              <ChevronDown size={12} className="opacity-70" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-[240px] p-2" align="center">
            <div className="grid grid-cols-3 gap-1">
              {ICON_PRESETS.map((icon) => (
                <button
                  key={icon.type}
                  type="button"
                  className="flex flex-col items-center gap-1 rounded border border-border p-2 transition-colors hover:border-primary hover:bg-muted"
                  title={`${icon.label} ${icon.emoji}`}
                  onClick={() => handleAddIcon(icon.type)}
                >
                  <svg width="32" height="32" viewBox="0 0 40 40" className="shrink-0 block">
                    <path
                      d={getIconPath(icon.type, 20, 20, 12)}
                      fill="none"
                      stroke="#334155"
                      strokeWidth="1.2"
                      strokeLinejoin="round"
                      strokeLinecap="round"
                    />
                  </svg>
                  <span className="text-[9px] font-bold text-muted-foreground">{icon.label}</span>
                </button>
              ))}
            </div>
          </PopoverContent>
        </Popover>

        {/* Image 下拉：与参考一致，分类 + clipart 预览网格 + 上传 */}
        <Popover open={imageOpen} onOpenChange={handleImageOpenChange}>
          <PopoverTrigger asChild>
            <Button type="button" size="sm" variant="outline" className="gap-1.5">
              <ImageIcon size={14} className="shrink-0" />
              {t('image')}
              <ChevronDown size={12} className="opacity-70" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-[320px] p-3" align="center">
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-muted-foreground whitespace-nowrap">{t('imageType')}</span>
                <select
                  className="flex-1 h-8 rounded-md border border-input bg-transparent px-2 text-sm outline-none"
                  value={imageCategory}
                  onChange={(e) => handleImageCategoryChange(e.target.value)}
                >
                  {CLIPART_CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-3 gap-1.5 max-h-[280px] overflow-y-auto rounded-md border border-dashed border-border bg-muted/30 p-2">
                {clipartItems.map((clipart) => (
                  <button
                    key={clipart.id}
                    type="button"
                    className="aspect-square flex flex-col items-center justify-center rounded-lg border border-border p-2 transition-colors hover:border-primary hover:bg-muted"
                    title={clipart.label}
                    onClick={() => handleAddClipart(clipart)}
                  >
                    {clipart.paths.length > 0 ? (
                      <svg width="48" height="48" viewBox="0 0 100 100" className="shrink-0 text-muted-foreground">
                        {clipart.paths.map((d, i) => (
                          <path
                            key={i}
                            d={d}
                            fill={clipart.filled ? 'currentColor' : 'none'}
                            stroke="currentColor"
                            strokeWidth={clipart.filled ? 0 : 1.5}
                            strokeLinejoin="round"
                            strokeLinecap="round"
                          />
                        ))}
                      </svg>
                    ) : (
                      <ImageIcon size={24} className="text-muted-foreground shrink-0" />
                    )}
                    <span className="text-[9px] font-bold text-muted-foreground truncate w-full text-center mt-0.5">{clipart.label}</span>
                  </button>
                ))}
              </div>
              <input ref={imageInputRef} type="file" accept=".svg,.png,image/svg+xml,image/png" className="hidden" onChange={handleImageUpload} />
              <Button type="button" size="sm" variant="outline" className="w-full" onClick={() => imageInputRef.current?.click()}>
                {t('uploadSvgPng')}
              </Button>
            </div>
          </PopoverContent>
        </Popover>
      </div>
      {exportHandlers ? (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              size="sm"
              variant="default"
              className="h-9 gap-1.5 px-4 shrink-0 bg-blue-500 text-white hover:bg-blue-400 border-0"
              title={t('export')}
            >
              <Download size={12} />
              {t('export')}
              <ChevronDown size={12} className="ml-0.5 opacity-80" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-[7.5rem] min-w-0">
            {exportHandlers.onPng && (
              <DropdownMenuItem onClick={exportHandlers.onPng}>
                {tExport('menuPng')}
              </DropdownMenuItem>
            )}
            {exportHandlers.onPng3x && (
              <DropdownMenuItem onClick={exportHandlers.onPng3x}>
                {tExport('menuPng3x')}
              </DropdownMenuItem>
            )}
            {exportHandlers.onSvg && (
              <DropdownMenuItem onClick={exportHandlers.onSvg}>
                {tExport('menuSvg')}
              </DropdownMenuItem>
            )}
            {exportHandlers.onPdf && (
              <DropdownMenuItem onClick={exportHandlers.onPdf}>
                {tExport('menuPdf')}
              </DropdownMenuItem>
            )}
            {exportHandlers.onEps && (
              <DropdownMenuItem onClick={exportHandlers.onEps}>
                {tExport('menuEps')}
              </DropdownMenuItem>
            )}
            {exportHandlers.onDocx && (
              <DropdownMenuItem onClick={exportHandlers.onDocx}>
                {tExport('menuDocx')}
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      ) : (
        <Button type="button" size="sm" variant="default" className="h-9 gap-1.5 px-4 shrink-0 bg-blue-500 text-white hover:bg-blue-400 border-0" onClick={onExport} title={t('export')}>
          <Download size={12} />
          {t('export')}
        </Button>
      )}
    </header>
  );
}
