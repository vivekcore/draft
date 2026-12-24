'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Crown, DoorOpen, Shield, UserRound, Users, X } from 'lucide-react';
import { LocalGame, type LocalDrawSync } from '@/draw/local-draw';
import type { Shapes, TEdgeType, TStrokeStyle, Tshape } from '@/draw/types';
import { useWebSocket } from '@/hooks/useWebSocket';
import { useCanvasShortcuts } from '@/hooks/useCanvasShortcuts';
import { api } from '@/lib/axios';
import { getToken } from '@/utils/token';
import { startGuestSession, type GuestSession } from '@/utils/guest-session';
import { DEFAULT_DRAWING_COLOR, getUserColor } from '@/utils/colors';
import { DEFAULT_FONT_FAMILY } from '@/utils/fonts';
import { createProject, replaceProjectDrawings } from '@/db/drawing-storage';
import DrawingControls from './drawing-controls';
import Chat from './chat';

interface RoomInfo {
  id: number;
  name: string | null;
  adminId: string;
}

interface Participant {
  userId: string;
  displayName: string;
  isAdmin: boolean;
}

export default function RoomCanvas({
  roomId,
  projectId,
  wsUrl,
}: {
  roomId: string;
  projectId?: string;
  wsUrl?: string;
}) {
  const router = useRouter();
  const [displayNameInput, setDisplayNameInput] = useState('');
  const [identity, setIdentity] = useState<GuestSession | null>(null);
  const [identityError, setIdentityError] = useState('');
  const [room, setRoom] = useState<RoomInfo | null>(null);
  const [initialShapes, setInitialShapes] = useState<Shapes[] | null>(null);
  const [roomError, setRoomError] = useState('');
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [peopleOpen, setPeopleOpen] = useState(true);
  const [joinCount, setJoinCount] = useState(0);
  const [joined, setJoined] = useState(false);
  const [copied, setCopied] = useState(false);
  const [color, setColor] = useState(DEFAULT_DRAWING_COLOR);
  const [fontFamily, setFontFamily] = useState(DEFAULT_FONT_FAMILY);
  const [strokeWidth, setStrokeWidth] = useState(2);
  const [strokeStyle, setStrokeStyle] = useState<TStrokeStyle>('Solid');
  const [edgeType, setEdgeType] = useState<TEdgeType>('round');
  const [shape, setShape] = useState<Tshape>(null);
  const [slowConnect, setSlowConnect] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<LocalGame>(null);
  const shapeRef = useRef<Tshape>(null);
  const colorRef = useRef(color);
  const fontFamilyRef = useRef(fontFamily);
  const strokeWidthRef = useRef(strokeWidth);
  const strokeStyleRef = useRef(strokeStyle);
  const edgeTypeRef = useRef(edgeType);
  const joinedRef = useRef(false);
  const endProjectRef = useRef<string | null>(null);
  const peopleOpenRef = useRef(true);
  const currentUserIdRef = useRef('');
  const seenParticipantsRef = useRef<Set<string> | null>(null);

  const {
    status,
    error: socketError,
    reconnect,
    sendMessage,
    subscribe,
  } = useWebSocket(Boolean(identity), wsUrl);

  useCanvasShortcuts({
    disabled: !joined || !room || !initialShapes,
    onToolChange: setShape,
    onUndo: () => gameRef.current?.undo(),
    onRedo: () => gameRef.current?.redo(),
  });

  useEffect(() => {
    if (joined) return;
    const timer = window.setTimeout(() => setSlowConnect(true), 12_000);
    return () => window.clearTimeout(timer);
  }, [joined]);

  useEffect(() => {
    if (status === 'open') return;
    joinedRef.current = false;
    const timer = window.setTimeout(() => setJoined(false), 0);
    return () => window.clearTimeout(timer);
  }, [status]);

  useEffect(() => {
    currentUserIdRef.current = identity?.userId || '';
  }, [identity]);

  useEffect(() => {
    colorRef.current = color;
  }, [color]);
  useEffect(() => {
    fontFamilyRef.current = fontFamily;
  }, [fontFamily]);
  useEffect(() => {
    strokeWidthRef.current = strokeWidth;
  }, [strokeWidth]);
  useEffect(() => {
    strokeStyleRef.current = strokeStyle;
  }, [strokeStyle]);
  useEffect(() => {
    edgeTypeRef.current = edgeType;
  }, [edgeType]);
  useEffect(() => {
    shapeRef.current = shape;
    gameRef.current?.updateToolCursor();
  }, [shape]);

  useEffect(() => {
    const savedName = localStorage.getItem('displayName') || '';
    const token = getToken();
    const userId = localStorage.getItem('userId');
    const timer = window.setTimeout(() => {
      setDisplayNameInput(savedName);
      if (token && userId && savedName) {
        setIdentity({ userId, displayName: savedName });
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const handleGuestJoin = async (event: FormEvent) => {
    event.preventDefault();
    setIdentityError('');
    try {
      const guest = await startGuestSession(displayNameInput);
      setIdentity(guest);
    } catch (error) {
      setIdentityError(error instanceof Error ? error.message : 'Could not create guest session');
    }
  };

  useEffect(() => {
    if (!identity) return;
    let cancelled = false;

    const loadRoom = async () => {
      try {
        const [roomResponse, shapesResponse] = await Promise.all([
          api.get(`/room/find/${roomId}`),
          api.get(`/room/shapes/${roomId}`),
        ]);
        if (cancelled) return;
        const roomData = roomResponse.data.data as RoomInfo | null;
        if (!roomData) {
          setRoomError('This collaboration has ended or the room does not exist.');
          return;
        }
        const records = (shapesResponse.data.data || []) as Array<{ data: Shapes }>;
        setRoom(roomData);
        setInitialShapes(records.map((record) => record.data));
      } catch (error) {
        if (!cancelled) {
          console.error('Failed to load room', error);
          setRoomError('Could not load this room. Check your connection and try again.');
        }
      }
    };

    void loadRoom();
    return () => {
      cancelled = true;
    };
  }, [identity, roomId]);

  useEffect(() => {
    if (!identity || !room || status !== 'open' || joinedRef.current) return;
    sendMessage(JSON.stringify({
      type: 'join_room',
      roomId,
      displayName: identity.displayName,
    }));
    joinedRef.current = true;
    setJoined(true);
  }, [identity, room, roomId, sendMessage, status]);

  useEffect(() => {
    if (!joined || !initialShapes || !canvasRef.current || gameRef.current) return;

    const sync: LocalDrawSync = {
      initialShapes,
      onCreate: (newShape) => sendMessage(JSON.stringify({
        type: 'shape:create',
        roomId,
        shape: JSON.stringify(newShape),
      })),
      onUpdate: (updatedShape) => sendMessage(JSON.stringify({
        type: 'shape:update',
        roomId,
        shapeId: updatedShape.id,
        shape: updatedShape,
      })),
      onDelete: (shapeId) => sendMessage(JSON.stringify({
        type: 'shape:delete',
        roomId,
        shapeId,
      })),
      onDeleteAll: () => sendMessage(JSON.stringify({
        type: 'shape:deleteAll',
        roomId,
      })),
    };

    const game = new LocalGame(
      canvasRef.current,
      colorRef,
      strokeWidthRef,
      strokeStyleRef,
      edgeTypeRef,
      shapeRef,
      () => setShape(null),
      'remote-room',
      sync,
      {
        owner: identity
          ? { userId: identity.userId, displayName: identity.displayName }
          : undefined,
        fontFamily: fontFamilyRef,
      },
    );
    gameRef.current = game;
    return () => {
      game.destroy();
      if (gameRef.current === game) gameRef.current = null;
    };
  }, [joined, initialShapes, roomId, sendMessage, identity]);

  useEffect(() => {
    const unsubscribers = [
      subscribe('room:presence', (data) => {
        const nextParticipants = Array.isArray(data.participants)
          ? (data.participants as Participant[])
          : [];
        setParticipants(nextParticipants);

        const seen = seenParticipantsRef.current;
        if (seen) {
          const joinedOthers = nextParticipants.filter(
            (participant) =>
              participant.userId !== currentUserIdRef.current &&
              !seen.has(participant.userId),
          );
          if (joinedOthers.length && !peopleOpenRef.current) {
            setJoinCount((count) => count + joinedOthers.length);
          }
        }
        seenParticipantsRef.current = new Set(
          nextParticipants.map((participant) => participant.userId),
        );
      }),
      subscribe('shape:create', (data) => {
        if (data.shape && typeof data.shape === 'object') {
          gameRef.current?.applyRemoteCreate(data.shape as Shapes);
        } else if (typeof data.shape === 'string') {
          try {
            gameRef.current?.applyRemoteCreate(JSON.parse(data.shape) as Shapes);
          } catch (error) {
            console.error('Invalid incoming shape', error);
          }
        }
      }),
      subscribe('shape:update', (data) => {
        if (data.shape && typeof data.shape === 'object') {
          gameRef.current?.applyRemoteUpdate(data.shape as Shapes);
        }
      }),
      subscribe('shape:delete', (data) => {
        if (typeof data.shapeId === 'string') gameRef.current?.applyRemoteDelete(data.shapeId);
      }),
      subscribe('shape:deleteAll', () => gameRef.current?.applyRemoteClear()),
      subscribe('room:kicked', () => {
        window.alert('The room owner removed you from this collaboration.');
        router.push('/workspace');
      }),
      subscribe('room:ended', () => {
        window.alert('This collaboration is no longer available.');
        router.push('/workspace');
      }),
      subscribe('collab:ended', () => {
        const targetProjectId = endProjectRef.current;
        if (targetProjectId) router.push(`/draw?projectId=${encodeURIComponent(targetProjectId)}`);
        else router.push('/workspace');
      }),
    ];
    return () => unsubscribers.forEach((unsubscribe) => unsubscribe());
  }, [subscribe, router]);

  const isOwner = Boolean(identity && room && identity.userId === room.adminId);

  const handleRetryConnection = () => {
    setSlowConnect(false);
    reconnect();
  };

  const handleCopyRoom = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(window.location.origin + `/canvas/${roomId}`);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch (error) {
      console.error('Could not copy invite link', error);
    }
  }, [roomId]);

  const togglePeople = () => {
    const nextOpen = !peopleOpenRef.current;
    peopleOpenRef.current = nextOpen;
    setPeopleOpen(nextOpen);
    if (nextOpen) setJoinCount(0);
  };

  const handleKick = (participant: Participant) => {
    if (!isOwner || participant.isAdmin) return;
    if (!window.confirm(`Remove ${participant.displayName} from this room?`)) return;
    sendMessage(JSON.stringify({
      type: 'participant:kick',
      roomId,
      targetUserId: participant.userId,
    }));
  };

  const handleEndCollaboration = async () => {
    if (!isOwner || !window.confirm('End collaboration for everyone and save the final canvas to your project?')) return;
    try {
      let targetProjectId = projectId;
      if (!targetProjectId) {
        const project = await createProject(room?.name || 'Collaborative project');
        targetProjectId = project.id;
      }

      const shapesResponse = await api.get(`/room/shapes/${roomId}`);
      const records = (shapesResponse.data.data || []) as Array<{ data: Shapes }>;
      await replaceProjectDrawings(targetProjectId, records.map((record) => record.data));
      endProjectRef.current = targetProjectId;
      sendMessage(JSON.stringify({ type: 'collab:end', roomId }));
    } catch (error) {
      console.error('Unable to save the final collaboration', error);
      window.alert('Could not save the final canvas. The collaboration is still open.');
    }
  };

  if (!identity) {
    return (
      <main className="grid min-h-screen place-items-center bg-[#171613] px-4 text-[#f4f0e8]">
        <form onSubmit={handleGuestJoin} className="w-full max-w-sm rounded-2xl border border-[#37352e] bg-[#201f1b] p-6 shadow-2xl">
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-[#dfc76a]/10 text-[#dfc76a]">
            <UserRound className="h-5 w-5" />
          </span>
          <h1 className="mt-5 text-2xl font-semibold">Join collaboration</h1>
          <p className="mt-2 text-sm leading-6 text-[#aaa497]">
            Choose the name other people will see. No account or password is needed.
          </p>
          <label htmlFor="displayName" className="mt-5 block text-xs font-medium text-[#c4c0b7]">Your display name</label>
          <input
            id="displayName"
            value={displayNameInput}
            onChange={(event) => setDisplayNameInput(event.target.value)}
            minLength={2}
            maxLength={24}
            required
            className="mt-2 w-full rounded-xl border border-[#454238] bg-[#292721] px-3 py-3 text-sm outline-none focus:border-[#dfc76a]"
            placeholder="e.g. Vivek"
          />
          {identityError && <p className="mt-2 text-xs text-rose-300">{identityError}</p>}
          <button
            type="submit"
            className="mt-4 w-full rounded-xl bg-[#dfc76a] px-4 py-3 text-sm font-semibold text-[#171613] hover:bg-[#ecd981]"
          >
            Continue
          </button>
        </form>
      </main>
    );
  }

  if (roomError) {
    return (
      <main className="grid min-h-screen place-items-center bg-[#171613] px-5 text-center text-[#f4f0e8]">
        <div className="max-w-md rounded-2xl border border-[#454238] bg-[#201f1b] p-8">
          <DoorOpen className="mx-auto h-8 w-8 text-[#e58b7d]" />
          <h1 className="mt-4 text-xl font-semibold">Room unavailable</h1>
          <p className="mt-2 text-sm text-[#aaa497]">{roomError}</p>
          <button onClick={() => router.push('/workspace')} className="mt-5 rounded-xl bg-[#dfc76a] px-4 py-2.5 text-sm font-semibold text-[#171613]">Go to workspace</button>
        </div>
      </main>
    );
  }

  if (!room || !initialShapes) {
    return (
      <main className="grid min-h-screen place-items-center bg-[#171613] px-5 text-sm text-[#c4c0b7]">
        Loading collaboration…
      </main>
    );
  }

  if (status !== 'open' || !joined) {
    return (
      <main className="grid min-h-screen place-items-center bg-[#171613] px-5 text-center text-[#f4f0e8]">
        <div className="w-full max-w-md rounded-2xl border border-[#454238] bg-[#201f1b] p-6 shadow-2xl shadow-black/30">
          <span className="mx-auto block h-8 w-8 animate-spin rounded-full border-2 border-[#454238] border-t-[#dfc76a]" />
          <h1 className="mt-4 text-lg font-semibold">
            Connecting to collaboration…
          </h1>
          <p
            className={`mt-2 text-sm leading-6 ${
              socketError ? 'text-rose-300' : 'text-[#aaa497]'
            }`}
          >
            {socketError ||
              (slowConnect
                ? 'Still waiting for the live server. It may be waking up.'
                : 'Setting up the live session.')}
          </p>
          {(socketError || slowConnect) && (
            <button
              type="button"
              onClick={handleRetryConnection}
              className="mt-5 rounded-xl bg-[#dfc76a] px-4 py-2.5 text-sm font-semibold text-[#171613] transition-colors hover:bg-[#ecd981]"
            >
              Try again
            </button>
          )}
        </div>
      </main>
    );
  }

  return (
    <main className="fixed inset-0 overflow-hidden bg-[#171613]">
      <canvas
        ref={canvasRef}
        className="absolute inset-0 block h-full w-full touch-none bg-[#171613]"
        aria-label="Collaborative drawing canvas"
      />

      <DrawingControls
        shape={shape}
        onShapeChange={setShape}
        color={color}
        onColorChange={setColor}
        fontFamily={fontFamily}
        onFontFamilyChange={setFontFamily}
        strokeWidth={strokeWidth}
        strokeStyle={strokeStyle}
        edgeType={edgeType}
        onStrokeWidthChange={setStrokeWidth}
        onStrokeStyleChange={setStrokeStyle}
        onEdgeChange={setEdgeType}
        onUndo={() => gameRef.current?.undo()}
        onRedo={() => gameRef.current?.redo()}
        onBack={() => router.push('/workspace')}
        title={room.name || 'Shared canvas'}
        mode="live"
        roomId={roomId}
        copied={copied}
        onCopyRoomId={handleCopyRoom}
      />

      {peopleOpen ? (
        <section className="fixed right-3 top-[4.5rem] z-30 w-56 rounded-2xl border border-[#37352e] bg-[#201f1b]/95 p-3 shadow-xl shadow-black/30 backdrop-blur sm:right-5 sm:top-20">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#f4f0e8]">
              <Users className="h-4 w-4 text-[#83bda1]" />
              People <span className="text-xs text-[#827d72]">{participants.length}</span>
            </div>
            <div className="flex items-center gap-1">
              {isOwner && (
                <button
                  type="button"
                  onClick={handleEndCollaboration}
                  className="rounded-lg bg-rose-400/10 px-2 py-1 text-[10px] font-semibold text-rose-300 hover:bg-rose-400/20"
                  title="End room and save final drawing"
                >
                  End
                </button>
              )}
              <button
                type="button"
                onClick={togglePeople}
                className="grid h-7 w-7 place-items-center rounded-lg text-[#aaa497] transition-colors hover:bg-[#292721] hover:text-white"
                aria-label="Minimize people panel"
                title="Minimize people"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
          <div className="max-h-40 space-y-2 overflow-y-auto">
            {participants.map((participant) => (
              <div key={participant.userId} className="flex items-center gap-2">
                <span
                  className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#292721]"
                  style={{ color: getUserColor(participant.userId) }}
                >
                  {participant.isAdmin ? <Crown className="h-3.5 w-3.5" /> : <UserRound className="h-3.5 w-3.5" />}
                </span>
                <span className="min-w-0 flex-1 truncate text-xs text-[#e2ded5]">
                  {participant.displayName}{participant.userId === identity.userId ? ' (you)' : ''}
                </span>
                {isOwner && !participant.isAdmin && (
                  <button
                    type="button"
                    onClick={() => handleKick(participant)}
                    className="grid h-6 w-6 shrink-0 place-items-center rounded-md text-[#827d72] hover:bg-rose-400/10 hover:text-rose-300"
                    aria-label={`Remove ${participant.displayName}`}
                    title="Remove participant"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            ))}
            {participants.length === 0 && <p className="text-xs text-[#827d72]">Waiting for people to join…</p>}
          </div>
          <div className="mt-3 flex items-center gap-1 border-t border-[#37352e] pt-2 text-[10px] text-[#827d72]">
            <Shield className="h-3 w-3 text-[#83bda1]" />
            {isOwner ? 'You own this session' : 'Room owner controls this session'}
          </div>
        </section>
      ) : (
        <button
          type="button"
          onClick={togglePeople}
          className="fixed right-3 top-[4.5rem] z-30 inline-flex h-11 items-center gap-2 rounded-full border border-[#454238] bg-[#201f1b]/95 px-3.5 text-[#f4f0e8] shadow-xl shadow-black/30 backdrop-blur transition-all hover:border-[#83bda1]/50 hover:bg-[#292721] sm:right-5 sm:top-20"
          aria-label={
            joinCount > 0
              ? `Open people panel, ${joinCount} new ${joinCount === 1 ? 'person' : 'people'} joined`
              : 'Open people panel'
          }
          title="Open people"
        >
          <Users className="h-4 w-4 text-[#83bda1]" />
          <span className="text-xs font-semibold">People</span>
          <span className="grid min-w-5 place-items-center rounded-full bg-[#292721] px-1.5 py-0.5 text-[10px] font-semibold text-[#aaa497]">
            {participants.length}
          </span>
          {joinCount > 0 && (
            <span className="absolute -right-1 -top-1 grid min-h-5 min-w-5 place-items-center rounded-full border-2 border-[#171613] bg-rose-500 px-1 text-[10px] font-bold leading-none text-white shadow-md">
              {joinCount > 99 ? '99+' : joinCount}
            </span>
          )}
        </button>
      )}

      <Chat sendMessage={sendMessage} subscribe={subscribe} roomId={roomId} />
    </main>
  );
}
