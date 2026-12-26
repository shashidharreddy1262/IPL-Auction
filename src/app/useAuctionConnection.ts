import { useEffect, useRef, useState } from 'react';
import '../setupGlobals';
import { Client, TickerStrategy } from '@stomp/stompjs';
import SockJS from 'sockjs-client';
import { buildApiUrl } from '../config/api';
import { saveCode, type RoomRole } from './roomAccess';

export interface TradeOffer {
  id: number;
  senderId: number;
  recipientId: number;
  offeredPlayerId: string;
  requestedPlayerId: string;
  status: 'PENDING' | 'ACCEPTED' | 'DECLINED' | 'WITHDRAWN' | 'EXPIRED';
}

export interface WeeklySelection {
  weekStart: string;
  captainId: string;
  viceCaptainId: string;
}

interface Schedule {
  currentWeek: string;
  selections: WeeklySelection[];
}

interface ConnectionOptions<T> {
  roomId: string;
  role: RoomRole;
  userName: string;
  initialCode: string;
  onState: (state: T) => void;
  onJoinFailed: (message: string) => void;
}

export function useAuctionConnection<T extends { auctionStatus: string }>({
  roomId, role, userName, initialCode, onState, onJoinFailed,
}: ConnectionOptions<T>) {
  const clientRef = useRef<Client | null>(null);
  const code = useRef(initialCode);
  const [privateCode, setPrivateCode] = useState(initialCode);
  const [reset, setReset] = useState<{ teamId: number; code: string } | null>(null);
  const [connection, setConnection] = useState<'Connecting' | 'Connected' | 'Reconnecting'>('Connecting');
  const [trades, setTrades] = useState<TradeOffer[] | null>(null);
  const [schedule, setSchedule] = useState<Schedule | null>(null);
  const [playerUpdate, setPlayerUpdate] = useState({ count: 0, message: '' });
  const [error, setError] = useState('');
  const [myTeamId, setMyTeamId] = useState<string | null>(null);

  useEffect(() => {
    const client = new Client({
      webSocketFactory: () => new SockJS(buildApiUrl('/ws')),
      reconnectDelay: 3000,
      heartbeatStrategy: TickerStrategy.Worker,
      connectionTimeout: 12000,
    });
    let active = true;
    let joined = false;
    let timeout: number | undefined;
    let retry: number | undefined;
    let wasConnected = false;
    let retryUntil = 0;
    let pendingState: T | undefined;
    let trading = false;
    const refreshOffers = () => {
      if (active && joined && trading && client.connected) {
        client.publish({ destination: `/app/rooms/${roomId}/trades`, body: '{}' });
      }
    };
    const receive = (state: T) => {
      onState(state);
      if (role === 'PARTICIPANT' && state.auctionStatus === 'ENDED' && !trading) {
        trading = true;
        client.publish({ destination: `/app/rooms/${roomId}/picks`, body: '{}' });
        refreshOffers();
      }
    };
    const join = () => {
      if (active && client.connected) {
        client.publish({
          destination: `/app/rooms/${roomId}/join`,
          body: JSON.stringify({ displayName: userName, role, rejoinCode: code.current }),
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
        } else if (!joined || reply.code === 'REVOKED') {
          onJoinFailed(reason);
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
        code.current = reply.issuedCode || code.current;
        saveCode(roomId, role, userName, code.current);
        setPrivateCode(code.current);
        setMyTeamId(reply.teamId == null ? null : String(reply.teamId));
        setConnection('Connected');
        setError('');
      });
      if (role === 'PARTICIPANT') {
        client.subscribe('/user/queue/picks', message => {
          if (active && joined) setSchedule(JSON.parse(message.body));
        });
        client.subscribe('/user/queue/trades', message => {
          if (active && joined) setTrades(JSON.parse(message.body));
        });
        client.subscribe(`/topic/room/${roomId}/trades`, refreshOffers);
      }
      if (role === 'AUCTIONEER') {
        client.subscribe('/user/queue/players', message => {
          if (active && joined) {
            const reply = JSON.parse(message.body);
            setPlayerUpdate(last => ({ count: last.count + 1, message: reply.message }));
          }
        });
        client.subscribe('/user/queue/reset', message => {
          if (active) setReset(JSON.parse(message.body));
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
      setTrades(null);
      setSchedule(null);
      pendingState = undefined;
      setConnection('Reconnecting');
      setMyTeamId(null);
    };
    client.onStompError = () => {
      if (active) setError('Room connection interrupted. Retrying…');
    };
    clientRef.current = client;
    client.activate();
    return () => {
      active = false;
      window.clearTimeout(retry);
      window.clearTimeout(timeout);
      clientRef.current = null;
      void client.deactivate();
    };
  }, [roomId, role, userName, onState, onJoinFailed]);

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

  return { connection, privateCode, trades, schedule, playerUpdate, myTeamId, publish, error, reset, clearReset: () => setReset(null) };
}
