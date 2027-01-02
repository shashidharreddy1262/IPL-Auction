import { useGoogleSession } from './googleSession';
import { useEffect, useRef, useState } from 'react';
import '../setupGlobals';
import { Client, TickerStrategy } from '@stomp/stompjs';
import SockJS from 'sockjs-client';
import { buildApiUrl } from '../config/api';
import type { TeamWithPlayers } from '../types';
import type { RoomRole } from './roomAccess';
import type { Booster, MatchWeek } from './boosterCards';

export interface TradeOffer {
  id: number;
  senderId: number;
  recipientId: number;
  offeredPlayerIds: string[];
  requestedPlayerIds: string[];
  deadline: string | null;
  voting: boolean;
  approvals: number;
  automaticApprovals: number;
  rejections: number;
  myVote: boolean | null;
  status: 'PENDING' | 'ACCEPTED' | 'DECLINED' | 'WITHDRAWN' | 'EXPIRED';
}

export interface TradeBoard {
  window: {
    phase: 'PRE_SEASON' | 'WAITING' | 'CONFIRM_FINISH' | 'MID_SEASON' | 'CLOSED' | 'NO_SCHEDULE'
      | 'AWAITING_SETUP' | 'SCHEDULED' | 'FIRST_WINDOW' | 'SECOND_WINDOW' | 'OPEN';
    intervals: { opensAt: string; closesAt: string }[];
    opensAt: string | null;
    closesAt: string | null;
    match35Start: string | null;
    match36Start: string | null;
  };
  eligible: number;
  required: number;
  offers: TradeOffer[];
}

export interface WeeklySelection {
  weekStart: string;
  captainId: string;
  viceCaptainId: string;
}

export interface WeekHistory {
  weekStart: string;
  picks: { captain: string; viceCaptain: string; savedAt: string }[];
  booster: Booster | null;
  lockedAt: string | null;
  matchNumber: number | null;
  matchStartsAt: string | null;
}

interface Schedule {
  weeks?: MatchWeek[];
  history?: WeekHistory[];
  boosterWeeks: Partial<Record<Booster, string>>;
  boosterMatches: Partial<Record<Booster, number>>;
  currentWeek: string;
  selections: WeeklySelection[];
}

interface ConnectionOptions<T> {
  roomId: string;
  role: RoomRole;
  userName: string;
  results?: boolean;
  email?: string;
  onTeamJoined?: (teamId: string) => void;
  onState: (state: T) => void;
  onJoinFailed: (message: string, code?: string) => void;
}

function roomClient() {
  return new Client({
    webSocketFactory: () => new SockJS(buildApiUrl('/ws')),
    reconnectDelay: 3000,
    heartbeatStrategy: TickerStrategy.Worker,
    connectionTimeout: 12000,
  });
}

// The public squad view follows trades and replacements without claiming a seat.
export function usePublicSquads(roomId: string, enabled: boolean, onSquads: (teams: TeamWithPlayers[]) => void) {
  useEffect(() => {
    if (!enabled) return;
    const client = roomClient();
    let snapshot: AbortController | undefined;
    const update = ({ teams }: { teams: TeamWithPlayers[] }) => {
      onSquads(teams.map(t => ({ ...t, id: String(t.id) })));
    };
    client.onConnect = () => {
      if (!client.active) return;
      const controller = new AbortController();
      snapshot = controller;
      client.subscribe(`/topic/room/${roomId}/state`, message => {
        if (!client.active) return;
        controller.abort();
        update(JSON.parse(message.body));
      });
      // Catch up on changes since the results page opened. A live update takes priority.
      void fetch(buildApiUrl(`/api/rooms/${roomId}/state`), { signal: controller.signal })
        .then(res => res.ok ? res.json() : null)
        .then(state => {
          if (state && !controller.signal.aborted) update(state);
        })
        .catch(() => { /* Keep the last results if the snapshot is unavailable. */ });
    };
    client.onWebSocketClose = () => snapshot?.abort();
    client.activate();
    return () => {
      snapshot?.abort();
      void client.deactivate();
    };
  }, [roomId, enabled, onSquads]);
}

