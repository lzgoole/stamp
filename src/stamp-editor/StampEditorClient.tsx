'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { jsPDF } from 'jspdf';
import JSZip from 'jszip';
import { saveAs } from 'file-saver';
import { X } from 'lucide-react';
import Toolbar from './components/Toolbar';
import TemplateSidebar from './components/TemplateSidebar';
import type { TemplateSidebarRef } from './components/TemplateSidebar';
import TemplateGallery from './components/TemplateGallery';
import LayerList from './components/LayerList';
import StampCanvas from './components/StampCanvas';
import ControlPanel from './components/ControlPanel';
import CanvasFooter, { type CanvasBgOption } from './components/CanvasFooter';
import { useHistory } from './hooks/use-history';
import type { Layer, LayerType } from './types';
import type { ShapeType, IconType } from './types';
import { applyTemplate, type StampTemplate } from './templates/schema';
import {
  saveUserTemplate,
  applyUserTemplate,
  getUserTemplates,
  deleteUserTemplate,
  DEFAULT_SHOWCASE_TEMPLATE,
  type UserTemplate,
} from './lib/user-templates';

/** 下载文件名前缀（产品名） */
const DOWNLOAD_NAME_PREFIX = 'EditStamp';

/** 预生成蒙版图：public/old/Effect-1.png～Effect-6.png，蒙版白=显示、黑=隐藏、灰=半透明 */
const AGING_MASK_PATHS = [1, 2, 3, 4, 5, 6].map((n) => `/old/Effect-${n}.png`);

/** 画布背景选项：透明放第一位（默认），透明纹路参考 phototourl Photo To Rounded Corners */
const CANVAS_BG_OPTIONS: CanvasBgOption[] = [
  { id: 'transparent', label: '透明', bg: 'transparent', bgImage: 'linear-gradient(45deg, #e5e7eb 25%, transparent 25%), linear-gradient(-45deg, #e5e7eb 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #e5e7eb 75%), linear-gradient(-45deg, transparent 75%, #e5e7eb 75%)', bgSize: '16px 16px', bgPos: '0 0, 0 8px, 8px -8px, -8px 0' },
  { id: 'white', label: '白色', bg: '#ffffff' },
  { id: 'beige', label: '米色', bg: '#f5f0e0' },
  { id: 'lightgray', label: '浅灰', bg: '#e8e8e8' },
  { id: 'dark', label: '深色', bg: '#2d2d2d' },
  { id: 'navy', label: '深蓝', bg: '#1a2744' },
  { id: 'kraft', label: '牛皮纸', bg: '#c8a07a', bgImage: 'radial-gradient(ellipse at 20% 30%, rgba(160,110,40,0.25) 0%, transparent 55%), radial-gradient(ellipse at 80% 70%, rgba(140,90,30,0.2) 0%, transparent 45%)', bgSize: 'cover, cover' },
];

const RECT_PLATE_SIZES = [
  { label: '12 x 12 mm', w: 12, h: 12 }, { label: '17 x 17 mm', w: 17, h: 17 }, { label: '20 x 20 mm', w: 20, h: 20 },
  { label: '24 x 24 mm', w: 24, h: 24 }, { label: '30 x 30 mm', w: 30, h: 30 }, { label: '38 x 14 mm', w: 38, h: 14 },
  { label: '43 x 43 mm', w: 43, h: 43 }, { label: '50 x 40 mm', w: 50, h: 40 },
];
const CIRCLE_DIAMETERS = [12, 17, 24, 30, 38, 40, 44, 50, 55, 60];
const TRIANGLE_SIDES = [12, 17, 24, 30, 38, 40, 44, 50, 55, 60];

type StampShape = 'circle' | 'rectangle' | 'triangle';
function detectStampShape(layers: Layer[]): StampShape {
  if (layers.some((l) => l.type === 'rect')) return 'rectangle';
  return 'circle';
}

/** 默认展示模板用固定 baseId，保证服务端与客户端初始 state 一致，避免 hydration 报错 */
const INITIAL_STATE = (() => {
  const { layers, color } = applyUserTemplate(DEFAULT_SHOWCASE_TEMPLATE, 0);
  return { layers, inkColor: color, selectedId: layers[0]?.id ?? null };
})();

