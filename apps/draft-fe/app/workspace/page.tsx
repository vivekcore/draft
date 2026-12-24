'use client';

import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, FolderPlus, Pencil, Plus, Share2, Trash2 } from 'lucide-react';
import JoinRoomDialog from '@/components/join-room-dialog';
import {
  createProject,
  deleteProject,
  getAllProjects,
  renameProject,
} from '@/db/drawing-storage';
import type { Project } from '@/db/db';

export default function WorkspacePage() {
  const router = useRouter();
  const [projects, setProjects] = useState<Project[]>([]);
  const [newName, setNewName] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [joinOpen, setJoinOpen] = useState(false);
  const closeJoin = useCallback(() => setJoinOpen(false), []);

  const refreshProjects = async () => {
    setProjects(await getAllProjects());
    setLoading(false);
  };

  useEffect(() => {
    let active = true;
    void getAllProjects().then((projects) => {
      if (!active) return;
      setProjects(projects);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const handleCreate = async (event: FormEvent) => {
    event.preventDefault();
    if (!newName.trim() || saving) return;
    setSaving(true);
    try {
      const project = await createProject(newName);
      setNewName('');
      router.push(`/draw?projectId=${project.id}`);
    } finally {
      setSaving(false);
    }
  };

  const handleRename = async (project: Project) => {
    const name = window.prompt('Rename project', project.name);
    if (!name?.trim() || name.trim() === project.name) return;
    await renameProject(project.id, name);
    await refreshProjects();
  };

  const handleDelete = async (project: Project) => {
    if (!window.confirm(`Delete "${project.name}" and all drawings in it?`)) return;
    await deleteProject(project.id);
    await refreshProjects();
  };

  return (
    <main className="min-h-screen bg-[#171613] px-4 py-8 text-[#f4f0e8] sm:px-8">
      <div className="mx-auto max-w-5xl">
        <header className="mb-8 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => router.push('/')}
            className="inline-flex items-center gap-2 rounded-xl border border-[#454238] px-3 py-2 text-sm text-[#c4c0b7] hover:bg-[#292721]"
          >
            <ArrowLeft className="h-4 w-4" /> Home
          </button>
          <button
            type="button"
            onClick={() => setJoinOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl border border-[#454238] px-3 py-2 text-sm font-medium text-[#dfc76a] hover:bg-[#292721]"
          >
            <Share2 className="h-4 w-4" /> Collaboration
          </button>
        </header>

        <section className="mb-8">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#dfc76a]">Local workspace</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Your projects</h1>
          <p className="mt-3 max-w-xl text-sm leading-6 text-[#aaa497]">
            Your projects are stored privately in this browser. Open a project to keep drawing, or start a live collaboration from its canvas.
          </p>
        </section>

        <form onSubmit={handleCreate} className="mb-8 flex flex-col gap-2 rounded-2xl border border-[#37352e] bg-[#201f1b] p-3 sm:flex-row">
          <input
            value={newName}
            onChange={(event) => setNewName(event.target.value)}
            placeholder="Name your new project"
            maxLength={40}
            className="min-w-0 flex-1 rounded-xl border border-[#454238] bg-[#292721] px-4 py-3 text-sm text-white outline-none placeholder:text-[#827d72] focus:border-[#dfc76a]"
            aria-label="New project name"
          />
          <button
            type="submit"
            disabled={!newName.trim() || saving}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#dfc76a] px-5 py-3 text-sm font-semibold text-[#171613] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <FolderPlus className="h-4 w-4" /> New project
          </button>
        </form>

        {loading ? (
          <p className="py-12 text-center text-sm text-[#aaa497]">Loading projects…</p>
        ) : projects.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#454238] p-10 text-center">
            <FolderPlus className="mx-auto h-8 w-8 text-[#dfc76a]" />
            <p className="mt-3 text-sm text-[#aaa497]">Create a project to start sketching.</p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {projects.map((project) => (
              <article key={project.id} className="rounded-2xl border border-[#37352e] bg-[#201f1b] p-5 transition-colors hover:border-[#595342]">
                <div className="mb-6 flex items-start justify-between gap-3">
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#dfc76a]/10 text-[#dfc76a]">
                    <FolderPlus className="h-5 w-5" />
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => void handleRename(project)}
                      className="grid h-8 w-8 place-items-center rounded-lg text-[#aaa497] hover:bg-[#292721] hover:text-white"
                      aria-label={`Rename ${project.name}`}
                      title="Rename"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(project)}
                      className="grid h-8 w-8 place-items-center rounded-lg text-[#aaa497] hover:bg-rose-400/10 hover:text-rose-300"
                      aria-label={`Delete ${project.name}`}
                      title="Delete"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                <h2 className="truncate text-base font-semibold">{project.name}</h2>
                <p className="mt-1 text-xs text-[#827d72]">
                  Updated {new Date(project.updatedAt).toLocaleDateString()}
                </p>
                <button
                  type="button"
                  onClick={() => router.push(`/draw?projectId=${project.id}`)}
                  className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#454238] bg-[#292721] px-4 py-2.5 text-sm font-semibold hover:border-[#dfc76a]/50 hover:text-[#dfc76a]"
                >
                  <Plus className="h-4 w-4" /> Open project
                </button>
              </article>
            ))}
          </div>
        )}
      </div>
      {joinOpen && <JoinRoomDialog onClose={closeJoin} />}
    </main>
  );
}
