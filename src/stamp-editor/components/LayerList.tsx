'use client';

import { useTranslations } from 'next-intl';
import { Type, Circle, Square, Shapes, Stamp, ImageIcon, Lock, Unlock, Eye, EyeOff, Trash2 } from 'lucide-react';
import type { Layer } from '../types';

export interface LayerListProps {
  layers: Layer[];
  selectedId: number | null;
  onSelect: (id: number) => void;
  onToggleLock?: (id: number) => void;
  onDelete?: (id: number) => void;
  onToggleVisibility?: (id: number) => void;
  /** 操作栏悬停某一项时回调，用于画布对应图层高亮、其余置灰 */
  onLayerHover?: (id: number | null) => void;
}

function getLayerIcon(layer: Layer) {
  switch (layer.type) {
    case 'text':
    case 'straight-text':
      return <Type size={14} />;
    case 'rect':
      return <Square size={14} />;
    case 'shape':
      return <Shapes size={14} />;
    case 'icon':
      return <Stamp size={14} />;
    case 'image':
      return <ImageIcon size={14} />;
    default:
      return <Circle size={14} />;
  }
}

export default function LayerList({
  layers,
  selectedId,
  onSelect,
  onToggleLock,
  onDelete,
  onToggleVisibility,
  onLayerHover,
}: LayerListProps) {
  const t = useTranslations('StampEditor.layers');

  return (
    <aside className="flex w-60 shrink-0 flex-col border-r border-border bg-background py-4 min-h-0 overflow-hidden">
      <p className="px-4 mb-4 shrink-0 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
        {t('title')}
      </p>
      <div className="flex-1 min-h-0 overflow-y-auto px-3">
        {layers.length === 0 ? (
          <div className="rounded-md border border-dashed border-border bg-muted/20 py-6 text-center text-xs text-muted-foreground">
            —
          </div>
        ) : (
          <div className="space-y-1">
            {layers.map((layer) => {
              const locked = !!layer.locked;
              const hidden = layer.visible === false;
              return (
                <div
                  key={layer.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => onSelect(layer.id)}
                  onKeyDown={(e) => e.key === 'Enter' && onSelect(layer.id)}
                  onMouseEnter={() => onLayerHover?.(layer.id)}
                  onMouseLeave={() => onLayerHover?.(null)}
                  className={`flex w-full items-center justify-between gap-1 rounded-md px-3 py-2 text-left text-xs transition-colors cursor-pointer group ${
                    selectedId === layer.id
                      ? 'bg-primary/10 border border-primary/30 text-foreground'
                      : 'border border-transparent hover:bg-muted/50 text-muted-foreground hover:text-foreground'
                  } ${locked ? 'opacity-80' : ''}`}
                >
                  <div className="flex min-w-0 flex-1 items-center gap-2">
                    <span
                      className={`flex shrink-0 rounded p-1 ${
                        selectedId === layer.id ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'
                      }`}
                    >
                      {getLayerIcon(layer)}
                    </span>
                    <span className="truncate font-medium" title={layer.name}>
                      {layer.name}
                    </span>
                    {locked && <Lock size={10} className="shrink-0 text-amber-500" />}
                  </div>
                  <div className="flex shrink-0 items-center gap-0.5">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleLock?.(layer.id);
                      }}
                      className={`p-1 rounded transition-colors ${
                        locked
                          ? 'text-amber-500 hover:text-amber-600'
                          : 'opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-foreground'
                      }`}
                      title={locked ? t('unlock') : t('lock')}
                    >
                      {locked ? <Lock size={12} /> : <Unlock size={12} />}
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleVisibility?.(layer.id);
                      }}
                      className={`p-1 rounded transition-colors ${
                        hidden ? 'text-muted-foreground' : 'opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-foreground'
                      }`}
                      title={hidden ? t('show') : t('hide')}
                    >
                      {hidden ? <EyeOff size={12} /> : <Eye size={12} />}
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (!locked) onDelete?.(layer.id);
                      }}
                      className={`p-1 rounded transition-colors ${
                        locked ? 'opacity-0 pointer-events-none' : 'opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive'
                      }`}
                      title={t('delete')}
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </aside>
  );
}
