import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { TeamWithPlayers } from '../types';
import type { useAuctionConnection } from './useAuctionConnection';
import './RoomControls.css';

export type AuctionStatus = 'NOT_STARTED' | 'RUNNING' | 'PAUSED' | 'ENDED';

interface Props {
  roomId: string;
  status: AuctionStatus;
  host: boolean;
  teams: TeamWithPlayers[];
  socket: ReturnType<typeof useAuctionConnection>;
}

function PrivateCode({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="room-code-row">
      <input readOnly aria-label="Private rejoin code" value={code} onFocus={event => event.target.select()} />
      <button type="button" onClick={async () => {
        try {
          await navigator.clipboard.writeText(code);
          setCopied(true);
          window.setTimeout(() => setCopied(false), 2000);
        } catch {
          window.prompt('Copy your private code', code);
        }
      }}>{copied ? 'Copied' : 'Copy code'}</button>
    </div>
  );
}

export default function RoomControls({ roomId, status, host, teams, socket }: Props) {
  const { connection, privateCode, reset, clearReset, publish, error } = socket;
  const [teamId, setTeamId] = useState('');
  const connected = connection === 'Connected';
  const team = teams.find(item => item.id === teamId);

  return (
    <section className="room-controls" aria-label="Room controls">
      <div className="room-controls-row">
        <span className={connected ? 'room-online' : 'room-offline'} role="status">{connection}</span>
        {connected && status === 'NOT_STARTED' && (
          <strong>{teams.length}/10 teams registered · Starting the auction locks the team list</strong>
        )}
        {status === 'PAUSED' && <strong>Auction paused · Bids and squads saved</strong>}
        {status === 'ENDED' && <Link to={`/results/${roomId}`}>Auction ended · View results</Link>}
        {host && status === 'RUNNING' && (
          <button disabled={!connected} onClick={() => publish('pause')}>Pause auction</button>
        )}
        {host && status === 'PAUSED' && (
          <button className="room-resume" disabled={!connected} onClick={() => publish('resume')}>Resume auction</button>
        )}
        {privateCode && (
          <details className="room-private">
            <summary>Private rejoin code</summary>
            <p>The room ID is shared. This code belongs only to {host ? 'the auctioneer' : 'your team'}.
              This browser remembers it. To switch devices, save the code, close this tab and use it to rejoin.</p>
            <PrivateCode code={privateCode} />
          </details>
        )}
        {host && connected && teams.length > 0 && (
          <details className="room-private">
            <summary>Recover a team</summary>
            <p>Only use this if a team lost its private code. Verify the owner first.
              Reset disconnects their current tab and replaces their code. Their players and purse stay the same.</p>
            <div className="room-code-row">
              <select aria-label="Team to recover" value={teamId} onChange={event => setTeamId(event.target.value)}>
                <option value="">Choose a team</option>
                {teams.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
              <button disabled={!team || !!reset} onClick={() => {
                if (team && window.confirm('Reset access for ' + team.name + '?')) publish('reset-team-code', { teamId });
              }}>Reset code</button>
            </div>
          </details>
        )}
      </div>
      {reset && (
        <div className="room-recovery">
          <p>Share only with {teams.find(t => t.id === String(reset.teamId))?.name}. This replacement is shown once.</p>
          <PrivateCode code={reset.code} />
          <button onClick={clearReset}>Done</button>
        </div>
      )}
      {error && <p role="alert">{error} <Link to="/">Rejoin from home</Link></p>}
    </section>
  );
}
