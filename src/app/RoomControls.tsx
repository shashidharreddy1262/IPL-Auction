import { useState } from 'react';
import { PauseCircleIcon, PlayCircleIcon, StopCircleIcon } from '@heroicons/react/24/solid';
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
  hasLivePlayer?: boolean;
  teams: TeamWithPlayers[];
  socket: ReturnType<typeof useAuctionConnection>;
}

const endAuctionLabel = (
  <><StopCircleIcon aria-hidden="true" /><span>End<span className="action-suffix"> auction</span></span></>
);

function EndAuctionButton({ teams, limits, socket }: Pick<Props, 'teams' | 'limits' | 'socket'>) {
  const [showEndConfirm, setShowEndConfirm] = useState(false);
  const underMinimum = teams.filter(team => team.players.length < limits.minPlayersPerTeam);

  return (
    <>
      <button
        type="button"
        className="desk-button stage-end"
        aria-label="End auction"
        onClick={() => setShowEndConfirm(true)}
      >
        {endAuctionLabel}
      </button>
      {showEndConfirm && (
        <div className="auction-end-confirm-backdrop" onClick={() => setShowEndConfirm(false)}>
          <div className="auction-end-confirm" role="dialog" aria-label="End auction" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <p className="auction-end-confirm-title">End auction?</p>
            <p className="auction-end-confirm-text">
              {underMinimum.length
                ? 'Each team needs at least ' + limits.minPlayersPerTeam + ' players. Still below minimum — ' +
                  underMinimum.map(t => t.name + ' (' + t.players.length + ')').join(', ')
                : 'Ending is final and returns everyone home. Open Team management afterward to set trading dates. To continue later, choose Pause auction.'}
            </p>
            <div className="auction-end-confirm-actions">
              <button
                type="button"
                className="desk-button"
                onClick={() => setShowEndConfirm(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="desk-button gold"
                disabled={underMinimum.length > 0}
                onClick={() => {
                  setShowEndConfirm(false);
                  socket.publish('end');
                }}
              >
                Yes, end auction
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default function RoomControls({ roomId, status, host, teams, socket, limits, hasLivePlayer }: Props) {
  const { connection, publish, error } = socket;
  const connected = connection === 'Connected';
  const paused = connected && status === 'PAUSED';

  return (
    <section className="room-controls" aria-label="Room controls">
      <div className="room-controls-row">
        <span className={paused ? 'room-paused' : connected ? 'room-online' : 'room-offline'} role="status">
          {paused ? 'Paused' : connection}
        </span>
        {status === 'PAUSED' && <strong>{!connected && 'Auction paused · '}Bids and squads saved</strong>}
        {status === 'ENDED' && <strong>Room {roomId} · Auction ended</strong>}
        {connected && status === 'ENDED' && (
          <span>Squad size · {limits.minPlayersPerTeam || 0}–{limits.maxPlayersPerTeam}</span>
        )}
        {host && status === 'RUNNING' && (
          <div className="room-session-actions">
            <button type="button" className="room-pause" aria-label="Pause auction" disabled={!connected} onClick={() => publish('pause')}>
              <PauseCircleIcon aria-hidden="true" /><span>Pause<span className="action-suffix"> auction</span></span>
            </button>
            {connected && !hasLivePlayer
              ? <EndAuctionButton teams={teams} limits={limits} socket={socket} />
              : <button type="button" className="desk-button stage-end" aria-label="End auction" disabled
                  title={hasLivePlayer ? 'Finish the current player first' : 'Waiting for connection'}>
                  {endAuctionLabel}
                </button>}
          </div>
        )}
        {host && status === 'PAUSED' && (
          <button type="button" className="room-resume" disabled={!connected} onClick={() => publish('resume')}>
            <PlayCircleIcon aria-hidden="true" />Resume auction
          </button>
        )}
      </div>
      {error && <p role="alert">{error} <Link to="/auction">Back to room setup</Link></p>}
    </section>
  );
}
