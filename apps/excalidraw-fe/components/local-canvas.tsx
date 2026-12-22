'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { LocalGame } from '@/draw/local-draw';
import { TEdgeType, TStrokeStyle, type Tshape } from '@/draw/types';
import DrawingControls from './drawing-controls';
import { deleteAllDrawings } from '@/db/drawing-storage';
import Warning from './warning';

export default function LocalCanvas() {
  const [color, setColor] = useState('#dfc76a');
  const [shape, setShape] = useState<Tshape>(null);
  const [strokeWidth, setStrokeWidth] = useState(2);
  const [strokeStyle, setStrokeStyle] = useState<TStrokeStyle>('Solid');
  const [edgeType, setEdgeType] = useState<TEdgeType>('round');
  const shapeRef = useRef<Tshape>(null);
  const colorRef = useRef(color);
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
    if (!canvasRef.current) return;
    const game = new LocalGame(
      canvasRef.current,
      colorRef,
      strokeWidthRef,
      strokeStyleRef,
      edgeTypeRef,
      shapeRef,
      () => setShape(null),
    );
    gameRef.current = game;
    return () => game.destroy();
  }, [showConfirm]);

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
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleClearCanvas = async () => {
    await deleteAllDrawings();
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
        onUndo={() => {
          gameRef.current?.undo();
        }}
        onRedo={() => {
          gameRef.current?.redo();
        }}
        onBack={() => router.push('/')}
        onClear={() => setShowConfirm(true)}
        title="Untitled sketch"
        mode="private"
      />

      <Warning
        isOpen={showConfirm}
        title="Clear this canvas?"
        message="This will remove every shape from the shared room. This action cannot be undone."
        onConfirm={handleClearCanvas}
        onCancel={() => setShowConfirm(false)}
        confirmLabel="Clear canvas"
        isDangerous
      />
    </main>
  );
}
