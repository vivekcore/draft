import { Shapes } from '@/draw/types';
import { db, type Drawing, type Project } from './db';

const PROJECTS_KEY = 'projects';
const DEFAULT_PROJECT_ID = 'default-project';

async function readProjects(): Promise<Project[]> {
  const setting = await db.settings.get(PROJECTS_KEY);
  return Array.isArray(setting?.value) ? (setting.value as Project[]) : [];
}

async function writeProjects(projects: Project[]) {
  await db.settings.put({ key: PROJECTS_KEY, value: projects });
}

async function touchProject(projectId: string) {
  const projects = await readProjects();
  if (!projects.some((project) => project.id === projectId)) return;
  const updatedAt = Date.now();
  await writeProjects(
    projects.map((project) =>
      project.id === projectId ? { ...project, updatedAt } : project,
    ),
  );
}

export async function getAllProjects(): Promise<Project[]> {
  let projects = await readProjects();
  if (projects.length) return projects.sort((a, b) => b.updatedAt - a.updatedAt);

  const now = Date.now();
  const legacyDrawings = await db.drawings.toArray();
  const legacyProjectId = legacyDrawings[0]?.projectId || DEFAULT_PROJECT_ID;
  const project: Project = {
    id: legacyProjectId,
    name: legacyProjectId === 'legacy-project' ? 'My first project' : 'Untitled project',
    createdAt: now,
    updatedAt: now,
  };
  projects = [project];
  await writeProjects(projects);
  return projects;
}

export async function createProject(name: string): Promise<Project> {
  const trimmedName = name.trim().slice(0, 40) || 'Untitled project';
  const now = Date.now();
  const project: Project = {
    id: crypto.randomUUID(),
    name: trimmedName,
    createdAt: now,
    updatedAt: now,
  };
  const projects = await getAllProjects();
  await writeProjects([project, ...projects]);
  return project;
}

export async function renameProject(projectId: string, name: string): Promise<void> {
  const trimmedName = name.trim().slice(0, 40);
  if (!trimmedName) throw new Error('Project name cannot be empty');
  const projects = await getAllProjects();
  await writeProjects(
    projects.map((project) =>
      project.id === projectId
        ? { ...project, name: trimmedName, updatedAt: Date.now() }
        : project,
    ),
  );
}

export async function deleteProject(projectId: string): Promise<void> {
  await db.transaction('rw', db.drawings, db.settings, async () => {
    await db.drawings.where('projectId').equals(projectId).delete();
    const projects = await getAllProjects();
    const remaining = projects.filter((project) => project.id !== projectId);
    if (remaining.length) {
      await writeProjects(remaining);
    } else {
      const now = Date.now();
      await writeProjects([
        {
          id: DEFAULT_PROJECT_ID,
          name: 'Untitled project',
          createdAt: now,
          updatedAt: now,
        },
      ]);
    }
  });
}

export async function createDrawing(data: Shapes, projectId = DEFAULT_PROJECT_ID) {
  const now = Date.now();
  const drawing: Drawing = {
    id: crypto.randomUUID(),
    projectId,
    name: 'Untitled Drawing',
    elements: data,
    appState: {},
    createdAt: now,
    updatedAt: now,
  };
  await db.drawings.add(drawing);
  await touchProject(projectId);
  return drawing;
}

export async function getDrawing(id: string) {
  return db.drawings.get(id);
}

export async function getAllDrawings(projectId?: string) {
  const rows = await db.drawings.orderBy('updatedAt').reverse().toArray();
  return projectId ? rows.filter((drawing) => drawing.projectId === projectId) : rows;
}

export async function saveDrawing(drawing: Drawing) {
  await db.drawings.put({ ...drawing, updatedAt: Date.now() });
}

export async function updateShape(shape: Shapes, projectId?: string) {
  await db.drawings
    .filter(
      (drawing) =>
        drawing.elements.id === shape.id &&
        (!projectId || drawing.projectId === projectId),
    )
    .modify({ elements: shape, updatedAt: Date.now() });
  if (projectId) await touchProject(projectId);
}

export async function deleteDrawing(id: string) {
  await db.drawings.delete(id);
}

// Shape IDs live inside Drawing.elements; they are not the Dexie row IDs.
export async function deleteShape(shapeId: string, projectId?: string) {
  await db.drawings
    .filter(
      (drawing) =>
        drawing.elements.id === shapeId &&
        (!projectId || drawing.projectId === projectId),
    )
    .delete();
  if (projectId) await touchProject(projectId);
}

export async function deleteAllDrawings(projectId?: string) {
  if (projectId) {
    await db.drawings.where('projectId').equals(projectId).delete();
    await touchProject(projectId);
  } else {
    await db.drawings.clear();
  }
}

export async function replaceProjectDrawings(
  projectId: string,
  shapes: Shapes[],
): Promise<void> {
  await db.transaction('rw', db.drawings, db.settings, async () => {
    await db.drawings.where('projectId').equals(projectId).delete();
    const now = Date.now();
    if (!shapes.length) return;
    await db.drawings.bulkAdd(
      shapes.map((shape) => ({
        id: crypto.randomUUID(),
        projectId,
        name: 'Untitled Drawing',
        elements: shape,
        appState: {},
        createdAt: now,
        updatedAt: now,
      })),
    );
    await touchProject(projectId);
  });
}
