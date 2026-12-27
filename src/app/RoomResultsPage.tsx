import GoogleAccountBar from './GoogleAccountBar';
import { useGoogleSession } from './googleSession';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeftIcon, Cog6ToothIcon, UsersIcon, WalletIcon, BanknotesIcon } from '@heroicons/react/24/outline';
import Leaderboard from './Leaderboard';
import SquadWorkspace, { type ResultsView } from './SquadWorkspace';
import type { TeamWithPlayers } from '../types';
import { formatPriceCr } from '../utils/auction';
import { buildApiUrl } from '../config/api';
import './RoomResultsPage.css';

interface PlayerResult {
  id: string;
  name: string;
  role: string | null;
  basePriceCr: number | null;
  soldPriceCr: number | null;
}

interface MissedPlayer {
  id: string;
  name: string;
  highestBidCr: number;
  winningBidCr: number | null;
  runnerUp: boolean;
}

interface TeamResult {
  id: number | string;
  name: string;
  purseRemainingCr: number;
  amountSpentCr: number;
  players: PlayerResult[];
  playersBidFor: number;
  playersBought: number;
  playersMissed: number;
  missedPlayers: MissedPlayer[];
}

interface RoomResults {
  auctionStatus: string;
  teams: TeamResult[];
}

function money(amount: number | null) {
  return amount == null ? 'Not recorded' : formatPriceCr(amount);
}

