'use client';

import { BACKEND_URL } from '@/config';
import type { Listener } from '@/hooks/useWebSocket';
import { api } from '@/lib/axios';
import { MessageSquare, Send, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';

interface ChatMessage {
  id?: string | number;
  userId: string;
  displayName: string;
  message: string;
}

const Chat = ({
  subscribe,
  sendMessage,
  roomId,
}: {
  subscribe: (topic: string, fn: Listener) => () => void;
  sendMessage: (data: string) => void;
  roomId: string;
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const isOpenRef = useRef(true);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isOpen, setIsOpen] = useState(true);
  const [unreadCount, setUnreadCount] = useState(0);
  const currentUserId =
    typeof window === 'undefined' ? '' : localStorage.getItem('userId') || '';
  const currentDisplayName =
    typeof window === 'undefined'
      ? 'Guest'
      : localStorage.getItem('displayName') || 'Guest';

  useEffect(() => {
    const fetchChats = async () => {
      try {
        const response = await api.get(`${BACKEND_URL}/room/chats/${roomId}`);
        const history = (response.data.data || []) as Array<{
          id: number;
          userId: string;
          message: string;
          user?: { name?: string };
        }>;
        setMessages(
          history.map((message) => ({
            id: message.id,
            userId: message.userId,
            displayName: message.user?.name || 'Guest',
            message: message.message,
          })),
        );
      } catch (error) {
        console.error('Failed to fetch chats', error);
      }
    };
    if (roomId) void fetchChats();
  }, [roomId]);

  useEffect(() => {
    return subscribe('chat', (data) => {
      const incomingUserId = String(data.userId || '');
      setMessages((previous) => [
        ...previous,
        {
          userId: incomingUserId,
          displayName: String(data.displayName || 'Guest'),
          message: String(data.message || ''),
        },
      ]);

      // Count only messages from other participants while the panel is closed.
      if (!isOpenRef.current && incomingUserId !== currentUserId) {
        setUnreadCount((count) => count + 1);
      }
    });
  }, [subscribe, currentUserId]);

  const toggleChat = () => {
    const nextOpen = !isOpenRef.current;
    isOpenRef.current = nextOpen;
    setIsOpen(nextOpen);
    if (nextOpen) setUnreadCount(0);
  };

  const handleMessage = (event: FormEvent) => {
    event.preventDefault();
    const message = inputRef.current?.value.trim();
    if (!message) return;

    sendMessage(JSON.stringify({ type: 'chat', message, roomId }));
    setMessages((previous) => [
      ...previous,
      { userId: currentUserId, displayName: currentDisplayName, message },
    ]);
    if (inputRef.current) inputRef.current.value = '';
  };

  return (
    <>
      {isOpen ? (
        <aside className="fixed bottom-[4.75rem] right-3 z-40 flex max-h-[42vh] w-[calc(100vw-1.5rem)] flex-col rounded-2xl border border-[#454238] bg-[#201f1b]/95 p-3 shadow-xl shadow-black/30 backdrop-blur transition-all duration-200 sm:bottom-6 sm:right-6 sm:max-h-[52vh] sm:w-80">
          <div className="mb-3 flex items-center justify-between border-b border-[#37352e] pb-3">
            <div className="flex items-center gap-2">
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-[#dfc76a]/10 text-[#dfc76a]">
                <MessageSquare className="h-4 w-4" />
              </span>
              <span className="text-sm font-semibold text-[#f4f0e8]">Live chat</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="max-w-28 truncate rounded-full bg-[#292721] px-2.5 py-1 font-mono text-[10px] text-[#aaa497]">
                #{roomId}
              </span>
              <button
                type="button"
                onClick={toggleChat}
                className="grid h-7 w-7 place-items-center rounded-lg text-[#aaa497] transition-colors hover:bg-[#292721] hover:text-white"
                aria-label="Close chat"
                title="Close chat"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="min-h-24 flex-1 space-y-2 overflow-y-auto pr-1">
            {messages.length === 0 ? (
              <p className="py-4 text-center text-xs text-[#827d72]">
                Say hello to your collaborators.
              </p>
            ) : (
              messages.map((item, index) => {
                const isMine = item.userId === currentUserId;
                return (
                  <div
                    key={item.id ?? `${item.userId}-${index}`}
                    className={`max-w-[92%] rounded-2xl px-3 py-2 ${isMine ? 'ml-auto rounded-br-md bg-[#dfc76a] text-[#171613]' : 'rounded-bl-md bg-[#292721] text-[#e2ded5]'}`}
                  >
                    <p className={`mb-1 text-[10px] font-semibold ${isMine ? 'text-[#51451b]' : 'text-[#dfc76a]'}`}>
                      {isMine ? 'You' : item.displayName}
                    </p>
                    <p className="whitespace-pre-wrap break-words text-sm leading-5">
                      {item.message}
                    </p>
                  </div>
                );
              })
            )}
          </div>

          <form
            onSubmit={handleMessage}
            className="mt-3 flex gap-2 border-t border-[#37352e] pt-3"
          >
            <input
              className="min-w-0 flex-1 rounded-xl border border-[#454238] bg-[#292721] px-3 py-2 text-sm text-[#f4f0e8] outline-none transition-colors placeholder:text-[#827d72] focus:border-[#dfc76a] focus:ring-4 focus:ring-[#dfc76a]/10"
              ref={inputRef}
              type="text"
              maxLength={2000}
              placeholder="Write a message..."
              aria-label="Chat message"
            />
            <button
              type="submit"
              className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#dfc76a] text-[#171613] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#ecd981] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#dfc76a]"
              aria-label="Send message"
              title="Send message"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </aside>
      ) : (
        <button
          type="button"
          onClick={toggleChat}
          className="fixed bottom-6 right-6 z-40 grid h-12 w-12 place-items-center rounded-full border border-[#5a5339] bg-[#dfc76a] text-[#171613] shadow-xl shadow-black/40 transition-transform hover:scale-105"
          aria-label={unreadCount > 0 ? `Open chat, ${unreadCount} unread messages` : 'Open chat'}
          title="Open chat"
        >
          <MessageSquare className="h-5 w-5" />
          {unreadCount > 0 && (
            <span className="absolute -right-1 -top-1 grid min-h-5 min-w-5 place-items-center rounded-full border-2 border-[#171613] bg-rose-500 px-1 text-[10px] font-bold leading-none text-white shadow-md">
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </button>
      )}
    </>
  );
};

export default Chat;
