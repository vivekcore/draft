'use client';

import { api } from '@/lib/axios';
import { startGuestSession } from '@/utils/guest-session';
import { ArrowLeft, ArrowRight, PlusSquare } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';

const Page = () => {
  const router = useRouter();
  const [error, setError] = useState('');

  const { register, handleSubmit } = useForm<{ name: string }>();
  const onSubmit = async (data: { name: string }) => {
    setError('');
    const displayName = window.prompt(
      'Choose the name collaborators will see',
      localStorage.getItem('displayName') || 'Guest',
    );
    if (!displayName?.trim()) return;

    try {
      await startGuestSession(displayName);
      const response = await api.post('/room/create-room', {
        name: data.name,
      });
      router.push(`/canvas/${response.data.data.id}`);
    } catch (requestError) {
      console.error(requestError);
      setError('Could not create the room. Please try again.');
    }
  };

  return (
    <div className="pixel-page flex flex-1 items-center justify-center px-5 py-8">
      <main className="w-full max-w-2xl">
        <form
          onSubmit={handleSubmit(onSubmit)}
          className="pixel-panel-strong space-y-6 p-5 sm:p-7"
        >
          <button type="button" onClick={() => router.push('/room')} className="pixel-button px-3 py-2 text-xs">
            <ArrowLeft className="h-4 w-4" /> Rooms
          </button>
          <div>
            <p className="pixel-kicker inline-flex items-center gap-2">
              <PlusSquare className="h-4 w-4" /> New board
            </p>
            <h1 className="pixel-title mt-4 text-3xl font-black uppercase text-(--pixel-yellow) sm:text-5xl">Create room</h1>
            <p className="mt-3 text-sm leading-6 text-(--pixel-muted)">
              Create a shared canvas and invite people with its room link.
            </p>
          </div>
          <div className="space-y-2">
            <label className="pixel-label" htmlFor="name">Room name</label>
            <input
              className="pixel-input px-4 py-3"
              {...register('name', { required: true, maxLength: 20 })}
              type="text"
              id="name"
              defaultValue="Untitled"
            />
          </div>
          {error && <p className="text-sm text-rose-300">{error}</p>}
          <button type="submit" className="pixel-button pixel-button-primary w-full px-5 py-3">
            Create <ArrowRight className="h-4 w-4" />
          </button>
        </form>
      </main>
    </div>
  );
};

export default Page;