export function useAuctionConnection<T extends { auctionStatus: string }>({
  roomId, role, userName, email, onState, onJoinFailed, results = false, onTeamJoined,
}: ConnectionOptions<T>) {
  const { profile, refresh } = useGoogleSession();
  const sessionKey = profile?.sessionKey;
  const clientRef = useRef<Client | null>(null);
  const [connection, setConnection] = useState<'Connecting' | 'Connected' | 'Reconnecting'>('Connecting');
  const [trades, setTrades] = useState<TradeBoard | null>(null);
  const [fixtureRevision, setFixtureRevision] = useState(0);
  const [schedule, setSchedule] = useState<Schedule | null>(null);
  const [playerUpdate, setPlayerUpdate] = useState({ count: 0, message: '' });
  const [error, setError] = useState('');
  const [myTeamId, setMyTeamId] = useState<string | null>(null);

  useEffect(() => {
    if (!sessionKey) return;
    const client = roomClient();
    let active = true;
    let joined = false;
    let timeout: number | undefined;
    let retry: number | undefined;
    let wasConnected = false;
    let retryUntil = 0;
    let pendingState: T | undefined;
    let trading = false;
    let refreshTimer: number | undefined;
    const refreshOffers = () => {
      if (active && joined && trading && client.connected) {
        client.publish({ destination: `/app/rooms/${roomId}/trades`, body: '{}' });
      }
    };
    const receive = (state: T) => {
      onState(state);
      if (results && state.auctionStatus === 'ENDED' && !trading) {
        trading = true;
        if (role === 'PARTICIPANT') client.publish({ destination: `/app/rooms/${roomId}/picks`, body: '{}' });
        refreshOffers();
      }
    };
    const join = () => {
      if (active && client.connected) {
        client.publish({
          destination: `/app/rooms/${roomId}/join`,
          body: JSON.stringify({
            displayName: userName, role, results, sessionKey,
            email: !results && !wasConnected && role === 'PARTICIPANT' ? email : undefined,
          }),
        });
      }
    };
    client.onConnect = () => {
      if (!active) return;
      timeout = window.setTimeout(() => {
        if (!joined && active) client.forceDisconnect();
      }, 20000);
      client.subscribe('/user/queue/errors', message => {
        if (!active) return;
        const reply = JSON.parse(message.body);
        const reason = reply.message || 'Request rejected. Please rejoin.';
        // A dropped network may leave our own previous connection alive until heartbeat timeout.
        // Never retry an occupied seat in a fresh tab.
        if (!joined && reply.code === 'OCCUPIED' && wasConnected && Date.now() < retryUntil) {
          retry = window.setTimeout(join, 2000);
        } else if (!joined) {
          onJoinFailed(reason, reply.code);
        } else {
          setError(reason);
        }
      });
      client.subscribe('/user/queue/joined', message => {
        if (!active) return;
        const reply = JSON.parse(message.body);
        window.clearTimeout(timeout);
        joined = true;
        wasConnected = true;
        if (pendingState !== undefined) receive(pendingState);
        pendingState = undefined;
        void refresh();
        setMyTeamId(reply.teamId == null ? null : String(reply.teamId));
        if (reply.teamId != null) onTeamJoined?.(String(reply.teamId));
        setConnection('Connected');
        setError('');
      });
      if (results) {
        if (role === 'PARTICIPANT') client.subscribe('/user/queue/picks', message => {
          if (active && joined) setSchedule(JSON.parse(message.body));
        });
        client.subscribe('/user/queue/trades', message => {
          if (!active || !joined) return;
          const board: TradeBoard = JSON.parse(message.body);
          setTrades(board);
          // Confirm phase changes with the server, including a cutoff with no open offers.
          window.clearTimeout(refreshTimer);
          const period = board.window;
          const boundary = period.closesAt ?? (period.phase === 'SCHEDULED' ? period.opensAt
            : period.phase === 'WAITING' ? period.match35Start
            : period.phase === 'CONFIRM_FINISH' ? period.match36Start : null);
          if (boundary) {
            const delay = Date.parse(boundary) - Date.now() + 500;
            refreshTimer = window.setTimeout(refreshOffers, Math.min(86400000, delay > 0 ? delay : 60000));
          }
        });
        client.subscribe(`/topic/room/${roomId}/trades`, refreshOffers);
        client.subscribe(`/topic/room/${roomId}/fixtures`, () => {
          if (!active || !joined) return;
          setFixtureRevision(n => n + 1);
          if (role === 'PARTICIPANT') client.publish({ destination: `/app/rooms/${roomId}/picks`, body: '{}' });
          refreshOffers();
        });
      }
      if (role === 'AUCTIONEER') {
        client.subscribe('/user/queue/players', message => {
          if (active && joined) {
            const reply = JSON.parse(message.body);
            setPlayerUpdate(last => ({ count: last.count + 1, message: reply.message }));
          }
        });
      }
      client.subscribe(`/topic/room/${roomId}/state`, message => {
        if (!active) return;
        const state = JSON.parse(message.body) as T;
        if (joined) receive(state);
        else pendingState = state;
      });
      join();
    };
    client.onWebSocketClose = () => {
      if (!active) return;
      window.clearTimeout(timeout);
      window.clearTimeout(retry);
      if (joined) retryUntil = Date.now() + 45000;
      joined = false;
      trading = false;
      window.clearTimeout(refreshTimer);
      setTrades(null);
      setSchedule(null);
      pendingState = undefined;
      setConnection('Reconnecting');
      setMyTeamId(null);
    };
    client.onStompError = () => {
      if (active) setError('Room connection interrupted. Retrying…');
    };
    if (results) window.addEventListener('focus', refreshOffers);
    clientRef.current = client;
    client.activate();
    return () => {
      active = false;
      window.clearTimeout(refreshTimer);
      window.removeEventListener('focus', refreshOffers);
      window.clearTimeout(retry);
      window.clearTimeout(timeout);
      clientRef.current = null;
      void client.deactivate();
    };
  }, [roomId, role, userName, email, sessionKey, refresh, onState, onJoinFailed, results, onTeamJoined]);

  function publish(action: string, payload: object = {}) {
    const client = clientRef.current;
    if (connection !== 'Connected' || !client?.connected) {
      setError('Wait for the room to reconnect, then try again.');
      return;
    }
    setError('');
    try {
      client.publish({ destination: `/app/rooms/${roomId}/${action}`, body: JSON.stringify(payload) });
    } catch {
      setError('Message could not be sent. Check your connection and try again.');
    }
  }

  return { connection, trades, schedule, fixtureRevision, playerUpdate, myTeamId, publish, error };
}
