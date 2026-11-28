import { useCallback, useEffect, useRef, useState } from 'react';
import { WS_OWNER_URL } from '../config';

export type WsStatus = 'connecting' | 'connected' | 'disconnected';

interface UseLobsterChatSocketResult {
  wsStatus: WsStatus;
  /** Subscribe the live socket to a chat, if currently open */
  subscribe: (chatId: string) => void;
}

/**
 * Owner-UI WebSocket lifecycle for /ws/owner. Reconnects when the token or
 * selected chat changes (matching the previous page-level effect) and
 * re-subscribes to the selected chat on open. Incoming messages are routed
 * through the latest onMessage callback via a ref, so callers may pass an
 * unstable closure without triggering reconnects.
 */
export function useLobsterChatSocket(
  token: string | null,
  chatId: string | undefined,
  onMessage: (msg: Record<string, unknown>) => void
): UseLobsterChatSocketResult {
  const [wsStatus, setWsStatus] = useState<WsStatus>('disconnected');
  const wsRef = useRef<WebSocket | null>(null);
  const onMessageRef = useRef(onMessage);
  onMessageRef.current = onMessage;

  useEffect(() => {
    if (!token) return;

    const wsUrl = `${WS_OWNER_URL}?token=${token}`;
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onopen = () => {
      setWsStatus('connected');
      // Subscribe to selected chat if any
      if (chatId) {
        ws.send(JSON.stringify({ type: 'subscribe_chat', chat_id: chatId }));
      }
    };

    ws.onmessage = (event) => {
      try {
        onMessageRef.current(JSON.parse(event.data));
      } catch {
        // Ignore non-JSON messages
      }
    };

    ws.onclose = () => {
      setWsStatus('disconnected');
    };

    ws.onerror = () => {
      setWsStatus('disconnected');
    };

    return () => {
      ws.close();
    };
  }, [token, chatId]);

  const subscribe = useCallback((id: string) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'subscribe_chat', chat_id: id }));
    }
  }, []);

  return { wsStatus, subscribe };
}
