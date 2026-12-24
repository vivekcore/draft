'use client';
import { getWsUrl } from '@/config';
import { getToken } from '@/utils/token';
import { useCallback, useEffect, useRef, useState } from 'react';

export type SocketMessage = {
  type: string;
  [key: string]: unknown;
};

export type Listener = (data: SocketMessage) => void;

const CONNECT_TIMEOUT_MS = 20_000;
const MAX_RECONNECT_DELAY_MS = 8_000;

export const useWebSocket = (enabled = true, wsUrl?: string) => {
  const [status, setStatus] = useState<'connecting' | 'open' | 'closed'>('connecting');
  const [socket, setSocket] = useState<WebSocket | null>(null);
  const [error, setError] = useState('');
  const [retryKey, setRetryKey] = useState(0);
  const wsRef = useRef<WebSocket | null>(null);
  const listnerRef = useRef<Map<string, Set<Listener>>>(new Map());
  const token = getToken();

  const reconnect = useCallback(() => {
    setError('');
    setStatus('connecting');
    setRetryKey((key) => key + 1);
  }, []);

  useEffect(() => {
    if (!enabled || !token) {
      const timer = window.setTimeout(() => {
        setStatus('closed');
        setSocket(null);
        setError('');
      }, 0);
      return () => window.clearTimeout(timer);
    }

    let disposed = false;
    let shouldReconnect = true;
    let attempt = 0;
    let reconnectTimer: number | undefined;
    let currentWs: WebSocket | null = null;

    const scheduleReconnect = () => {
      if (disposed || !shouldReconnect || reconnectTimer) return;
      const delay = Math.min(1000 * 2 ** Math.min(attempt, 3), MAX_RECONNECT_DELAY_MS);
      attempt += 1;
      reconnectTimer = window.setTimeout(() => {
        reconnectTimer = undefined;
        connectSocket();
      }, delay);
    };

    const connectSocket = () => {
      if (disposed) return;

      let ws: WebSocket;
      try {
        ws = new WebSocket(getWsUrl(wsUrl));
      } catch (connectError) {
        console.error('Invalid WebSocket URL', connectError);
        setStatus('closed');
        setError(
          'Invalid collaboration server URL. Check the WS_BACKEND_URL or NEXT_PUBLIC_WS_URL configuration.',
        );
        return;
      }

      currentWs = ws;
      wsRef.current = ws;

      const timeout = window.setTimeout(() => {
        if (ws.readyState === WebSocket.CONNECTING) {
          try {
            ws.close();
          } catch {
            // Ignore close errors while still connecting.
          }
        }
      }, CONNECT_TIMEOUT_MS);

      ws.onopen = () => {
        if (disposed) {
          ws.close();
          return;
        }
        window.clearTimeout(timeout);
        attempt = 0;
        setError('');
        setStatus('open');
        setSocket(ws);
        ws.send(JSON.stringify({ type: 'auth', token }));
      };

      ws.onmessage = (event) => {
        try {
          const response = JSON.parse(event.data) as SocketMessage;
          if (response.type === 'error') {
            const message =
              typeof response.message === 'string'
                ? response.message
                : 'Collaboration server error';
            console.warn(message);
            setError(message);
            if (/auth/i.test(message)) {
              shouldReconnect = false;
              setStatus('closed');
              try {
                ws.close(4001, 'Authentication failed');
              } catch {
                // Ignore close errors.
              }
            }
            return;
          }
          listnerRef.current.get(response.type)?.forEach((fn) => fn(response));
        } catch (parseError) {
          console.error('Invalid websocket message', parseError);
        }
      };

      ws.onerror = () => {
        if (!disposed) {
          setError('Could not reach the live collaboration server.');
        }
      };

      ws.onclose = () => {
        window.clearTimeout(timeout);
        if (wsRef.current === ws) wsRef.current = null;
        if (disposed) return;
        setSocket(null);
        if (!shouldReconnect) {
          setStatus('closed');
          return;
        }
        setStatus('connecting');
        scheduleReconnect();
      };
    };

    const connectTimer = window.setTimeout(connectSocket, 0);

    return () => {
      disposed = true;
      window.clearTimeout(connectTimer);
      if (reconnectTimer) window.clearTimeout(reconnectTimer);
      if (currentWs) {
        currentWs.onopen = null;
        currentWs.onmessage = null;
        currentWs.onerror = null;
        currentWs.onclose = null;
        try {
          currentWs.close();
        } catch {
          // Ignore close errors during cleanup.
        }
      }
      if (wsRef.current === currentWs) wsRef.current = null;
    };
  }, [enabled, token, wsUrl, retryKey]);

  const sendMessage = useCallback((data: string) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(data);
    } else {
      console.warn('WebSocket is not open. Message not sent:', data);
    }
  }, []);

  const subscribe = useCallback((topic: string, fn: Listener) => {
    if (!listnerRef.current.has(topic)) listnerRef.current.set(topic, new Set());
    listnerRef.current.get(topic)!.add(fn);
    return () => listnerRef.current.get(topic)?.delete(fn);
  }, []);

  return { socket, status, error, reconnect, sendMessage, subscribe };
};