function BidGroup({ title, players }: { title: string; players: MissedPlayer[] }) {
  return (
    <details className="bid-group" open={players.length > 0}>
      <summary>{title} <span>{players.length}</span></summary>
      {players.length === 0 ? <p className="results-note">No players in this category.</p> : (
        <table className="results-table" aria-label={title}>
          <thead><tr><th>Player</th><th>Highest bid</th><th>Winning bid</th></tr></thead>
          <tbody>
            {players.map(p => (
              <tr key={p.id}>
                <th scope="row">{p.name}</th>
                <td>{money(p.highestBidCr)}</td>
                <td>{p.winningBidCr == null ? 'Unsold' : money(p.winningBidCr)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </details>
  );
}

function AuctionBids({ team }: { team: TeamResult }) {
  const close = team.missedPlayers.filter(p => p.runnerUp);
  const earlier = team.missedPlayers.filter(p => !p.runnerUp);
  return (
    <section className="results-panel bid-summary" aria-labelledby="bid-heading">
      <h2 id="bid-heading">{team.name} · Auction bids</h2>
      <dl className="results-stats">
        <div><dt>Players bid for</dt><dd>{team.playersBidFor}</dd></div>
        <div><dt>Players bought</dt><dd>{team.playersBought}</dd></div>
        <div><dt>Missed out on</dt><dd>{team.playersMissed}</dd></div>
      </dl>
      {team.playersMissed > 0 ? (
        <>
          <BidGroup title="Missed by one bid" players={close} />
          <BidGroup title="Outbid earlier" players={earlier} />
        </>
      ) : <p className="results-note">No missed bids recorded.</p>}
    </section>
  );
}

function Squad({ team, ended }: { team: TeamResult; ended: boolean }) {
  return (
    <>
      <section className="results-panel results-players" aria-labelledby="squad-heading">
        <div className="squad-scoreboard">
          <div className="squad-identity">
            <span aria-hidden="true">{team.name.slice(0, 2).toUpperCase()}</span>
            <div><h2 id="squad-heading">{team.name}</h2><p>Current squad</p></div>
          </div>
          <dl className="results-stats">
            <div><dt><WalletIcon />Purse remaining</dt><dd>{money(team.purseRemainingCr)}</dd></div>
            <div><dt><BanknotesIcon />Amount spent</dt><dd>{money(team.amountSpentCr)}</dd></div>
            <div><dt><UsersIcon />Squad size</dt><dd>{team.players.length}</dd></div>
          </dl>
        </div>
        {team.players.length === 0 ? <p className="results-note">No players on this team.</p> : (
          <table className="results-table" aria-label={team.name + ' current squad'}>
            <thead>
              <tr><th>Player</th><th className="col-role">Role</th><th>Base price</th><th>Final bid</th></tr>
            </thead>
            <tbody>
              {team.players.map((p, index) => (
                <tr className="results-player-row" key={p.id}>
                  <th scope="row">
                    <span className="player-number" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
                    <span>{p.name}</span>
                    <small className="mobile-role">{p.role || 'Role unavailable'}</small>
                  </th>
                  <td className="col-role"><span>{p.role || 'Role unavailable'}</span></td>
                  <td className="col-base">{money(p.basePriceCr)}</td>
                  <td className="col-final">{money(p.soldPriceCr)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
      {ended && team.missedPlayers && <AuctionBids key={team.id} team={team} />}
    </>
  );
}

function Results({ roomId }: { roomId: string }) {
  const [data, setData] = useState<RoomResults | null>(null);
  const ownTeamId = useRef('');
  const { profile } = useGoogleSession();
  const linkedName = profile?.rooms.find(r => r.roomCode === roomId && r.role === 'PARTICIPANT')?.displayName;
  const [selectedTeamId, setSelectedTeamId] = useState('');
  const selectOwnTeam = useCallback((teamId: string) => {
    ownTeamId.current = teamId;
    setSelectedTeamId(teamId);
  }, []);
  const [params, setParams] = useSearchParams();
  const section = params.get('view');
  const ended = data?.auctionStatus === 'ENDED';
  const view: ResultsView = section === 'squad' || section === 'schedule' || section === 'management'
    || (ended && (section === 'leaderboard' || section === 'trades' || section === 'picks')) ? section : null;
  const [accessOpen, setAccessOpen] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const res = await fetch(buildApiUrl(`/api/rooms/${roomId}/results`), { signal: controller.signal });
        if (!res.ok) {
          setError(res.status === 404 ? 'Room not found. Check the room ID.' : 'Could not load room results.');
          return;
        }
        const json: RoomResults = await res.json();
        const own = json.teams.find(t => t.name.toLowerCase() === linkedName?.toLowerCase());
        ownTeamId.current = own ? String(own.id) : '';
        setSelectedTeamId(ownTeamId.current || String(json.teams[0]?.id ?? ''));
        setData(json);
      } catch {
        if (!controller.signal.aborted) setError('Could not load the results. Check your connection.');
      }
    }
    void load();
    return () => controller.abort();
  }, [roomId, linkedName]);

  // Trades move players, while spending and bid history stay with the original team.
  const updateSquads = useCallback((teams: TeamWithPlayers[]) => {
    setData(previous => {
      if (!previous) return previous;
      const known = new Map(previous.teams.flatMap(t => t.players.map(p => [p.id, p] as const)));
      const updated = previous.teams.map(team => {
        const live = teams.find(t => t.id === String(team.id));
        if (!live) return team;
        const players = live.players.map(p => {
          const saved = known.get(p.id);
          return {
            id: p.id, name: p.name, role: p.role || saved?.role || null,
            basePriceCr: p.basePriceCr > 0 ? p.basePriceCr : saved?.basePriceCr ?? null,
            soldPriceCr: p.soldPriceCr ?? saved?.soldPriceCr ?? null,
          };
        });
        return { ...team, players };
      });
      return { ...previous, teams: updated };
    });
  }, []);

  function changeView(next: ResultsView) {
    if (next === 'squad' && ownTeamId.current) setSelectedTeamId(ownTeamId.current);
    setParams(next ? { view: next } : {}, { replace: true });
  }

  const selected = data?.teams.find(t => String(t.id) === selectedTeamId);
  return (
    <main className="results-main">
      <header className="results-heading">
        <Link to="/"><ArrowLeftIcon />Home</Link>
        <div><h1>Room results</h1><span>{roomId.toUpperCase()}</span></div>
        {ended && selected && (
          <button type="button" aria-label="Room access" aria-expanded={accessOpen}
            onClick={() => setAccessOpen(open => !open)}>
            <Cog6ToothIcon /><span>Room access</span>
          </button>
        )}
      </header>
      <GoogleAccountBar />
      {error ? <p className="results-error" role="alert">{error}</p>
        : !data ? <p role="status">Loading room results…</p>
        : (
          <>
            <SquadWorkspace key={profile?.email} ended={ended} roomId={roomId} view={view} onView={changeView}
              accessOpen={accessOpen} onSquads={updateSquads} onTeamJoined={selectOwnTeam} />
            {view === 'leaderboard' && <Leaderboard roomId={roomId} teams={data.teams} />}
            {!selected && (view === null || view === 'squad') && (
              <p className="results-note">No teams have joined this room yet.</p>
            )}
            {view === 'squad' && selected && (
              <>
                <nav className="results-teams-strip" aria-label="View team">
                  {data.teams.map(team => (
                    <button key={team.id} type="button" className="results-team-chip"
                      aria-pressed={selectedTeamId === String(team.id)}
                      onClick={() => setSelectedTeamId(String(team.id))}>
                      {team.name}
                    </button>
                  ))}
                </nav>
                <Squad team={selected} ended={ended} />
              </>
            )}
          </>
        )}
    </main>
  );
}

export default function RoomResultsPage() {
  const roomId = useParams<{ roomId: string }>().roomId?.toLowerCase();
  if (!roomId || !/^[a-z0-9_-]+$/.test(roomId)) return <Link to="/">Invalid room. Go home</Link>;
  return <Results key={roomId} roomId={roomId} />;
}
