'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { LocalGame } from '@/draw/local-draw';
import { TEdgeType, TStrokeStyle, type Tshape } from '@/draw/types';
import DrawingControls from './drawing-controls';
import {
  deleteAllDrawings,
  getAllDrawings,
  getAllProjects,
} from '@/db/drawing-storage';
import Warning from './warning';
import { api } from '@/lib/axios';
import { startGuestSession } from '@/utils/guest-session';

export default function LocalCanvas({ projectId }: { projectId: string }) {
  const [color, setColor] = useState('#dfc76a');
  const [shape, setShape] = useState<Tshape>(null);
  const [strokeWidth, setStrokeWidth] = useState(2);
  const [strokeStyle, setStrokeStyle] = useState<TStrokeStyle>('Solid');
  const [edgeType, setEdgeType] = useState<TEdgeType>('round');
  const [projectName, setProjectName] = useState('Untitled project');
  const shapeRef = useRef<Tshape>(null);
  const colorRef = useRef(color);
  const strokeStyleRef = useRef(strokeStyle);
  const strokeWidthRef = useRef(strokeWidth);
  const edgeTypeRef = useRef(edgeType);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<LocalGame>(null);
  const router = useRouter();
  const [showConfirm, setShowConfirm] = useState(false);
  const [textPlacement, setTextPlacement] = useState<{ x: number; y: number } | null>(null);
  const [textValue, setTextValue] = useState('');
  const textInputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    colorRef.current = color;
  }, [color]);

  useEffect(() => {
    strokeWidthRef.current = strokeWidth;
  }, [strokeWidth]);

  useEffect(() => {
    strokeStyleRef.current = strokeStyle;
  }, [strokeStyle]);

  useEffect(() => {
    edgeTypeRef.current = edgeType;
  }, [edgeType]);

  useEffect(() => {
    shapeRef.current = shape;
    gameRef.current?.updateToolCursor();
  }, [shape]);

  useEffect(() => {
    void getAllProjects().then((projects) => {
      const project = projects.find((item) => item.id === projectId);
      if (project) setProjectName(project.name);
    });
  }, [projectId]);

  useEffect(() => {
    if (textPlacement) textInputRef.current?.focus();
  }, [textPlacement]);

  useEffect(() => {
    if (!canvasRef.current) return;
    const game = new LocalGame(
      canvasRef.current,
      colorRef,
      strokeWidthRef,
      strokeStyleRef,
      edgeTypeRef,
      shapeRef,
      () => setShape(null),
      (x, y) => {
        setTextValue('');
        setTextPlacement({ x, y });
      },
      projectId,
    );
    gameRef.current = game;
    return () => game.destroy();
  }, [projectId, showConfirm]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (
        document.activeElement?.tagName === 'INPUT' ||
        document.activeElement?.tagName === 'TEXTAREA'
      ) {
        return;
      }

      switch (event.key.toLowerCase()) {
        case 'v':
        case '1':
          setShape(null);
          break;
        case 'r':
        case '2':
          setShape('rectangle');
          break;
        case 'd':
        case '3':
          setShape('diamond');
          break;
        case 'e':
        case '4':
          setShape('ellipse');
          break;
        case 't':
        case '5':
          setShape('triangle');
          break;
        case 'l':
        case '6':
          setShape('line');
          break;
        case 'a':
        case '7':
          setShape('arrow');
          break;
        case 'x':
          setShape('eraser');
          break;
        case 'n':
          setShape('text');
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const cancelText = () => {
    setTextPlacement(null);
    setTextValue('');
  };

  const commitText = () => {
    if (!textPlacement || !textValue.trim()) {
      cancelText();
      return;
    }
    gameRef.current?.addText(textValue, textPlacement.x, textPlacement.y);
    cancelText();
  };

  const handleCollaborate = async () => {
    const defaultName = localStorage.getItem('displayName') || 'Guest';
    const displayName = window.prompt('Name shown to collaborators', defaultName);
    if (!displayName?.trim()) return;

    try {
      await startGuestSession(displayName);
      await gameRef.current?.flushPendingWrites();
      const drawings = await getAllDrawings(projectId);
      const response = await api.post('/room/create-room', {
        name: projectName.slice(0, 20) || 'Untitled',
        shapes: drawings.map((drawing) => drawing.elements),
      });
      const roomId = response.data.data.id;
      router.push(`/canvas/${roomId}?projectId=${encodeURIComponent(projectId)}`);
    } catch (error) {
      console.error('Failed to start collaboration', error);
      window.alert('Could not start collaboration. Check that the backend is running and try again.');
    }
  };

  const handleClearCanvas = async () => {
    await deleteAllDrawings(projectId);
    setShowConfirm(false);
  };

  return (
    <main className="fixed inset-0 overflow-hidden bg-[#171613]">
      <canvas
        ref={canvasRef}
        className="absolute inset-0 block h-full w-full touch-none bg-[#171613]"
        aria-label="Drawing canvas"
      />
      <DrawingControls
        shape={shape}
        onShapeChange={setShape}
        color={color}
        onColorChange={setColor}
        strokeWidth={strokeWidth}
        strokeStyle={strokeStyle}
        edgeType={edgeType}
        onStrokeWidthChange={setStrokeWidth}
        onStrokeStyleChange={setStrokeStyle}
        onEdgeChange={setEdgeType}
        onUndo={() => gameRef.current?.undo()}
        onRedo={() => gameRef.current?.redo()}
        onBack={() => router.push('/workspace')}
        onClear={() => setShowConfirm(true)}
        onCollaborate={handleCollaborate}
        title={projectName}
        mode="private"
      />

      {textPlacement && (
        <div
          className="fixed z-50 w-72 max-w-[calc(100vw-1.5rem)] rounded-xl border border-neutral-700 bg-neutral-900 p-2 shadow-2xl shadow-black/40"
          style={{ left: textPlacement.x, top: textPlacement.y }}
        >
          <textarea
            ref={textInputRef}
            value={textValue}
            onChange={(event) => setTextValue(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.shiftKey) {
                event.preventDefault();
                commitText();
              } else if (event.key === 'Escape') {
                event.preventDefault();
                cancelText();
              }
            }}
            rows={3}
            placeholder="Write something…"
            aria-label="Text to add to canvas"
            className="w-full resize-y bg-transparent px-2 py-1.5 text-base outline-none placeholder:text-neutral-500"
            style={{ color }}
          />
          <div className="flex items-center justify-between border-t border-neutral-800 pt-2">
            <span className="text-[10px] text-neutral-500">Enter to add · Shift + Enter for a new line</span>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={cancelText}
                className="rounded-lg px-2.5 py-1.5 text-xs text-neutral-400 hover:bg-neutral-800 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={commitText}
                className="rounded-lg bg-[#dfc76a] px-2.5 py-1.5 text-xs font-semibold text-[#171613] hover:bg-[#ead47e]"
              >
                Add text
              </button>
            </div>
          </div>
        </div>
      )}

      <Warning
        isOpen={showConfirm}
        title="Clear this canvas?"
        message="This will remove every shape from this project. This action cannot be undone."
        onConfirm={handleClearCanvas}
        onCancel={() => setShowConfirm(false)}
        confirmLabel="Clear canvas"
        isDangerous
      />
    </main>
  );
}
