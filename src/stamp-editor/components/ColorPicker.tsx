'use client';

import { useState, useCallback, useRef } from 'react';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';

function rgbToHsv(r: number, g: number, b: number): { h: number; s: number; v: number } {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const d = max - min;
  const v = max;
  const s = max === 0 ? 0 : d / max;
  let h = 0;
  if (d !== 0) {
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h /= 6;
  }
  return { h: h * 360, s: s * 100, v: v * 100 };
}

function hsvToRgb(h: number, s: number, v: number): { r: number; g: number; b: number } {
  h /= 360; s /= 100; v /= 100;
  let r = 0, g = 0, b = 0;
  const i = Math.floor(h * 6) % 6;
  const f = h * 6 - i;
  const p = v * (1 - s);
  const q = v * (1 - f * s);
  const t = v * (1 - (1 - f) * s);
  switch (i) {
    case 0: r = v; g = t; b = p; break;
    case 1: r = q; g = v; b = p; break;
    case 2: r = p; g = v; b = t; break;
    case 3: r = p; g = q; b = v; break;
    case 4: r = t; g = p; b = v; break;
    default: r = v; g = p; b = q;
  }
  return { r: Math.round(r * 255), g: Math.round(g * 255), b: Math.round(b * 255) };
}

function rgbToHex(r: number, g: number, b: number): string {
  return '#' + [r, g, b].map((x) => x.toString(16).padStart(2, '0')).join('');
}

function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const m = hex.replace(/^#/, '').match(/^([0-9a-f]{6})$/i);
  if (!m) return null;
  const n = parseInt(m[1], 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

interface ColorPickerProps {
  color: string;
  onChange: (hex: string) => void;
  label: string;
}

export default function ColorPicker({ color, onChange, label }: ColorPickerProps) {
  const rgb = hexToRgb(color) ?? { r: 0, g: 0, b: 0 };
  const { h, s, v } = rgbToHsv(rgb.r, rgb.g, rgb.b);
  const boxRef = useRef<HTMLDivElement>(null);
  const hueRef = useRef<HTMLDivElement>(null);

  const setFromHsv = useCallback(
    (hue: number, sat: number, val: number) => {
      const { r, g, b } = hsvToRgb(hue, sat, val);
      onChange(rgbToHex(r, g, b));
    },
    [onChange]
  );

  const handleBoxMove = useCallback(
    (clientX: number, clientY: number) => {
      const el = boxRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const x = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      const y = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
      setFromHsv(h, x * 100, (1 - y) * 100);
    },
    [h, setFromHsv]
  );

  const handleHueMove = useCallback(
    (clientX: number) => {
      const el = hueRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const x = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      setFromHsv(x * 360, s, v);
    },
    [s, v, setFromHsv]
  );

  const handleRgbChange = (which: 'r' | 'g' | 'b', val: string) => {
    const n = Math.max(0, Math.min(255, parseInt(val, 10) || 0));
    const next = { ...rgb, [which]: n };
    onChange(rgbToHex(next.r, next.g, next.b));
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <span
          className="h-8 w-8 shrink-0 rounded border border-border"
          style={{ backgroundColor: color }}
        />
        <Label className="text-sm font-medium">{label}</Label>
      </div>
      {/* 主色块：饱和度(横) x 明度(竖) */}
      <div
        ref={boxRef}
        className="relative h-32 w-full cursor-crosshair rounded-md border border-border"
        style={{
          background: `
            linear-gradient(to top, #000, transparent),
            linear-gradient(to right, #fff, hsl(${h}, 100%, 50%))
          `,
        }}
        onMouseDown={(e) => {
          e.preventDefault();
          handleBoxMove(e.clientX, e.clientY);
          const onMove = (e2: MouseEvent) => handleBoxMove(e2.clientX, e2.clientY);
          const onUp = () => {
            window.removeEventListener('mousemove', onMove);
            window.removeEventListener('mouseup', onUp);
          };
          window.addEventListener('mousemove', onMove);
          window.addEventListener('mouseup', onUp);
        }}
      >
        <span
          className="absolute h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,0.3)]"
          style={{
            left: `${s}%`,
            top: `${100 - v}%`,
            backgroundColor: color,
          }}
        />
      </div>
      {/* 色相条 */}
      <div className="flex items-center gap-2">
        <div
          ref={hueRef}
          className="relative h-3 flex-1 min-w-[120px] cursor-pointer rounded-full border border-border"
          style={{
            background: 'linear-gradient(90deg, #f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00)',
          }}
          onMouseDown={(e) => {
            e.preventDefault();
            handleHueMove(e.clientX);
            const onMove = (e2: MouseEvent) => handleHueMove(e2.clientX);
            const onUp = () => {
              window.removeEventListener('mousemove', onMove);
              window.removeEventListener('mouseup', onUp);
            };
            window.addEventListener('mousemove', onMove);
            window.addEventListener('mouseup', onUp);
          }}
        >
          <span
            className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,0.5)]"
            style={{ left: `${(h / 360) * 100}%`, backgroundColor: `hsl(${h}, 100%, 50%)` }}
          />
        </div>
      </div>
      {/* R G B */}
      <div className="flex gap-2">
        <div className="flex-1 space-y-1">
          <Label className="text-xs text-muted-foreground">R</Label>
          <Input
            type="number"
            min={0}
            max={255}
            value={rgb.r}
            onChange={(e) => handleRgbChange('r', e.target.value)}
            className="h-8 text-xs"
          />
        </div>
        <div className="flex-1 space-y-1">
          <Label className="text-xs text-muted-foreground">G</Label>
          <Input
            type="number"
            min={0}
            max={255}
            value={rgb.g}
            onChange={(e) => handleRgbChange('g', e.target.value)}
            className="h-8 text-xs"
          />
        </div>
        <div className="flex-1 space-y-1">
          <Label className="text-xs text-muted-foreground">B</Label>
          <Input
            type="number"
            min={0}
            max={255}
            value={rgb.b}
            onChange={(e) => handleRgbChange('b', e.target.value)}
            className="h-8 text-xs"
          />
        </div>
      </div>
    </div>
  );
}
