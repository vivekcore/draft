const trimTrailingSlash = (value: string) => value.replace(/\/+$/, '');

export const BACKEND_URL = trimTrailingSlash(
  process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8000/api/v1',
);

export const WS_URL =
  process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:8080';
