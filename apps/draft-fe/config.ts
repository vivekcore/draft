const trimTrailingSlash = (value: string) => value.replace(/\/+$/, '');

const isDevelopment = process.env.NODE_ENV === 'development';

export const BACKEND_URL = trimTrailingSlash(
  process.env.NEXT_PUBLIC_BACKEND_URL ||
    (isDevelopment ? 'http://localhost:8000/api/v1' : '/api/v1'),
);

export function getWsUrl() {
  const configuredUrl = process.env.NEXT_PUBLIC_WS_URL?.trim();
  if (configuredUrl) return configuredUrl;

  if (typeof window !== 'undefined' && !isDevelopment) {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${protocol}//${window.location.host}/ws`;
  }

  return 'ws://localhost:8080';
}
