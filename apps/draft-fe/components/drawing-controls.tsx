'use client';

import {
  ArrowLeft,
  Check,
  Circle,
  Copy,
  Minus,
  MousePointer2,
  Paintbrush,
  Redo2,
  RectangleHorizontal,
  Trash2,
  Triangle,
  Undo2,
  Diamond,
  MoveRight,
  Eraser,
  Share2,
  Type,
  type LucideIcon,
} from 'lucide-react';
import type { TEdgeType, Tshape, TStrokeStyle } from '@/draw/types';
import SideBar from './sidebar';

const tools: {
  id: Tshape;
  label: string;
  shortcut: string;
  icon: LucideIcon;
}[] = [
  { id: null, label: 'Cursor', shortcut: 'V', icon: MousePointer2 },
  {
    id: 'rectangle',
    label: 'Rectangle',
    shortcut: 'R',
    icon: RectangleHorizontal,
  },
  { id: 'diamond', label: 'Diamond', shortcut: 'D', icon: Diamond },
  { id: 'ellipse', label: 'Ellipse', shortcut: 'E', icon: Circle },
  { id: 'triangle', label: 'Triangle', shortcut: 'T', icon: Triangle },
  { id: 'line', label: 'Line', shortcut: 'L', icon: Minus },
  { id: 'arrow', label: 'Arrow', shortcut: 'A', icon: MoveRight },
  { id: 'eraser', label: 'Eraser', shortcut: 'X', icon: Eraser },
  { id: 'text', label: 'Text', shortcut: 'N', icon: Type },
];

interface DrawingControlsProps {
  shape: Tshape;
  onShapeChange: (shape: Tshape) => void;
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
  onUndo: () => void;
  onRedo: () => void;
  onBack: () => void;
  title: string;
  mode: 'private' | 'live';
  roomId?: string;
  copied?: boolean;
  onCopyRoomId?: () => void;
  onClear?: () => void;
  onCollaborate?: () => void;
}

