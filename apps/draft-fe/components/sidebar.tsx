'use client';
import { useState } from 'react';
import { Palette, X } from 'lucide-react';
import { TEdgeType, TStrokeStyle } from '@/draw/types';
import { DRAWING_COLORS } from '@/utils/colors';
import { FONT_FAMILIES } from '@/utils/fonts';
import { strokeIcons } from './strokeicons';

const strokeSizes = [2, 4, 7, 10];
const strokeStyles = [
  {
    type: 'Solid',
  },
  {
    type: 'Dotted',
  },
  {
    type: 'Dashed',
  },
];
const edgesStyle = [
  {
    type: 'round',
  },
  {
    type: 'square',
  },
];

interface SideBarProps {
  color: string;
  onColorChange: (color: string) => void;
  fontFamily: string;
  onFontFamilyChange: (fontFamily: string) => void;
  strokeWidth: number;
  strokeStyle: string;
  edgeType: string;
  onStrokeWidthChange: (strokeWidth: number) => void;
  onStrokeStyleChange: (strokeStyle: TStrokeStyle) => void;
  onEdgeChange: (edgeType: TEdgeType) => void;
}

export default function SideBar({
  color,
  onColorChange,
  fontFamily,
  onFontFamilyChange,
  strokeWidth,
  strokeStyle,
  edgeType,
  onStrokeWidthChange,
  onStrokeStyleChange,
  onEdgeChange,
}: SideBarProps) {
  const [stylePanelOpen, setStylePanelOpen] = useState(true);
  return (
    <>
      <button
        type="button"
        onClick={() => setStylePanelOpen((open) => !open)}
        className={`fixed left-4 top-1/2 z-30 flex -translate-y-1/2 items-center gap-2 rounded-xl border border-neutral-800 bg-neutral-900/95 px-3 py-3 text-neutral-300 shadow-xl shadow-black/30 backdrop-blur transition-all duration-200 hover:-translate-y-[calc(50%+2px)] hover:border-[#dfc76a]/50 hover:text-[#dfc76a] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#dfc76a] ${
          stylePanelOpen
            ? 'pointer-events-none -translate-x-4 opacity-0'
            : 'translate-x-0 opacity-100'
        }`}
        aria-label="Open color and stroke settings"
        aria-expanded={stylePanelOpen}
        aria-controls="drawing-style-panel"
        title="Colors and stroke"
      >
        <Palette className="h-5 w-5" />
        <span className="hidden text-xs font-medium sm:inline">Style</span>
      </button>

      <aside
        id="drawing-style-panel"
        aria-label="Color and stroke settings"
        aria-hidden={!stylePanelOpen}
        className={`fixed left-3 top-1/2 z-40 max-h-[calc(100dvh-10rem)] w-56 max-w-[calc(100vw-1.5rem)] -translate-y-1/2 overflow-y-auto rounded-2xl border border-neutral-800 bg-neutral-900/98 p-3 shadow-2xl shadow-black/40 backdrop-blur-xl transition-all duration-300 ease-out sm:left-5 ${
          stylePanelOpen
            ? 'translate-x-0 opacity-100'
            : 'pointer-events-none -translate-x-[110%] opacity-0'
        }`}
      >
        <div className="mb-2.5 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-neutral-100">Style</h2>
            <p className="mt-0.5 text-[11px] text-neutral-500">
              Make it feel like yours
            </p>
          </div>
          <button
            type="button"
            onClick={() => setStylePanelOpen(false)}
            className="grid h-7 w-7 place-items-center rounded-lg text-neutral-400 transition-colors hover:bg-neutral-800 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#dfc76a]"
            aria-label="Close style sidebar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div>
          <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-neutral-400">
            Stroke color
          </h3>
          <div className="mt-2 grid grid-cols-4 gap-2">
            {DRAWING_COLORS.map((swatch) => (
              <button
                key={swatch.value}
                type="button"
                onClick={() => onColorChange(swatch.value)}
                className={`h-7 w-7 rounded-full border border-white/10 transition-transform duration-150 hover:scale-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#dfc76a] ${
                  color.toLowerCase() === swatch.value.toLowerCase()
                    ? 'ring-2 ring-white ring-offset-2 ring-offset-neutral-900'
                    : ''
                }`}
                style={{ backgroundColor: swatch.value }}
                aria-label={`${swatch.name} stroke`}
                aria-pressed={color.toLowerCase() === swatch.value.toLowerCase()}
                title={swatch.name}
              />
            ))}
          </div>
          <label className="mt-2 flex cursor-pointer items-center justify-between rounded-xl bg-neutral-800 px-2.5 py-1.5 text-xs font-medium text-neutral-200 transition-colors hover:bg-neutral-700">
            <span>Custom color</span>
            <span
              className="relative h-4 w-4 overflow-hidden rounded-full border border-neutral-600"
              style={{ backgroundColor: color }}
            >
              <input
                type="color"
                value={color}
                onChange={(event) => onColorChange(event.target.value)}
                className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                aria-label="Choose a custom stroke color"
              />
            </span>
          </label>
        </div>

        <div className="my-3 h-px bg-neutral-800" />

        <div>
          <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-neutral-400">
            Font
          </h3>
          <div className="mt-2 grid grid-cols-4 gap-1.5">
            {FONT_FAMILIES.map((font) => (
              <button
                key={font.name}
                type="button"
                onClick={() => onFontFamilyChange(font.value)}
                className={`flex h-9 items-center justify-center rounded-lg border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#dfc76a] ${
                  fontFamily === font.value
                    ? 'border-[#dfc76a]/60 bg-[#dfc76a]/15 text-[#dfc76a]'
                    : 'border-transparent text-neutral-300 hover:bg-neutral-800 hover:text-neutral-100'
                }`}
                style={{ fontFamily: font.value }}
                aria-label={`${font.name} font`}
                aria-pressed={fontFamily === font.value}
                title={font.name}
              >
                <span className="text-base leading-none">Aa</span>
              </button>
            ))}
          </div>
        </div>

        <div className="my-3 h-px bg-neutral-800" />

        <div>
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-neutral-400">
              Stroke Thickness
            </h3>
            <span className="text-xs font-medium tabular-nums text-neutral-500">
              {strokeWidth}px
            </span>
          </div>
          <div className="mt-2 grid grid-cols-4 gap-1.5">
            {strokeSizes.map((size) => (
              <button
                key={size}
                type="button"
                onClick={() => onStrokeWidthChange(size)}
                className={`flex h-8 flex-col items-center justify-center gap-1 rounded-lg transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#dfc76a] ${
                  strokeWidth === size
                    ? 'bg-[#dfc76a]/15 text-[#dfc76a]'
                    : 'text-neutral-300 hover:bg-neutral-800 hover:text-neutral-200'
                }`}
                aria-label={`${size}px stroke thickness`}
                aria-pressed={strokeWidth === size}
                title={`${size}px`}
              >
                <span
                  className="w-5 rounded-full bg-current"
                  style={{ height: Math.min(size, 8) }}
                />
              </button>
            ))}
          </div>
        </div>
        <div className="my-3 h-px bg-neutral-800" />
        <div>
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-neutral-400">
              Stroke Style
            </h3>
            <span className="text-xs font-medium tabular-nums text-neutral-500">
              {strokeStyle}
            </span>
          </div>
          <div className="mt-2 grid grid-cols-4 gap-1.5">
            {strokeStyles.map((style) => {
              const Icon = strokeIcons[style.type as TStrokeStyle];
              return (
                <button
                  key={style.type}
                  onClick={() =>
                    onStrokeStyleChange(style.type as TStrokeStyle)
                  }
                  className={`flex h-8 flex-col items-center justify-center gap-1 rounded-lg transition-colors ${
                    strokeStyle === style.type
                      ? 'bg-[#dfc76a]/15 text-[#dfc76a]'
                      : 'text-neutral-300 hover:bg-neutral-800 hover:text-neutral-200'
                  }`}
                  title={style.type}
                >
                  <Icon />
                </button>
              );
            })}
          </div>
        </div>

        <div className="my-3 h-px bg-neutral-800" />
        <div>
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-neutral-400">
              Edges Style
            </h3>
            <span className="text-xs font-medium tabular-nums text-neutral-500">
              {edgeType.charAt(0).toUpperCase() + edgeType.slice(1)}
            </span>
          </div>
          <div className="mt-2 grid grid-cols-4 gap-1.5">
            {edgesStyle.map((style) => {
              const Icon = strokeIcons[style.type as TEdgeType];
              return (
                <button
                  key={style.type}
                  onClick={() => onEdgeChange(style.type as TEdgeType)}
                  className={`flex h-8 flex-col items-center justify-center gap-1 rounded-lg transition-colors  ${
                    edgeType === style.type
                      ? 'bg-[#dfc76a]/15 text-[#dfc76a]'
                      : 'text-neutral-300 hover:bg-neutral-800 hover:text-neutral-200'
                  }`}
                  title={style.type}
                >
                  <Icon />
                </button>
              );
            })}
          </div>
        </div>
      </aside>
    </>
  );
}
