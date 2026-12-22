import { Shapes } from '@/draw/types';
import Dexie, { type Table } from 'dexie';

export interface Drawing {
  id: string;
  projectId: string;
  name: string;
  elements: Shapes;
  appState: Record<string, unknown>;
  createdAt: number;
  updatedAt: number;
}

export interface Project {
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
}

export interface Setting {
  key: string;
  value: unknown;
}

class ExcalidrawDB extends Dexie {
  drawings!: Table<Drawing, string>;
  settings!: Table<Setting, string>;

  constructor() {
    super('DravoDB');

    this.version(1).stores({
      drawings: 'id, name, createdAt, updatedAt',
      settings: 'key',
    });

    // Preserve drawings created by older versions by collecting them in one
    // starter project instead of leaving them outside the workspace.
    this.version(2)
      .stores({
        drawings: 'id, name, projectId, createdAt, updatedAt',
        settings: 'key',
      })
      .upgrade(async (transaction) => {
        const drawings = transaction.table('drawings');
        const existing = await drawings.toArray();
        if (!existing.length) return;

        const now = Date.now();
        await transaction.table('settings').put({
          key: 'projects',
          value: [
            {
              id: 'legacy-project',
              name: 'My first project',
              createdAt: now,
              updatedAt: now,
            },
          ],
        });
        await Promise.all(
          existing.map((drawing: { id: string }) =>
            drawings.update(drawing.id, { projectId: 'legacy-project' }),
          ),
        );
      });
  }
}

export const db = new ExcalidrawDB();
