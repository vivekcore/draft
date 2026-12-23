'use client';

import { api } from '@/lib/axios';
import { startGuestSession } from '@/utils/guest-session';
import { ArrowLeft, ArrowRight, DoorOpen } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';

const Page = () => {
  const router = useRouter();
  const [error, setError] = useState('');

  const { register, handleSubmit } = useForm<{ roomId: string }>();
  const onSubmit = async (data: { roomId: string }) => {
    setError('');
    const displayName = window.prompt(
      'Choose the name collaborators will see',
      localStorage.getItem('displayName') || 'Guest',
    );
    if (!displayName?.trim()) return;

    try {
      await startGuestSession(displayName);
      const input = data.roomId.trim();
      const resolvedRoomId = input.match(/(?:canvas\/)?(\d+)(?:\?.*)?$/)?.[1] || input;
      const response = await api.get(`/room/find/${resolvedRoomId}`);
      if (response.data.data) router.push(`/canvas/${resolvedRoomId}`);
      else setError('Room not found or collaboration has ended.');
    } catch (requestError) {
      console.error(requestError);
      setError('Could not join this room. Check the room ID and try again.');
    }
  };

  return (
    <div className="pixel-page flex flex-1 items-center justify-center px-5 py-8">
      <main className="w-full max-w-2xl">
        <form onSubmit={handleSubmit(onSubmit)} className="pixel-panel-strong space-y-6 p-5 sm:p-7">
          <button type="button" onClick={() => router.push('/room')} className="pixel-button px-3 py-2 text-xs">
            <ArrowLeft className="h-4 w-4" /> Rooms
          </button>
          <div>
            <p className="pixel-kicker inline-flex items-center gap-2">
              <DoorOpen className="h-4 w-4" /> Existing board
            </p>
            <h1 className="pixel-title mt-4 text-3xl font-black uppercase text-[var(--pixel-yellow)] sm:text-5xl">Join room</h1>
            <p className="mt-3 text-sm leading-6 text-[var(--pixel-muted)]">
              Paste a room ID or invite link to join the live canvas and chat.
            </p>
          </div>
          <div className="space-y-2">
            <label className="pixel-label" htmlFor="roomId">Room ID</label>
            <input className="pixel-input px-4 py-3" type="text" {...register('roomId', { required: true })} id="roomId" />
          </div>
          {error && <p className="text-sm text-rose-300">{error}</p>}
          <button type="submit" className="pixel-button pixel-button-primary w-full px-5 py-3">
            Join <ArrowRight className="h-4 w-4" />
          </button>
        </form>
      </main>
    </div>
  );
};

export default Page;
