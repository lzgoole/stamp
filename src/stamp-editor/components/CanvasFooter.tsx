'use client';

import { useTranslations } from 'next-intl';
import { Download, Save, FolderOpen } from 'lucide-react';

export interface CanvasBgOption {
  id: string;
  label: string;
  bg: string;
  bgImage?: string;
  bgSize?: string;
  bgPos?: string;
}

interface CanvasFooterProps {
  /** 打开导出格式选择弹框（参考 fuzzy-link-maker：紫色渐变） */
  onDownload?: () => void;
  /** 一键打包下载 PNG+SVG+PDF 等（蓝色） */
  onDownloadAll?: () => void;
  /** 保存当前设计为模板（绿色） */
  onSaveTemplate?: () => void;
  /** 打开我的模板弹框（橙色样式） */
  onMyTemplates?: () => void;
  /** 已保存模板数量，用于角标展示（可选） */
  myTemplatesCount?: number;
}

const footerBtn =
  'flex items-center gap-2 rounded-xl text-white font-bold text-base shadow-lg transition-all hover:shadow-xl hover:scale-105';

export default function CanvasFooter({
  onDownload,
  onDownloadAll,
  onSaveTemplate,
  onMyTemplates,
  myTemplatesCount = 0,
}: CanvasFooterProps) {
  const t = useTranslations('StampEditor.canvas');

  return (
    <footer className="shrink-0 border-t border-border bg-muted/30 px-4 py-3">
      <div className="flex flex-wrap items-center justify-center gap-4" data-tour="download">
        {onDownload != null && (
          <button
            type="button"
            onClick={onDownload}
            className={`${footerBtn} px-6 py-3`}
            style={{ background: 'linear-gradient(135deg, #6366f1, #a855f7)' }}
          >
            <Download size={18} />
            {t('download')}
          </button>
        )}
        {onDownloadAll != null && (
          <button
            type="button"
            onClick={onDownloadAll}
            className={`${footerBtn} px-6 py-3 bg-blue-600 hover:bg-blue-500`}
          >
            <Download size={18} />
            {t('downloadAll')}
          </button>
        )}
        {onSaveTemplate != null && (
          <button
            type="button"
            onClick={onSaveTemplate}
            className={`${footerBtn} px-6 py-3 bg-emerald-600 hover:bg-emerald-500`}
          >
            <Save size={18} />
            {t('saveTemplate')}
          </button>
        )}
        {onMyTemplates != null && (
          <button
            type="button"
            onClick={onMyTemplates}
            className={`${footerBtn} px-6 py-3 bg-slate-700 hover:bg-slate-600 text-white`}
          >
            <FolderOpen size={18} />
            {t('myTemplates')}
            {myTemplatesCount > 0 && (
              <span className="ml-1 min-w-[1.25rem] rounded-full bg-white/25 px-1.5 py-0.5 text-xs font-bold">
                {myTemplatesCount}
              </span>
            )}
          </button>
        )}
      </div>
    </footer>
  );
}
