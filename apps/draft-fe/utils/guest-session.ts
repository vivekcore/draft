import { api } from '@/lib/axios';

export interface GuestSession {
  userId: string;
  displayName: string;
}

export async function startGuestSession(displayName: string): Promise<GuestSession> {
  const name = displayName.trim().replace(/\s+/g, ' ').slice(0, 24);
  if (name.length < 2) throw new Error('Enter a name with at least 2 characters');

  const response = await api.post('/auth/guest', { name });
  const data = response.data.data;
  localStorage.setItem('token', data.token);
  localStorage.setItem('userId', data.user.id);
  localStorage.setItem('displayName', data.user.name);
  return { userId: data.user.id, displayName: data.user.name };
}
