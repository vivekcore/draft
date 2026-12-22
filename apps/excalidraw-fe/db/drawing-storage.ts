import { Shapes } from '@/draw/types';
import { db, type Drawing } from './db';

export async function createDrawing(data: Shapes) {
  const now = Date.now();

  const drawing: Drawing = {
    id: crypto.randomUUID(),
    name: 'Untitled Drawing',
    elements: data,
    appState: {},
    createdAt: now,
    updatedAt: now,
  };

  await db.drawings.add(drawing);

  return drawing;
}

export async function getDrawing(id: string) {
  return db.drawings.get(id);
}

export async function getAllDrawings() {
  return db.drawings.orderBy('updatedAt').reverse().toArray();
}

export async function saveDrawing(drawing: Drawing) {
  await db.drawings.put({
    ...drawing,
    updatedAt: Date.now(),
  });
}

export async function updateShape(shape: Shapes) {
  await db.drawings
    .filter((d) => d.elements.id === shape.id)
    .modify({ elements: shape, updatedAt: Date.now() });
}

export async function deleteDrawing(id: string) {
  await db.drawings.delete(id);
}

// Shape IDs live inside Drawing.elements; they are not the Dexie row IDs.
export async function deleteShape(shapeId: string) {
  await db.drawings
    .filter((drawing) => drawing.elements.id === shapeId)
    .delete();
}

export async function deleteAllDrawings() {
  await db.drawings.clear();
}