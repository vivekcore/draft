const trimTrailingSlash = (value: string) => value.replace(/\/+$/, '');

const isDevelopment = process.env.NODE_ENV === 'development';

export const BACKEND_URL = trimTrailingSlash(
  process.env.NEXT_PUBLIC_BACKEND_URL ||
    (isDevelopment ? 'http://localhost:8000/api/v1' : '/api/v1'),
);

function isLocalHostname(hostname: string): boolean {
  return (
    hostname === 'localhost' ||
    hostname === '127.0.0.1' ||
    hostname === '[::1]' ||
    hostname === '::1'
  );
}

function normalizeWsUrl(value: string): string {
  const trimmed = value.trim();
  const browserIsSecure =
    typeof window !== 'undefined' && window.location.protocol === 'https:';

  let candidate = trimmed;

  if (/^https?:\/\//i.test(candidate)) {
    candidate = candidate.replace(/^http/i, 'ws');
  } else if (candidate.startsWith('//')) {
    candidate = `${browserIsSecure ? 'wss:' : 'ws:'}${candidate}`;
  } else if (candidate.startsWith('/')) {
    if (typeof window === 'undefined') return candidate;
    candidate = `${browserIsSecure ? 'wss:' : 'ws:'}//${window.location.host}${candidate}`;
  } else if (!/^wss?:\/\//i.test(candidate)) {
    candidate = `${browserIsSecure ? 'wss:' : 'ws:'}//${candidate}`;
  }

  try {
    const parsed = new URL(candidate);
    if (
      parsed.protocol === 'ws:' &&
      browserIsSecure &&
      !isLocalHostname(parsed.hostname)
    ) {
      parsed.protocol = 'wss:';
    }
    return parsed.toString().replace(/\/$/, '');
  } catch {
    return candidate;
  }
}

export function getWsUrl(override?: string) {
  const configuredUrl = (override || process.env.NEXT_PUBLIC_WS_URL)?.trim();
  if (configuredUrl) return normalizeWsUrl(configuredUrl);

  if (typeof window !== 'undefined' && !isDevelopment) {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${protocol}//${window.location.host}/ws`;
  }

  return 'ws://localhost:8080';
}