export default function DrawingControls({
  shape,
  onShapeChange,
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
  onUndo,
  onRedo,
  onBack,
  title,
  mode,
  roomId,
  copied = false,
  onCopyRoomId,
  onClear,
  onCollaborate,
}: DrawingControlsProps) {
  return (
    <>
      <header className="fixed inset-x-3 top-3 z-40 flex h-11 items-center gap-2 pointer-events-none sm:inset-x-5 sm:top-4 sm:h-12">
        <div className="pointer-events-auto flex h-full shrink-0 items-center gap-1 rounded-xl border border-neutral-800 bg-neutral-900/95 p-1 shadow-lg shadow-black/20 backdrop-blur-md">
          <button
            type="button"
            onClick={onBack}
            className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-neutral-400 transition-colors hover:bg-neutral-800 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#dfc76a]"
            aria-label="Go back"
            title="Go back"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[#dfc76a] text-[#171613]">
            <Paintbrush className="h-4 w-4" />
          </span>
          <span className="hidden max-w-36 truncate px-2 text-xs font-semibold text-neutral-200 sm:block">
            {title}
          </span>
        </div>

        <div className="pointer-events-auto ml-auto flex min-w-0 items-center gap-1.5 rounded-xl border border-neutral-800 bg-neutral-900/95 p-1 shadow-lg shadow-black/20 backdrop-blur-md sm:gap-2 sm:p-1.5">
          <span className="hidden items-center gap-1.5 px-2 text-[11px] font-medium text-emerald-300 lg:inline-flex">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            {mode === 'live' ? 'Live' : 'Private'}
          </span>
          {roomId && onCopyRoomId && (
            <button
              type="button"
              onClick={onCopyRoomId}
              className="inline-flex max-w-32 items-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-medium text-neutral-300 transition-colors hover:bg-neutral-800 sm:max-w-44"
              title="Copy collaboration invite link"
              aria-label="Copy collaboration invite link"
            >
              <span className="hidden sm:inline">Copy link</span>
              <span className="truncate font-mono">{roomId}</span>
              {copied ? (
                <Check className="h-3.5 w-3.5 shrink-0 text-emerald-300" />
              ) : (
                <Copy className="h-3.5 w-3.5 shrink-0" />
              )}
              {copied && <span className="sr-only">Invite link copied</span>}
            </button>
          )}
          {mode === 'private' && onCollaborate && (
            <button
              type="button"
              onClick={onCollaborate}
              className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg bg-[#dfc76a] px-2.5 text-[11px] font-semibold text-[#171613] transition-colors hover:bg-[#ecd981]"
              title="Start a live collaboration from this project"
            >
              <Share2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Collaborate</span>
            </button>
          )}
          {onClear && (
            <button
              type="button"
              onClick={onClear}
              className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-neutral-400 transition-colors hover:bg-rose-400/10 hover:text-rose-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-400"
              aria-label="Clear canvas"
              title="Clear canvas"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
        </div>
      <nav
        aria-label="Drawing tools"
        className="pointer-events-auto absolute left-1/2 top-1/2 z-40 flex max-w-[calc(100vw-9rem)] -translate-x-1/2 -translate-y-1/2 items-center gap-0.5 overflow-x-auto rounded-xl border p-1 transition-all duration-200 sm:gap-1 scrollbar-none shadow-lg shadow-black/20 backdrop-blur-md border-neutral-800 bg-neutral-900/95"
      >
        {tools.map(({ id, label, shortcut, icon: Icon }) => {
          const isActive = shape === id;
          return (
            <button
              key={id ?? 'cursor'}
              type="button"
              onClick={() => onShapeChange(id)}
              className={`group z-10 cursor-pointer relative grid h-8 w-8 shrink-0 place-items-center rounded-lg transition-all duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#dfc76a] 
                ${
                isActive
                  ? 'bg-[#dfc76a] text-[#171613] '
                  : 'text-neutral-400 hover:bg-neutral-800 hover:text-neutral-100'
              }`}
              aria-label={`${label} tool (${shortcut})`}
              aria-pressed={isActive}
              title={`${label} · ${shortcut}`}
            >
              <Icon className="h-[18px] w-[18px]" strokeWidth={1.8} />
              <span className="pointer-events-none absolute left-1/2 top-full z-50 mt-2 hidden -translate-x-1/2 whitespace-nowrap rounded-lg bg-neutral-800 px-2.5 py-1.5 text-xs font-medium text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100 sm:block">
                {label}{' '}
                <span className="ml-1 text-neutral-400">{shortcut}</span>
              </span>
              <span className="absolute text-[8px] right-1 bottom-0">
                {shortcut}
              </span>
            </button>
          );
        })}
        <div className="mx-1 h-6 w-px shrink-0 bg-neutral-500" />
        <button
          type="button"
          onClick={onUndo}
          className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-neutral-400 transition-colors hover:bg-neutral-800 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#dfc76a]"
          aria-label="Undo"
          title="Undo"
        >
          <Undo2 className="h-[18px] w-[18px]" />
        </button>
        <button
          type="button"
          onClick={onRedo}
          className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-neutral-400 transition-colors hover:bg-neutral-800 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#dfc76a]"
          aria-label="Redo"
          title="Redo"
        >
          <Redo2 className="h-[18px] w-[18px]" />
        </button>
      </nav>
      </header>
      <SideBar
        color={color}
        onColorChange={onColorChange}
        fontFamily={fontFamily}
        onFontFamilyChange={onFontFamilyChange}
        strokeWidth={strokeWidth}
        onStrokeWidthChange={onStrokeWidthChange}
        strokeStyle={strokeStyle}
        onStrokeStyleChange={onStrokeStyleChange}
        onEdgeChange={onEdgeChange}
        edgeType={edgeType}
      />
    </>
  );
}