export default function StampEditorClient() {
  const tExport = useTranslations('StampEditor.export');
  const tCanvas = useTranslations('StampEditor.canvas');
  const tCommon = useTranslations('Common');
  const { state, push, undo, redo, canUndo, canRedo } = useHistory(INITIAL_STATE);

  const { layers, inkColor, selectedId } = state;
  const [dragPreview, setDragPreview] = useState<{ id: number; hPos: number; vPos: number } | null>(null);
  const [showTemplateGallery, setShowTemplateGallery] = useState(false);
  const [activeBgId, setActiveBgId] = useState('transparent');
  const [opacity, setOpacity] = useState(100);
  const [plateSize, setPlateSize] = useState({ w: 38, h: 38 });
  const [showPlateModal, setShowPlateModal] = useState(false);
  const [agingLevel, setAgingLevel] = useState(0);
  const [showAgingPicker, setShowAgingPicker] = useState(false);
  const [showExportDialog, setShowExportDialog] = useState(false);
  const [showSaveTemplateDialog, setShowSaveTemplateDialog] = useState(false);
  const [saveTemplateName, setSaveTemplateName] = useState('');
  const [saveTemplateError, setSaveTemplateError] = useState<string | null>(null);
  const [showMyTemplatesDialog, setShowMyTemplatesDialog] = useState(false);
  const [myTemplatesList, setMyTemplatesList] = useState<UserTemplate[]>([]);
  const [userTemplatesCount, setUserTemplatesCount] = useState(0);
  const [hoveredLayerId, setHoveredLayerId] = useState<number | null>(null);
  const templateSidebarRef = useRef<TemplateSidebarRef>(null);
  const stampWrapperRef = useRef<HTMLDivElement>(null);

  const activeBg = useMemo(() => CANVAS_BG_OPTIONS.find((o) => o.id === activeBgId) ?? CANVAS_BG_OPTIONS[0], [activeBgId]);
  const stampShape = useMemo(() => detectStampShape(layers), [layers]);

  useEffect(() => {
    setUserTemplatesCount(getUserTemplates().length);
  }, []);

  const renderLayers = dragPreview
    ? layers.map((l) =>
        l.id === dragPreview.id ? { ...l, hPos: dragPreview.hPos, vPos: dragPreview.vPos } as Layer : l
      )
    : layers;

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'z') {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      }
      if ((e.ctrlKey || e.metaKey) && e.key === 'y') {
        e.preventDefault();
        redo();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [undo, redo]);

  const setSelectedId = useCallback((id: number | null) => push({ selectedId: id }), [push]);
  const handleLayerClick = useCallback(
    (id: number) => push({ selectedId: id === 0 ? null : id }),
    [push]
  );
  const handleDeselect = useCallback(() => push({ selectedId: null }), [push]);
  const handleLayerDrag = useCallback((layerId: number, hPos: number, vPos: number) => {
    setDragPreview({ id: layerId, hPos, vPos });
  }, []);
  const handleLayerDragEnd = useCallback(
    (layerId: number, hPos: number, vPos: number) => {
      setDragPreview(null);
      push({
        layers: layers.map((l) => (l.id === layerId ? { ...l, hPos, vPos } as Layer : l)),
        selectedId: layerId,
      });
    },
    [layers, push]
  );
  const setInkColor = useCallback((color: string) => push({ inkColor: color }), [push]);

  const updateLayer = useCallback(
    (key: string, value: unknown) => {
      if (selectedId == null) return;
      push({
        layers: layers.map((l) => (l.id === selectedId ? { ...l, [key]: value } : l)),
      });
    },
    [selectedId, layers, push]
  );

  /** 添加图层：displayName 与导航栏一致；extra 用于 Shape/Icon/Image 子类型（与参考框架资源一致） */
  const addLayer = useCallback(
    (type: LayerType, displayName: string, extra?: {
      shapeType?: ShapeType;
      iconType?: IconType;
      imageDataUrl?: string;
      clipartId?: string;
      clipartPaths?: string[];
      clipartFilled?: boolean;
    }) => {
      const id = Date.now();
      const name = displayName || type;
      if (type === 'text') {
        const newLayer: Layer = {
          id,
          type: 'text',
          name: 'New text',
          text: 'TEXT',
          radius: 80,
          spacing: 100,
          startPoint: 0,
          fontSize: 24,
          fontFamily: 'Arial',
          bold: false,
          italic: false,
          reverse: false,
        };
        push({ layers: [...layers, newLayer], selectedId: id });
      } else if (type === 'straight-text') {
        const newLayer: Layer = {
          id,
          type: 'straight-text',
          name: 'New straight-text',
          text: 'STAMP',
          hPos: 50,
          vPos: 50,
          rotation: 0,
          fontSize: 24,
          fontFamily: 'Arial',
          bold: false,
          italic: false,
        };
        push({ layers: [...layers, newLayer], selectedId: id });
      } else if (type === 'rect') {
        const newLayer: Layer = {
          id,
          type: 'rect',
          name,
          width: 80,
          height: 60,
          strokeWidth: 2,
          lineBreak: 0,
        };
        push({ layers: [...layers, newLayer], selectedId: id });
      } else if (type === 'icon') {
        const newLayer: Layer = {
          id,
          type: 'icon',
          name,
          iconType: extra?.iconType ?? 'star',
          size: 40,
          hPos: 50,
          vPos: 50,
          filled: true,
        };
        push({ layers: [...layers, newLayer], selectedId: id });
      } else if (type === 'shape') {
        const newLayer: Layer = {
          id,
          type: 'shape',
          name,
          shapeType: extra?.shapeType ?? 'rectangle',
          size: 60,
          strokeWidth: 2,
          rotation: 0,
        };
        push({ layers: [...layers, newLayer], selectedId: id });
      } else if (type === 'image') {
        const newLayer: Layer = {
          id,
          type: 'image',
          name,
          size: 50,
          hPos: 50,
          vPos: 50,
          rotation: 0,
          ...(extra?.imageDataUrl && { dataUrl: extra.imageDataUrl }),
          ...(extra?.clipartId && { clipartId: extra.clipartId }),
          ...(extra?.clipartPaths?.length && { clipartPaths: extra.clipartPaths }),
          ...(extra?.clipartFilled !== undefined && { clipartFilled: extra.clipartFilled }),
        };
        push({ layers: [...layers, newLayer], selectedId: id });
      } else {
        const newLayer: Layer = {
          id,
          type: 'circle',
          name,
          radius: 100,
          strokeWidth: 0,
          lineBreak: 0,
        };
        push({ layers: [...layers, newLayer], selectedId: id });
      }
    },
    [layers, push]
  );

  const activeLayer = layers.find((l) => l.id === selectedId) ?? null;

  /** 应用模板：替换当前画布图层与墨水色 */
  const handleApplyTemplate = useCallback(
    (template: StampTemplate) => {
      const { layers: nextLayers, color } = applyTemplate(template);
      push({ layers: nextLayers, inkColor: color, selectedId: nextLayers[0]?.id ?? null });
    },
    [push]
  );

  const handleOpenUploadTemplate = useCallback(() => {
    templateSidebarRef.current?.openUploadDialog();
  }, []);

  /** 加载图片为 Promise，用于做旧图叠加 */
  const loadImage = (src: string): Promise<HTMLImageElement> =>
    new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error(`Failed to load image: ${src}`));
      img.src = src;
    });

  /** 蒙版做旧：做旧图作为 Alpha 蒙版，印章只保留在蒙版亮区（与 SVG feComposite in 一致） */
  const drawStampToCanvas = useCallback(
    async (
      pixelRatio: number,
      options: { backgroundColor?: string } = {}
    ): Promise<{ dataUrl: string; canvas: HTMLCanvasElement }> => {
      const el = stampWrapperRef.current;
      const svgEl = el?.querySelector('svg');
      if (!svgEl) throw new Error('No stamp element');
      const clone = svgEl.cloneNode(true) as SVGSVGElement;
      clone.setAttribute('width', '600');
      clone.setAttribute('height', '600');
      if (opacity < 100) clone.setAttribute('opacity', String(opacity / 100));
      const svgData = new XMLSerializer().serializeToString(clone);
      const blob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
      const blobUrl = URL.createObjectURL(blob);
      const size = 600 * pixelRatio;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        URL.revokeObjectURL(blobUrl);
        throw new Error('Canvas 2d context not available');
      }
      const bg = options.backgroundColor ?? 'transparent';
      if (bg && bg !== 'transparent') {
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, size, size);
      } else {
        ctx.clearRect(0, 0, size, size);
      }
      await new Promise<void>((resolve, reject) => {
        const img = new Image();
        img.onload = () => {
          ctx.drawImage(img, 0, 0, size, size);
          URL.revokeObjectURL(blobUrl);
          resolve();
        };
        img.onerror = () => {
          URL.revokeObjectURL(blobUrl);
          reject(new Error('Failed to load SVG for export'));
        };
        img.src = blobUrl;
      });
      if (agingLevel >= 1 && agingLevel <= 6) {
        try {
          const effectImg = await loadImage(AGING_MASK_PATHS[agingLevel - 1]);
          const maskCanvas = document.createElement('canvas');
          maskCanvas.width = size;
          maskCanvas.height = size;
          const mCtx = maskCanvas.getContext('2d');
          if (!mCtx) throw new Error('Mask canvas 2d not available');
          const strong = agingLevel <= 3;
          const scale = strong ? 2 : 1.2;
          const offset = ((scale - 1) / 2) * size;
          mCtx.drawImage(effectImg, -offset, -offset, scale * size, scale * size);
          const id = mCtx.getImageData(0, 0, size, size);
          const d = id.data;
          const slope = strong ? 3.2 : 1.5;
          const intercept = strong ? -1.1 : -0.25;
          for (let i = 0; i < d.length; i += 4) {
            const L = (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]) / 255;
            let a = (1 - L) * slope + intercept;
            a = Math.max(0, Math.min(1, a));
            d[i] = 255;
            d[i + 1] = 255;
            d[i + 2] = 255;
            d[i + 3] = Math.round(a * 255);
          }
          mCtx.putImageData(id, 0, 0);
          ctx.globalCompositeOperation = 'destination-in';
          ctx.drawImage(maskCanvas, 0, 0, size, size);
          ctx.globalCompositeOperation = 'source-over';
        } catch {
          // 预生成蒙版图加载失败时仍导出无做旧结果
        }
      }
      return { dataUrl: canvas.toDataURL('image/png'), canvas };
    },
    [agingLevel, opacity]
  );

  const getPngDataUrl = useCallback(
    async (pixelRatio: number, options: { backgroundColor?: string } = {}): Promise<string> => {
      const { dataUrl } = await drawStampToCanvas(pixelRatio, options);
      return dataUrl;
    },
    [drawStampToCanvas]
  );

  const handleSaveTemplate = useCallback(() => {
    if (!saveTemplateName.trim()) {
      setSaveTemplateError(tCanvas('saveTemplateNameRequired'));
      return;
    }
    try {
      saveUserTemplate(saveTemplateName.trim(), layers, inkColor);
      setUserTemplatesCount(getUserTemplates().length);
      setShowSaveTemplateDialog(false);
      setSaveTemplateName('');
      setSaveTemplateError(null);
    } catch (err) {
      setSaveTemplateError(err instanceof Error ? err.message : 'Save failed');
    }
  }, [saveTemplateName, layers, inkColor, tCanvas]);

  /** 导出前先取消选中，等一帧后辅助线不再渲染，再执行导出，最后恢复选中（与 fuzzy-link-maker 一致） */
  const runWithoutSelection = useCallback(
    async (fn: () => unknown): Promise<unknown> => {
      const saved = selectedId;
      push({ selectedId: null });
      await new Promise((r) => setTimeout(r, 80));
      try {
        return await Promise.resolve(fn());
      } finally {
        push({ selectedId: saved });
      }
    },
    [selectedId, push]
  );

  /** SVG 导出：做旧时内嵌预生成蒙版图滤镜（feImage + luminanceToAlpha + feComposite in） */
  const getSvgBlob = useCallback(async (): Promise<Blob> => {
    const el = stampWrapperRef.current;
    const svgEl = el?.querySelector('svg');
    if (!svgEl) throw new Error('No SVG');
    const clone = svgEl.cloneNode(true) as SVGSVGElement;
    if (opacity < 100) clone.setAttribute('opacity', String(opacity / 100));
    const SVG_NS = 'http://www.w3.org/2000/svg';
    const XLINK_NS = 'http://www.w3.org/1999/xlink';
    if (agingLevel >= 1 && agingLevel <= 6) {
      try {
        const res = await fetch(AGING_MASK_PATHS[agingLevel - 1]);
        const blob = await res.blob();
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result as string);
          reader.onerror = () => reject(reader.error);
          reader.readAsDataURL(blob);
        });
        const defs = document.createElementNS(SVG_NS, 'defs');
        const filter = document.createElementNS(SVG_NS, 'filter');
        filter.setAttribute('id', 'aging-mask-export');
        filter.setAttribute('x', '0');
        filter.setAttribute('y', '0');
        filter.setAttribute('width', '100%');
        filter.setAttribute('height', '100%');
        const feImage = document.createElementNS(SVG_NS, 'feImage');
        feImage.setAttributeNS(XLINK_NS, 'href', dataUrl);
        feImage.setAttribute('result', 'agingTex');
        const strong = agingLevel <= 3;
        const scale = strong ? 2 : 1.2;
        const off = ((scale - 1) / 2).toFixed(2);
        feImage.setAttribute('x', strong ? `-${off}` : '0');
        feImage.setAttribute('y', strong ? `-${off}` : '0');
        feImage.setAttribute('width', String(scale));
        feImage.setAttribute('height', String(scale));
        feImage.setAttribute('preserveAspectRatio', 'xMidYMid slice');
        const feColorMatrix = document.createElementNS(SVG_NS, 'feColorMatrix');
        feColorMatrix.setAttribute('in', 'agingTex');
        feColorMatrix.setAttribute('result', 'agingMaskRaw');
        feColorMatrix.setAttribute('type', 'luminanceToAlpha');
        const feCompInv = document.createElementNS(SVG_NS, 'feComponentTransfer');
        feCompInv.setAttribute('in', 'agingMaskRaw');
        feCompInv.setAttribute('result', 'agingMaskInv');
        const feFuncAInv = document.createElementNS(SVG_NS, 'feFuncA');
        feFuncAInv.setAttribute('type', 'linear');
        feFuncAInv.setAttribute('slope', '-1');
        feFuncAInv.setAttribute('intercept', '1');
        feCompInv.appendChild(feFuncAInv);
        const feCompContrast = document.createElementNS(SVG_NS, 'feComponentTransfer');
        feCompContrast.setAttribute('in', 'agingMaskInv');
        feCompContrast.setAttribute('result', 'agingMask');
        const feFuncACon = document.createElementNS(SVG_NS, 'feFuncA');
        feFuncACon.setAttribute('type', 'linear');
        const slope = agingLevel <= 3 ? 3.2 : 1.5;
        const intercept = agingLevel <= 3 ? -1.1 : -0.25;
        feFuncACon.setAttribute('slope', String(slope));
        feFuncACon.setAttribute('intercept', String(intercept));
        feCompContrast.appendChild(feFuncACon);
        const feComposite = document.createElementNS(SVG_NS, 'feComposite');
        feComposite.setAttribute('in', 'SourceGraphic');
        feComposite.setAttribute('in2', 'agingMask');
        feComposite.setAttribute('operator', 'in');
        filter.appendChild(feImage);
        filter.appendChild(feColorMatrix);
        filter.appendChild(feCompInv);
        filter.appendChild(feCompContrast);
        filter.appendChild(feComposite);
        defs.appendChild(filter);
        clone.insertBefore(defs, clone.firstChild);
        const wrapper = document.createElementNS(SVG_NS, 'g');
        wrapper.setAttribute('filter', 'url(#aging-mask-export)');
        const children = Array.from(clone.childNodes).filter((n) => n !== defs);
        children.forEach((n) => wrapper.appendChild(n));
        clone.appendChild(wrapper);
      } catch {
        // 预生成蒙版图加载失败时导出无做旧 SVG
      }
    }
    const svgData = new XMLSerializer().serializeToString(clone);
    return new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
  }, [agingLevel, opacity]);

  /** 导出背景：由 Background 选择决定，默认透明；用户选什么背景就导出什么背景 */
  const exportBg = CANVAS_BG_OPTIONS.find((o) => o.id === activeBgId)?.bg ?? 'transparent';

  const downloadPng = useCallback(() => {
    runWithoutSelection(() => getPngDataUrl(2, { backgroundColor: exportBg })).then((dataUrl: unknown) => {
      const link = document.createElement('a');
      link.download = `${DOWNLOAD_NAME_PREFIX}.png`;
      link.href = dataUrl as string;
      link.click();
    }).catch((err: unknown) => console.error('Export PNG failed', err));
  }, [getPngDataUrl, runWithoutSelection, exportBg]);

  const downloadPng3x = useCallback(() => {
    runWithoutSelection(() => getPngDataUrl(6, { backgroundColor: exportBg })).then((dataUrl: unknown) => {
      const link = document.createElement('a');
      link.download = `${DOWNLOAD_NAME_PREFIX}-3x.png`;
      link.href = dataUrl as string;
      link.click();
    }).catch((err: unknown) => console.error('Export PNG 3x failed', err));
  }, [getPngDataUrl, runWithoutSelection, exportBg]);

  const downloadSvg = useCallback(() => {
    runWithoutSelection(() => getSvgBlob()).then((blob: unknown) => {
      const url = URL.createObjectURL(blob as Blob);
      const link = document.createElement('a');
      link.download = `${DOWNLOAD_NAME_PREFIX}.svg`;
      link.href = url;
      link.click();
      URL.revokeObjectURL(url);
    }).catch((err: unknown) => console.error('Export SVG failed', err));
  }, [getSvgBlob, runWithoutSelection]);

  const downloadPdf = useCallback(() => {
    runWithoutSelection(async () => {
      const { canvas } = await drawStampToCanvas(3, { backgroundColor: exportBg });
      const pdf = new jsPDF({
        orientation: canvas.width > canvas.height ? 'l' : 'p',
        unit: 'px',
        format: [canvas.width, canvas.height],
      });
      pdf.addImage(canvas, 'PNG', 0, 0, canvas.width, canvas.height);
      pdf.save(`${DOWNLOAD_NAME_PREFIX}.pdf`);
    }).catch((err: unknown) => console.error('Export PDF failed', err));
  }, [drawStampToCanvas, runWithoutSelection, exportBg]);

  const downloadEps = useCallback(() => {
    runWithoutSelection(() => getSvgBlob()).then((blob: unknown) => {
      const url = URL.createObjectURL(blob as Blob);
      const link = document.createElement('a');
      link.download = `${DOWNLOAD_NAME_PREFIX}.eps`;
      link.href = url;
      link.click();
      URL.revokeObjectURL(url);
    }).catch((err: unknown) => console.error('Export EPS failed', err));
  }, [getSvgBlob, runWithoutSelection]);

  const downloadDocx = useCallback(async () => {
    try {
      const dataUrl = (await runWithoutSelection(() => getPngDataUrl(2, { backgroundColor: exportBg }))) as string;
      const { Document, Packer, Paragraph, ImageRun } = await import('docx');
      const base64 = dataUrl.split(',')[1];
      if (!base64) throw new Error('No image data');
      const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
      const doc = new Document({
        sections: [{
          children: [
            new Paragraph({
              children: [
                new ImageRun({
                  type: 'png',
                  data: bytes,
                  transformation: { width: 200, height: 200 },
                }),
              ],
            }),
          ],
        }],
      });
      const blob = await Packer.toBlob(doc);
      saveAs(blob, `${DOWNLOAD_NAME_PREFIX}.docx`);
    } catch (err) {
      console.error('Export DOCX failed', err);
    }
  }, [getPngDataUrl, runWithoutSelection, exportBg]);

  const downloadAllZip = useCallback(async () => {
    const el = stampWrapperRef.current;
    if (!el) return;
    await runWithoutSelection(async () => {
      const zip = new JSZip();
      try {
        const [pngUrl, png3xUrl] = await Promise.all([
          getPngDataUrl(2, { backgroundColor: exportBg }),
          getPngDataUrl(6, { backgroundColor: exportBg }),
        ]);
        zip.file(`${DOWNLOAD_NAME_PREFIX}.png`, await (await fetch(pngUrl)).blob());
        zip.file(`${DOWNLOAD_NAME_PREFIX}-3x.png`, await (await fetch(png3xUrl)).blob());
        zip.file(`${DOWNLOAD_NAME_PREFIX}.svg`, await getSvgBlob());
        const { canvas: pdfCanvas } = await drawStampToCanvas(3, { backgroundColor: exportBg });
        const pdf = new jsPDF({
          orientation: pdfCanvas.width > pdfCanvas.height ? 'l' : 'p',
          unit: 'px',
          format: [pdfCanvas.width, pdfCanvas.height],
        });
        pdf.addImage(pdfCanvas, 'PNG', 0, 0, pdfCanvas.width, pdfCanvas.height);
        zip.file(`${DOWNLOAD_NAME_PREFIX}.pdf`, pdf.output('blob'));
        const zipBlob = await zip.generateAsync({ type: 'blob' });
        saveAs(zipBlob, `${DOWNLOAD_NAME_PREFIX}-all-formats.zip`);
      } catch (e) {
        console.error('Export ZIP failed', e);
      }
    });
  }, [getPngDataUrl, getSvgBlob, drawStampToCanvas, runWithoutSelection, exportBg]);

  const handleExport = useCallback(() => setShowExportDialog(true), []);

  const handleOpenMyTemplates = useCallback(() => {
    setMyTemplatesList(getUserTemplates().filter((t) => t.id !== 'default-showcase'));
    setShowMyTemplatesDialog(true);
  }, []);

  const handleUseTemplate = useCallback(
    (template: UserTemplate) => {
      const { layers: nextLayers, color } = applyUserTemplate(template);
      push({ layers: nextLayers, inkColor: color, selectedId: nextLayers[0]?.id ?? null });
      setShowMyTemplatesDialog(false);
    },
    [push]
  );

  const handleDeleteTemplate = useCallback((id: string) => {
    deleteUserTemplate(id);
    setMyTemplatesList(getUserTemplates().filter((t) => t.id !== 'default-showcase'));
    setUserTemplatesCount(getUserTemplates().length);
  }, []);

  const deleteLayer = useCallback(
    (id: number) => {
      push({
        layers: layers.filter((l) => l.id !== id),
        selectedId: selectedId === id ? null : selectedId,
      });
    },
    [layers, selectedId, push]
  );

  const toggleVisibility = useCallback(
    (id: number) => {
      push({
        layers: layers.map((l) =>
          l.id === id ? { ...l, visible: l.visible === false ? undefined : false } : l
        ),
      });
    },
    [layers, push]
  );

  const toggleLock = useCallback(
    (id: number) => {
      push({
        layers: layers.map((l) => (l.id === id ? { ...l, locked: !l.locked } : l)),
      });
    },
    [layers, push]
  );

  const replaceLayerPartial = useCallback(
    (partial: Partial<Layer>) => {
      if (selectedId == null) return;
      push({
        layers: layers.map((l) => (l.id === selectedId ? ({ ...l, ...partial } as Layer) : l)),
      });
    },
    [selectedId, layers, push]
  );

  return (
    <div className="mx-auto w-full max-w-[1800px] flex h-[calc(100vh-4rem)] flex-col overflow-hidden rounded-xl border border-border bg-background shadow-sm">
      <Toolbar
        onUndo={undo}
        onRedo={redo}
        canUndo={canUndo}
        canRedo={canRedo}
        onOpenUploadTemplate={handleOpenUploadTemplate}
        onExport={handleExport}
        exportHandlers={{
          onPng: downloadPng,
          onPng3x: downloadPng3x,
          onSvg: downloadSvg,
          onPdf: downloadPdf,
          onEps: downloadEps,
          onDocx: downloadDocx,
        }}
        onAddLayer={addLayer}
      />
      <div className="flex min-h-0 flex-1 overflow-hidden">
        <TemplateSidebar ref={templateSidebarRef} onSelect={handleApplyTemplate} onOpenGallery={() => setShowTemplateGallery(true)} />
        <LayerList
          layers={layers}
          selectedId={selectedId}
          onSelect={setSelectedId}
          onToggleLock={toggleLock}
          onDelete={deleteLayer}
          onToggleVisibility={toggleVisibility}
          onLayerHover={setHoveredLayerId}
        />
        <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
          <StampCanvas
            layers={renderLayers}
            inkColor={inkColor}
            selectedId={selectedId}
            hoveredLayerId={hoveredLayerId}
            onLayerClick={handleLayerClick}
            onInkColorChange={setInkColor}
            onLayerDrag={handleLayerDrag}
            onLayerDragEnd={handleLayerDragEnd}
            onDeselect={handleDeselect}
            canvasBg={activeBg}
            canvasOpacity={opacity}
            agingLevel={agingLevel}
            stampWrapperRef={stampWrapperRef}
            backgroundOptions={CANVAS_BG_OPTIONS}
            activeBgId={activeBgId}
            onBackgroundChange={setActiveBgId}
            showAgingPicker={showAgingPicker}
            onAgingLevelChange={setAgingLevel}
            onShowAgingPicker={setShowAgingPicker}
            onOpacityChange={setOpacity}
            plateSize={plateSize}
            onPlateSizeClick={() => setShowPlateModal(true)}
            stampShape={stampShape}
          />
          <CanvasFooter
            onDownload={handleExport}
            onDownloadAll={downloadAllZip}
            onSaveTemplate={() => {
              setSaveTemplateName('');
              setSaveTemplateError(null);
              setShowSaveTemplateDialog(true);
            }}
            onMyTemplates={handleOpenMyTemplates}
            myTemplatesCount={userTemplatesCount}
          />
        </div>
        <ControlPanel
          activeLayer={activeLayer}
          onUpdateLayer={updateLayer}
          onReplaceLayer={replaceLayerPartial}
        />
      </div>
      <TemplateGallery
        open={showTemplateGallery}
        onClose={() => setShowTemplateGallery(false)}
        onSelect={handleApplyTemplate}
      />
      {/* Export dialog（参考框架：多格式选择） */}
      {showExportDialog && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40"
          onClick={() => setShowExportDialog(false)}
        >
          <div
            className="bg-background rounded-2xl shadow-2xl w-full max-w-md border border-border overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-border">
              <h2 className="text-lg font-bold text-foreground">{tExport('title')}</h2>
              <button
                type="button"
                onClick={() => setShowExportDialog(false)}
                className="w-8 h-8 rounded-full bg-muted flex items-center justify-center hover:bg-muted/80 transition-colors"
              >
                <X size={16} className="text-muted-foreground" />
              </button>
            </div>
            <div className="p-6 space-y-3">
              <p className="text-sm text-muted-foreground text-center mb-4">{tExport('hint')}</p>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => { downloadPng(); setShowExportDialog(false); }}
                  className="flex flex-col items-center gap-2 p-4 rounded-xl border border-border bg-muted/30 hover:bg-muted/50 transition-colors text-sm font-medium"
                >
                  <span className="text-xs text-muted-foreground">{tExport('formatPng')}</span>
                  <span className="text-primary font-semibold">{tExport('downloadPng')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => { downloadPng3x(); setShowExportDialog(false); }}
                  className="flex flex-col items-center gap-2 p-4 rounded-xl border border-border bg-muted/30 hover:bg-muted/50 transition-colors text-sm font-medium"
                >
                  <span className="text-xs text-muted-foreground">{tExport('formatPng3x')}</span>
                  <span className="text-primary font-semibold">{tExport('downloadPng3x')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => { downloadSvg(); setShowExportDialog(false); }}
                  className="flex flex-col items-center gap-2 p-4 rounded-xl border border-border bg-muted/30 hover:bg-muted/50 transition-colors text-sm font-medium"
                >
                  <span className="text-xs text-muted-foreground">{tExport('formatSvg')}</span>
                  <span className="text-primary font-semibold">{tExport('downloadSvg')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => { downloadPdf(); setShowExportDialog(false); }}
                  className="flex flex-col items-center gap-2 p-4 rounded-xl border border-border bg-muted/30 hover:bg-muted/50 transition-colors text-sm font-medium"
                >
                  <span className="text-xs text-muted-foreground">{tExport('formatPdf')}</span>
                  <span className="text-primary font-semibold">{tExport('downloadPdf')}</span>
                </button>
              </div>
              <button
                type="button"
                onClick={async () => { await downloadAllZip(); setShowExportDialog(false); }}
                className="w-full py-3 rounded-xl font-bold text-sm text-white transition-colors hover:opacity-90"
                style={{ background: 'linear-gradient(135deg, #6366f1, #a855f7)' }}
              >
                {tExport('downloadAll')}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Plate size modal（参考框架） */}
      {showPlateModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40"
          onClick={() => setShowPlateModal(false)}
        >
          <div
            className="bg-background rounded-2xl shadow-2xl w-[420px] max-h-[90vh] overflow-hidden border border-border"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 pt-6 pb-2">
              <h2 className="text-xl font-bold text-foreground">
                {stampShape === 'circle' ? tCanvas('plateModalTitleCircle') : stampShape === 'triangle' ? tCanvas('plateModalTitleTriangle') : tCanvas('plateModalTitleRect')}
              </h2>
              <button
                type="button"
                onClick={() => setShowPlateModal(false)}
                className="w-8 h-8 rounded-full bg-muted flex items-center justify-center hover:bg-muted/80 transition-colors"
              >
                <X size={16} className="text-muted-foreground" />
              </button>
            </div>
            <div className="flex justify-center py-6 px-8">
              {stampShape === 'circle' && (
                <div
                  className="border-[3px] border-primary rounded-full"
                  style={{ width: `${Math.min(plateSize.w * 4, 220)}px`, height: `${Math.min(plateSize.w * 4, 220)}px` }}
                />
              )}
              {stampShape === 'rectangle' && (
                <div
                  className="border-[3px] border-primary rounded-sm"
                  style={{
                    width: `${Math.min(plateSize.w * 3.5, 300)}px`,
                    height: `${Math.min(plateSize.h * 3.5, 200)}px`,
                  }}
                />
              )}
            </div>
            <p className="text-center text-sm text-muted-foreground font-medium mb-4">
              {stampShape === 'circle' ? tCanvas('plateModalDiameter') : stampShape === 'triangle' ? tCanvas('plateModalSideLength') : tCanvas('plateModalSize')}
            </p>
            {stampShape === 'circle' && (
              <div className="px-6 max-h-[200px] overflow-y-auto">
                <div className="border border-border rounded-xl overflow-hidden">
                  {CIRCLE_DIAMETERS.map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setPlateSize({ w: d, h: d })}
                      className={`w-full text-center px-4 py-3 text-sm border-b border-border last:border-0 transition-colors ${
                        plateSize.w === d ? 'bg-primary/10 text-primary font-semibold' : 'text-foreground hover:bg-muted'
                      }`}
                    >
                      <span className="font-bold">{d}</span> mm
                    </button>
                  ))}
                </div>
              </div>
            )}
            {stampShape === 'rectangle' && (
              <div className="px-6 max-h-[200px] overflow-y-auto">
                <div className="border border-border rounded-xl overflow-hidden">
                  {RECT_PLATE_SIZES.map((s) => (
                    <button
                      key={s.label}
                      type="button"
                      onClick={() => setPlateSize({ w: s.w, h: s.h })}
                      className={`w-full text-center px-4 py-3 text-sm border-b border-border last:border-0 transition-colors ${
                        plateSize.w === s.w && plateSize.h === s.h ? 'bg-primary/10 text-primary font-semibold' : 'text-foreground hover:bg-muted'
                      }`}
                    >
                      <span className="font-bold">{s.w} × {s.h}</span> mm
                    </button>
                  ))}
                </div>
              </div>
            )}
            <div className="px-6 py-5">
              <button
                type="button"
                onClick={() => setShowPlateModal(false)}
                className="w-full py-3.5 rounded-xl text-primary-foreground font-bold text-base bg-primary hover:bg-primary/90 transition-colors"
              >
                {tCanvas('plateModalConfirm')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Save Template 弹框 */}
      {showSaveTemplateDialog && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40"
          onClick={() => {
            setShowSaveTemplateDialog(false);
            setSaveTemplateName('');
            setSaveTemplateError(null);
          }}
        >
          <div
            className="bg-background rounded-2xl shadow-2xl w-full max-w-md border border-border p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-bold mb-4">{tCanvas('saveTemplate')}</h3>
            <p className="text-sm text-muted-foreground mb-3">
              {tCanvas('saveTemplateHint')}
            </p>
            <input
              type="text"
              value={saveTemplateName}
              onChange={(e) => {
                setSaveTemplateName(e.target.value);
                setSaveTemplateError(null);
              }}
              onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleSaveTemplate())}
              placeholder={tCanvas('saveTemplatePlaceholder')}
              className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              autoFocus
            />
            {saveTemplateError && (
              <p className="mt-2 text-sm text-destructive">{saveTemplateError}</p>
            )}
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowSaveTemplateDialog(false);
                  setSaveTemplateName('');
                  setSaveTemplateError(null);
                }}
                className="px-4 py-2 rounded-lg border border-border hover:bg-muted"
              >
                {tCommon('cancel')}
              </button>
              <button
                type="button"
                onClick={handleSaveTemplate}
                className="px-4 py-2 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 font-medium"
              >
                {tCommon('save')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 我的模板弹框 */}
      {showMyTemplatesDialog && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40"
          onClick={() => setShowMyTemplatesDialog(false)}
        >
          <div
            className="bg-background rounded-2xl shadow-2xl w-full max-w-md border border-border overflow-hidden max-h-[85vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-border shrink-0">
              <h3 className="text-lg font-bold text-foreground">{tCanvas('myTemplates')}</h3>
              <button
                type="button"
                onClick={() => setShowMyTemplatesDialog(false)}
                className="w-8 h-8 rounded-full bg-muted flex items-center justify-center hover:bg-muted/80 transition-colors"
              >
                <X size={16} className="text-muted-foreground" />
              </button>
            </div>
            <div className="p-4 overflow-y-auto flex-1 min-h-0">
              {myTemplatesList.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-8">{tCanvas('noSavedTemplates')}</p>
              ) : (
                <ul className="space-y-3">
                  {myTemplatesList.map((t) => (
                    <li
                      key={t.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-border bg-muted/20 px-4 py-3"
                    >
                      <span className="text-sm font-medium text-foreground truncate flex-1" title={t.name}>
                        {t.name}
                      </span>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleUseTemplate(t)}
                          className="px-3 py-1.5 rounded-lg text-sm font-medium bg-primary text-primary-foreground hover:bg-primary/90"
                        >
                          {tCanvas('useTemplate')}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteTemplate(t.id)}
                          className="px-3 py-1.5 rounded-lg text-sm font-medium border border-border text-muted-foreground hover:bg-destructive/10 hover:text-destructive hover:border-destructive/50"
                        >
                          {tCanvas('deleteTemplate')}
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}

    </div>
  );
}