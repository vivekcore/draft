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
import { DEFAULT_DRAWING_COLOR } from '@/utils/colors';
import { DEFAULT_FONT_FAMILY } from '@/utils/fonts';

export default function LocalCanvas({ projectId }: { projectId: string }) {
  const [color, setColor] = useState(DEFAULT_DRAWING_COLOR);
  const [fontFamily, setFontFamily] = useState(DEFAULT_FONT_FAMILY);
  const [shape, setShape] = useState<Tshape>(null);
  const [strokeWidth, setStrokeWidth] = useState(2);
  const [strokeStyle, setStrokeStyle] = useState<TStrokeStyle>('Solid');
  const [edgeType, setEdgeType] = useState<TEdgeType>('round');
  const [projectName, setProjectName] = useState('Untitled project');
  const shapeRef = useRef<Tshape>(null);
  const colorRef = useRef(color);
  const fontFamilyRef = useRef(fontFamily);
  const strokeStyleRef = useRef(strokeStyle);
  const strokeWidthRef = useRef(strokeWidth);
  const edgeTypeRef = useRef(edgeType);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<LocalGame>(null);
  const router = useRouter();
  const [showConfirm, setShowConfirm] = useState(false);

  useEffect(() => {
    colorRef.current = color;
  }, [color]);

  useEffect(() => {
    fontFamilyRef.current = fontFamily;
  }, [fontFamily]);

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
    if (!canvasRef.current) return;
    const game = new LocalGame(
      canvasRef.current,
      colorRef,
      strokeWidthRef,
      strokeStyleRef,
      edgeTypeRef,
      shapeRef,
      () => setShape(null),
      projectId,
      undefined,
      { fontFamily: fontFamilyRef },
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
        fontFamily={fontFamily}
        onFontFamilyChange={setFontFamily}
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
