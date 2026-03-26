'use client';

import { useState, useMemo, useEffect, useRef, useImperativeHandle, forwardRef } from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Circle, Square, Triangle, ChevronLeft, ChevronRight, LayoutTemplate, Loader2, ChevronDown } from 'lucide-react';
import StampCanvas from './StampCanvas';
import type { Layer } from '../types';
import type { StampTemplate } from '../templates/schema';
import { loadAllTemplates, loadCategories, getTemplatesByShape, getTemplatesByCategory } from '../templates/loader';

interface TemplateSidebarProps {
  onSelect: (template: StampTemplate) => void;
  onOpenGallery?: () => void;
}

export interface TemplateSidebarRef {
  openUploadDialog: () => void;
}

function MiniPreview({ template }: { template: StampTemplate; small?: boolean }) {
  const layers: Layer[] = useMemo(
    () => template.layers.map((l, i) => ({ ...l, id: i + 1 } as Layer)),
    [template]
  );

  return (
    <div className="w-full aspect-square flex items-center justify-center overflow-hidden bg-background rounded-lg p-0.5">
      <div className="h-full w-full flex items-center justify-center min-h-0 min-w-0">
        <StampCanvas layers={layers} inkColor={template.color} preview />
      </div>
    </div>
  );
}

const TemplateSidebar = forwardRef<TemplateSidebarRef, TemplateSidebarProps>(function TemplateSidebar({ onSelect, onOpenGallery }, ref) {
  const t = useTranslations('StampEditor.sidebar');
  const [collapsed, setCollapsed] = useState(false);
  const [activeShape, setActiveShape] = useState<'circle' | 'square' | 'triangle'>('circle');
  const [activeCategory, setActiveCategory] = useState('All');
  const [showCategoryDropdown, setShowCategoryDropdown] = useState(false);
  const [templates, setTemplates] = useState<StampTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useImperativeHandle(ref, () => ({
    openUploadDialog: () => fileInputRef.current?.click(),
  }), []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    loadAllTemplates()
      .then((list) => {
        if (!cancelled) setTemplates(list);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, []);

  const categories = useMemo(() => loadCategories(templates), [templates]);
  const filteredTemplates = useMemo(() => {
    let list = getTemplatesByShape(templates, activeShape);
    list = getTemplatesByCategory(list, activeCategory);
    return list;
  }, [templates, activeShape, activeCategory]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (fileInputRef.current) fileInputRef.current.value = '';
    if (!file.type.startsWith('image/')) {
      toast.error(t('uploadImageOnly'));
      return;
    }
    toast.info(t('uploadImageTemplateComingSoon'));
  };

  if (collapsed) {
    return (
      <aside className="flex h-full w-14 shrink-0 flex-col items-center border-r border-border bg-muted/20 py-3 min-h-0 overflow-hidden">
        <Button
          size="icon"
          variant="ghost"
          className="h-9 w-9"
          onClick={() => setCollapsed(false)}
          title={t('expand')}
        >
          <ChevronRight size={16} />
        </Button>
        {onOpenGallery && (
          <Button
            size="icon"
            variant="default"
            className="mt-2 h-9 w-9 bg-blue-500 text-white hover:bg-blue-400 border-0 shrink-0"
            onClick={onOpenGallery}
            title={t('templates')}
          >
            <LayoutTemplate size={16} />
          </Button>
        )}
        <div className="mt-2 flex flex-col gap-1">
          {(['circle', 'square', 'triangle'] as const).map((s) => (
            <Button
              key={s}
              size="icon"
              variant={activeShape === s ? 'secondary' : 'ghost'}
              className="h-9 w-9"
              onClick={() => setActiveShape(s)}
              title={s === 'circle' ? t('shapeCircle') : s === 'square' ? t('shapeSquare') : t('shapeTriangle')}
            >
              {s === 'circle' && <Circle size={14} strokeWidth={2} />}
              {s === 'square' && <Square size={13} strokeWidth={2} />}
              {s === 'triangle' && <Triangle size={13} strokeWidth={2} />}
            </Button>
          ))}
        </div>
        <div className="flex-1 min-h-0 overflow-y-auto mt-2 w-full px-1 space-y-1.5 [&::-webkit-scrollbar]:w-0 [scrollbar-width:none]">
          {loading ? (
            <Loader2 size={14} className="animate-spin text-muted-foreground mx-auto mt-2" />
          ) : (
            filteredTemplates.slice(0, 8).map((template, idx) => (
              <div
                key={`${template.category}-${template.name}-${idx}`}
                role="button"
                tabIndex={0}
                onClick={() => onSelect(template)}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect(template); } }}
                className="w-full aspect-square bg-background border border-border rounded-lg hover:border-primary overflow-hidden cursor-pointer"
                title={template.name}
              >
                <MiniPreview template={template} small />
              </div>
            ))
          )}
        </div>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleFileChange}
        />
      </aside>
    );
  }

  return (
    <aside className="flex h-full w-56 shrink-0 flex-col border-r border-border bg-muted/20 overflow-hidden min-h-0">
      <div className="shrink-0 px-3 py-3 border-b border-border bg-background">
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-xs font-bold uppercase tracking-wider text-foreground">{t('templates')}</h2>
          <Button size="icon" variant="ghost" className="h-6 w-6" onClick={() => setCollapsed(true)} title={t('collapse')}>
            <ChevronLeft size={14} />
          </Button>
        </div>
        {onOpenGallery && (
          <Button
            size="sm"
            variant="default"
            className="h-9 w-full mt-2 gap-1.5 px-4 bg-blue-500 text-white hover:bg-blue-400 border-0 text-sm font-medium"
            onClick={onOpenGallery}
          >
            <LayoutTemplate size={14} className="shrink-0" />
            <span className="truncate">{t('templates')}</span>
          </Button>
        )}
        <div className="flex gap-1 mt-2">
          {(['circle', 'square', 'triangle'] as const).map((s) => (
            <Button
              key={s}
              size="sm"
              variant={activeShape === s ? 'secondary' : 'ghost'}
              className="flex-1"
              onClick={() => setActiveShape(s)}
            >
              {s === 'circle' && <Circle size={14} strokeWidth={2} />}
              {s === 'square' && <Square size={13} strokeWidth={2} />}
              {s === 'triangle' && <Triangle size={13} strokeWidth={2} />}
            </Button>
          ))}
        </div>
        <div className="relative mt-2">
          <button
            type="button"
            onClick={() => setShowCategoryDropdown(!showCategoryDropdown)}
            className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg border border-border bg-background text-xs font-medium text-foreground"
          >
            <span className="truncate">{activeCategory}</span>
            <ChevronDown size={12} className={`shrink-0 transition-transform ${showCategoryDropdown ? 'rotate-180' : ''}`} />
          </button>
          {showCategoryDropdown && (
            <div className="absolute top-full left-0 right-0 mt-1 bg-background border border-border rounded-lg shadow-lg z-20 max-h-48 overflow-y-auto">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => { setActiveCategory(cat); setShowCategoryDropdown(false); }}
                  className={`w-full text-left px-3 py-2 text-xs hover:bg-muted transition-colors ${cat === activeCategory ? 'bg-primary/10 text-primary font-medium' : 'text-foreground'}`}
                >
                  {cat}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
      <div className="flex-1 min-h-0 overflow-y-scroll p-2">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 size={24} className="animate-spin text-muted-foreground" />
          </div>
        ) : filteredTemplates.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground text-xs">{t('noTemplates')}</div>
        ) : (
          <div className="space-y-2">
            {filteredTemplates.map((template, idx) => (
              <div
                key={`${template.category}-${template.name}-${idx}`}
                role="button"
                tabIndex={0}
                onClick={() => onSelect(template)}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect(template); } }}
                className="flex w-full flex-col bg-background border border-border rounded-xl p-2 hover:border-primary hover:shadow-md transition-all group cursor-pointer"
              >
                <MiniPreview template={template} />
                <p className="mt-auto pt-1.5 text-center text-[10px] font-medium text-muted-foreground truncate group-hover:text-primary transition-colors">
                  {template.name}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
      <div className="shrink-0 px-3 py-2 border-t border-border bg-background">
        <p className="text-[10px] text-muted-foreground text-center">
          {filteredTemplates.length} {t('templatesCount')}
        </p>
      </div>
      <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleFileChange} />
    </aside>
  );
});

export default TemplateSidebar;
