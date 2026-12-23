'use client';
import { getWsUrl } from '@/config';
import { getToken } from '@/utils/token';
import { useCallback, useEffect, useRef, useState } from 'react';

export type SocketMessage = {
  type: string;
  [key: string]: unknown;
};

export type Listener = (data: SocketMessage) => void;

export const useWebSocket = (enabled = true) => {
  const [status, setStatus] = useState<'connecting' | 'open' | 'closed'>('connecting');
  const [socket, setSocket] = useState<WebSocket | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const listnerRef = useRef<Map<string, Set<Listener>>>(new Map());
  const token = getToken();

  const connect = useCallback(() => {
    if (!enabled || !token) return null;
    const ws = new WebSocket(getWsUrl());
    wsRef.current = ws;

    ws.onopen = () => {
      setStatus('open');
      setSocket(ws);
      ws.send(JSON.stringify({ type: 'auth', token }));
    };

    ws.onmessage = (event) => {
      try {
        const response = JSON.parse(event.data) as SocketMessage;
        if (response.type === 'error') {
          console.warn(response.message);
          return;
        }
        listnerRef.current.get(response.type)?.forEach((fn) => fn(response));
      } catch (error) {
        console.error('Invalid websocket message', error);
      }
    };

    ws.onclose = () => {
      setStatus('closed');
      setSocket(null);
      if (wsRef.current === ws) wsRef.current = null;
    };

    return ws;
  }, [enabled, token]);

  useEffect(() => {
    if (!enabled || !token) {
      const timer = window.setTimeout(() => {
        setStatus('closed');
        setSocket(null);
      }, 0);
      return () => window.clearTimeout(timer);
    }

    const ws = connect();
    const timer = window.setTimeout(() => setStatus('connecting'), 0);
    return () => {
      window.clearTimeout(timer);
      ws?.close();
      if (wsRef.current === ws) wsRef.current = null;
    };
  }, [connect, enabled, token]);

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

  return { socket, status, sendMessage, subscribe };
};
