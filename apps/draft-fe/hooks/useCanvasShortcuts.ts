'use client';

import { useEffect, useRef } from 'react';
import type { Tshape } from '@/draw/types';

const TOOL_SHORTCUTS: Record<string, Tshape> = {
  v: null,
  '1': null,
  r: 'rectangle',
  '2': 'rectangle',
  d: 'diamond',
  '3': 'diamond',
  e: 'ellipse',
  '4': 'ellipse',
  t: 'triangle',
  '5': 'triangle',
  l: 'line',
  '6': 'line',
  a: 'arrow',
  '7': 'arrow',
  x: 'eraser',
  n: 'text',
};

interface CanvasShortcutOptions {
  onToolChange: (tool: Tshape) => void;
  onUndo?: () => void;
  onRedo?: () => void;
  disabled?: boolean;
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return (
    target.tagName === 'INPUT' ||
    target.tagName === 'TEXTAREA' ||
    target.tagName === 'SELECT' ||
    target.isContentEditable
  );
}

export function useCanvasShortcuts({
  onToolChange,
  onUndo,
  onRedo,
  disabled = false,
}: CanvasShortcutOptions) {
  const handlersRef = useRef({ onToolChange, onUndo, onRedo });

  useEffect(() => {
    handlersRef.current = { onToolChange, onUndo, onRedo };
  }, [onToolChange, onUndo, onRedo]);

  useEffect(() => {
    if (disabled) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      const activeElement = document.activeElement;
      if (
        isEditableTarget(event.target) ||
        isEditableTarget(activeElement) ||
        event.altKey
      ) {
        return;
      }

      const key = event.key.toLowerCase();
      const hasModifier = event.ctrlKey || event.metaKey;

      if (hasModifier && key === 'z') {
        event.preventDefault();
        if (event.shiftKey) handlersRef.current.onRedo?.();
        else handlersRef.current.onUndo?.();
        return;
      }

      if (hasModifier && key === 'y') {
        event.preventDefault();
        handlersRef.current.onRedo?.();
        return;
      }

      if (hasModifier) return;

      if (Object.prototype.hasOwnProperty.call(TOOL_SHORTCUTS, key)) {
        handlersRef.current.onToolChange(TOOL_SHORTCUTS[key]);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [disabled]);
}
