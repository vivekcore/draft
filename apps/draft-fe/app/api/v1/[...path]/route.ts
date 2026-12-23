import type { NextRequest } from 'next/server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

type RouteContext = {
  params: Promise<{ path: string[] }>;
};

const HOP_BY_HOP_REQUEST_HEADERS = [
  'connection',
  'content-length',
  'host',
  'transfer-encoding',
];

const HOP_BY_HOP_RESPONSE_HEADERS = [
  'connection',
  'content-encoding',
  'content-length',
  'transfer-encoding',
];

async function proxyToBackend(request: NextRequest, context: RouteContext) {
  const backendUrl = process.env.HTTP_BACKEND_URL?.trim();
  if (!backendUrl) {
    return Response.json(
      { error: 'HTTP_BACKEND_URL is not configured.' },
      { status: 503 },
    );
  }

  const { path } = await context.params;
  const encodedPath = path.map((segment) => encodeURIComponent(segment)).join('/');
  const target = new URL(
    `/api/v1/${encodedPath}`,
    backendUrl.endsWith('/') ? backendUrl : `${backendUrl}/`,
  );
  target.search = request.nextUrl.search;

  const headers = new Headers(request.headers);
  for (const header of HOP_BY_HOP_REQUEST_HEADERS) {
    headers.delete(header);
  }

  const hasBody = request.method !== 'GET' && request.method !== 'HEAD';
  const body = hasBody ? await request.arrayBuffer() : undefined;

  let upstream: Response;
  try {
    upstream = await fetch(target, {
      method: request.method,
      headers,
      body,
      redirect: 'manual',
      cache: 'no-store',
    });
  } catch (error) {
    console.error('HTTP backend proxy error:', error);
    return Response.json(
      { error: 'HTTP backend is unavailable.' },
      { status: 502 },
    );
  }

  const responseHeaders = new Headers(upstream.headers);
  for (const header of HOP_BY_HOP_RESPONSE_HEADERS) {
    responseHeaders.delete(header);
  }

  return new Response(upstream.body, {
    status: upstream.status,
    statusText: upstream.statusText,
    headers: responseHeaders,
  });
}

export const GET = proxyToBackend;
export const POST = proxyToBackend;
export const PUT = proxyToBackend;
export const PATCH = proxyToBackend;
export const DELETE = proxyToBackend;
export const OPTIONS = proxyToBackend;
export const HEAD = proxyToBackend;
