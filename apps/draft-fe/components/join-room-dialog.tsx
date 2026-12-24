'use client';

import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { DoorOpen, X } from 'lucide-react';
import { api } from '@/lib/axios';
import { startGuestSession } from '@/utils/guest-session';

interface JoinRoomDialogProps {
  onClose: () => void;
}

export function parseRoomCode(value: string): string | null {
  const input = value.trim();
  if (!input) return null;
  if (/^\d+$/.test(input)) return input;
  const match = input.match(/(?:^|\/)canvas\/(\d+)(?:[/?#]|$)/i);
  return match?.[1] ?? null;
}

export default function JoinRoomDialog({ onClose }: JoinRoomDialogProps) {
  const router = useRouter();
  const [invite, setInvite] = useState('');
  const [displayName, setDisplayName] = useState(() =>
    typeof window === 'undefined'
      ? 'Guest'
      : localStorage.getItem('displayName') || 'Guest',
  );
  const [error, setError] = useState('');
  const [joining, setJoining] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => inputRef.current?.focus());
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (joining) return;
    setError('');

    const roomCode = parseRoomCode(invite);
    if (!roomCode) {
      setError('Paste a valid invite link or room code to join.');
      return;
    }
    if (displayName.trim().length < 2) {
      setError('Enter a name with at least 2 characters.');
      return;
    }

    setJoining(true);
    try {
      await startGuestSession(displayName);
    } catch (sessionError) {
      console.error('Failed to start guest session', sessionError);
      setError(
        sessionError instanceof Error
          ? sessionError.message
          : 'Could not start a guest session. Please try again.',
      );
      setJoining(false);
      return;
    }

    try {
      const response = await api.get(`/room/find/${roomCode}`);
      if (!response.data.data) {
        setError('Room not found or collaboration has ended.');
        setJoining(false);
        return;
      }
      onClose();
      router.push(`/canvas/${roomCode}`);
    } catch (requestError) {
      console.error('Failed to join room', requestError);
      setError(
        'Could not join this room. Check the invite link or room code and try again.',
      );
      setJoining(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4 py-6">
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
        role="presentation"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="join-room-title"
        className="relative w-full max-w-md rounded-2xl border border-[#37352e] bg-[#201f1b] p-5 text-[#f4f0e8] shadow-2xl shadow-black/50 sm:p-6"
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-lg text-[#aaa497] transition-colors hover:bg-[#292721] hover:text-white"
          aria-label="Close join room dialog"
        >
          <X className="h-4 w-4" />
        </button>

        <span className="grid h-11 w-11 place-items-center rounded-xl bg-[#dfc76a]/10 text-[#dfc76a]">
          <DoorOpen className="h-5 w-5" />
        </span>
        <h2
          id="join-room-title"
          className="mt-4 text-2xl font-semibold tracking-tight"
        >
          Join a room
        </h2>
        <p className="mt-2 text-sm leading-6 text-[#aaa497]">
          Paste the full invite link or just the room code to jump into a live
          canvas.
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="join-room-invite"
              className="block text-xs font-semibold text-[#c4c0b7]"
            >
              Invite link or room code
            </label>
            <input
              ref={inputRef}
              id="join-room-invite"
              value={invite}
              onChange={(event) => setInvite(event.target.value)}
              placeholder="https://…/canvas/123456 or 123456"
              autoComplete="off"
              spellCheck={false}
              className="mt-2 w-full rounded-xl border border-[#454238] bg-[#292721] px-4 py-3 text-sm text-white outline-none placeholder:text-[#827d72] focus:border-[#dfc76a]"
            />
          </div>
          <div>
            <label
              htmlFor="join-room-name"
              className="block text-xs font-semibold text-[#c4c0b7]"
            >
              Your display name
            </label>
            <input
              id="join-room-name"
              value={displayName}
              onChange={(event) => setDisplayName(event.target.value)}
              minLength={2}
              maxLength={24}
              required
              placeholder="e.g. Vivek"
              className="mt-2 w-full rounded-xl border border-[#454238] bg-[#292721] px-4 py-3 text-sm text-white outline-none placeholder:text-[#827d72] focus:border-[#dfc76a]"
            />
          </div>
          {error && (
            <p
              role="alert"
              className="rounded-xl border border-rose-400/30 bg-rose-400/10 px-3 py-2 text-xs text-rose-200"
            >
              {error}
            </p>
          )}
          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[#454238] px-4 py-2.5 text-sm font-medium text-[#c4c0b7] transition-colors hover:bg-[#292721]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={joining}
              className="inline-flex items-center gap-2 rounded-xl bg-[#dfc76a] px-4 py-2.5 text-sm font-semibold text-[#171613] transition-colors hover:bg-[#ecd981] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {joining ? 'Joining…' : 'Join room'}
              {!joining && <DoorOpen className="h-4 w-4" />}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
