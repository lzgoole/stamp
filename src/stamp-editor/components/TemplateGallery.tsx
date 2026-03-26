'use client';

import { useState, useMemo, useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { Circle, Square, Triangle } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import StampCanvas from './StampCanvas';
import type { Layer } from '../types';
import type { StampTemplate } from '../templates/schema';
import { loadAllTemplates, loadCategories, getTemplatesByShape, getTemplatesByCategory } from '../templates/loader';

interface TemplateGalleryProps {
  open: boolean;
  onClose: () => void;
  onSelect: (template: StampTemplate) => void;
}

function TemplatePreview({ template, className }: { template: StampTemplate; className?: string }) {
  const layers: Layer[] = useMemo(
    () => template.layers.map((l, i) => ({ ...l, id: i + 1 } as Layer)),
    [template]
  );
  return <StampCanvas layers={layers} inkColor={template.color} preview previewClassName={className} />;
}

export default function TemplateGallery({ open, onClose, onSelect }: TemplateGalleryProps) {
  const t = useTranslations('StampEditor.sidebar');
  const tGallery = useTranslations('StampEditor.gallery');
  const [templates, setTemplates] = useState<StampTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeShape, setActiveShape] = useState<'circle' | 'square' | 'triangle'>('circle');
  const [activeCategory, setActiveCategory] = useState('All');

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    loadAllTemplates()
      .then(setTemplates)
      .finally(() => setLoading(false));
  }, [open]);

  const categories = useMemo(() => loadCategories(templates), [templates]);
  const filteredTemplates = useMemo(() => {
    let list = getTemplatesByShape(templates, activeShape);
    list = getTemplatesByCategory(list, activeCategory);
    return list;
  }, [templates, activeShape, activeCategory]);

  const handleSelect = (template: StampTemplate) => {
    onSelect(template);
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="!max-w-[1800px] w-full h-[calc(100vh-6rem)] max-h-[calc(100vh-6rem)] flex flex-col p-0 gap-0">
        <DialogHeader className="px-6 py-4 border-b border-border">
          <DialogTitle>{tGallery('title')}</DialogTitle>
          <div className="flex flex-wrap items-center gap-4 mt-2">
            <span className="text-sm text-muted-foreground">{tGallery('chooseShape')}</span>
            <div className="flex gap-2">
              {(['circle', 'square', 'triangle'] as const).map((s) => (
                <Button
                  key={s}
                  size="sm"
                  variant={activeShape === s ? 'default' : 'outline'}
                  onClick={() => setActiveShape(s)}
                >
                  {s === 'circle' && <Circle size={18} strokeWidth={2} />}
                  {s === 'square' && <Square size={16} strokeWidth={2} />}
                  {s === 'triangle' && <Triangle size={16} strokeWidth={2} />}
                </Button>
              ))}
            </div>
            <div className="flex gap-2 items-center">
              <span className="text-sm text-muted-foreground">{t('category')}</span>
              <select
                value={activeCategory}
                onChange={(e) => setActiveCategory(e.target.value)}
                className="rounded-md border border-input bg-background px-3 py-1.5 text-sm"
              >
                {categories.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>
        </DialogHeader>
        <div className="flex-1 overflow-y-auto p-6">
          {loading ? (
            <div className="flex items-center justify-center py-16 text-muted-foreground">Loading...</div>
          ) : filteredTemplates.length === 0 ? (
            <div className="text-center py-16 text-muted-foreground">{t('noTemplates')}</div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
              {filteredTemplates.map((template, i) => (
                <button
                  key={`${template.name}-${i}`}
                  type="button"
                  onClick={() => handleSelect(template)}
                  className="flex flex-col items-center rounded-xl border border-border bg-background p-2 hover:border-primary hover:shadow-md transition-all text-left"
                >
                  <TemplatePreview template={template} className="max-w-[78%] self-center min-h-0 shrink-0 rounded-lg border border-border bg-background overflow-hidden" />
                  <div className="mt-2 w-full text-center text-xs font-medium text-muted-foreground truncate">{template.name}</div>
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="px-6 py-3 border-t border-border flex justify-end">
          <Button variant="outline" onClick={onClose}>{tGallery('back')}</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
