import { Link } from 'react-router-dom';
import type { TeamWithPlayers } from '../types';
import type { useAuctionConnection } from './useAuctionConnection';
import './RoomControls.css';

export type AuctionStatus = 'NOT_STARTED' | 'RUNNING' | 'PAUSED' | 'ENDED';

export interface SquadLimits {
  minPlayersPerTeam: number;
  maxPlayersPerTeam: number;
}

interface Props {
  limits: SquadLimits;
  roomId: string;
  status: AuctionStatus;
  host: boolean;
  teams: TeamWithPlayers[];
  socket: ReturnType<typeof useAuctionConnection>;
}

export default function RoomControls({ roomId, status, host, teams, socket, limits }: Props) {
  const { connection, publish, error } = socket;
  const connected = connection === 'Connected';

  return (
    <section className="room-controls" aria-label="Room controls">
      <div className="room-controls-row">
        <span className={connected ? 'room-online' : 'room-offline'} role="status">{connection}</span>
        {connected && status === 'NOT_STARTED' && (
          <strong>{teams.length}/10 teams registered · Starting the auction locks the team list</strong>
        )}
        {status === 'PAUSED' && <strong>Auction paused · Bids and squads saved</strong>}
        {status === 'ENDED' && <strong>Room {roomId} · Auction ended</strong>}
        {connected && status !== 'NOT_STARTED' && (
          <span>Squad size · {limits.minPlayersPerTeam || 0}–{limits.maxPlayersPerTeam}</span>
        )}
        {host && status === 'RUNNING' && (
          <button disabled={!connected} onClick={() => publish('pause')}>Pause auction</button>
        )}
        {host && status === 'PAUSED' && (
          <button className="room-resume" disabled={!connected} onClick={() => publish('resume')}>Resume auction</button>
        )}
      </div>
      {error && <p role="alert">{error} <Link to="/auction">Back to room setup</Link></p>}
    </section>
  );
}
