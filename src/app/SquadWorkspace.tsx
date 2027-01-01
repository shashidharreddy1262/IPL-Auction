import { useGoogleSession } from './googleSession';
import { useCallback, useEffect, useState } from 'react';
import { AdjustmentsHorizontalIcon, CalendarDaysIcon, ArrowsRightLeftIcon, StarIcon, TrophyIcon, UsersIcon, WrenchScrewdriverIcon } from '@heroicons/react/24/outline';
import type { Player, TeamWithPlayers } from '../types';
import type { RoomRole, ResultsView } from './roomAccess';
import { useAuctionConnection, usePublicSquads } from './useAuctionConnection';
import RoomControls, { type SquadLimits } from './RoomControls';
import { IPL_SEASON } from './useFixtures';
import FixturePanel from './FixturePanel';
import WeeklyPicks from './WeeklyPicks';
import FantasyRules from './FantasyRules';
import TradingWindow from './TradingWindow';
import PlayerManager from './PlayerManager';
import type { League } from './leagues';
import './SquadTools.css';

interface Props {
  league: League;
  management: boolean;
  hasFixtures: boolean;
  ended: boolean;
  view: ResultsView;
  accessOpen: boolean;
  onView: (view: ResultsView) => void;
  roomId: string;
  onTeamJoined: (teamId: string) => void;
  onSquads: (teams: TeamWithPlayers[]) => void;
}

interface SquadState extends SquadLimits {
  league: League;
  auctionStatus: string;
  teams: TeamWithPlayers[];
  availablePlayers: Player[];
  unsoldPlayers: Player[];
}

interface Seat {
  role: RoomRole;
  userName: string;
}

function ConnectedSquad({ roomId, view, accessOpen, hasFixtures, seat, onSquads, onTeamJoined, onJoinFailed }: Omit<Props, 'onView' | 'ended' | 'management' | 'league'> & {
  seat: Seat;
  onJoinFailed: (reason: string) => void;
}) {
  const [state, setState] = useState<SquadState>();
  const onState = useCallback((next: SquadState) => {
    const teams = next.teams.map(t => ({ ...t, id: String(t.id) }));
    setState({ ...next, teams });
    onSquads(teams);
  }, [onSquads]);
  const socket = useAuctionConnection({ roomId, ...seat, onJoinFailed, onState, onTeamJoined, results: true });
  const host = seat.role === 'AUCTIONEER';
  const loadingPanel = (view === 'picks' && !host && !socket.schedule) || (view === 'trades' && !socket.trades);
  const waiting = !state || (socket.connection === 'Connected' && loadingPanel);
  useEffect(() => {
    if (!waiting) return;
    const timer = window.setTimeout(() => {
      onJoinFailed('The room took too long to respond. Check your connection and try again.');
    }, 20000);
    return () => window.clearTimeout(timer);
  }, [waiting, onJoinFailed]);
  if (!state) return <p role="status">{socket.connection} as {seat.userName}…</p>;
  const { teams, availablePlayers, unsoldPlayers } = state;
  return (
    <>
      {accessOpen
        ? <RoomControls roomId={roomId} status="ENDED" host={host} teams={teams} limits={state} socket={socket} />
        : <>
          {socket.connection !== 'Connected' && <p role="status">Reconnecting to your room…</p>}
          {socket.error && <p className="results-error" role="alert">{socket.error}</p>}
        </>}
      <div inert={socket.connection !== 'Connected'}>
        {view === 'picks' && (host
          ? <PlayerManager league={state.league} socket={socket} teams={teams} pool={availablePlayers} unsold={unsoldPlayers} ended />
          : <WeeklyPicks league={state.league} hasFixtures={hasFixtures} socket={socket} team={teams.find(t => t.id === socket.myTeamId)} roomId={roomId} />)}
        {view === 'trades' && <TradingWindow socket={socket} host={host} hasFixtures={hasFixtures} teams={teams} limits={state} />}
      </div>
    </>
  );
}

export default function SquadWorkspace({ roomId, league, ended, view, management, hasFixtures, accessOpen, onView, onSquads, onTeamJoined }: Props) {
  const { profile } = useGoogleSession();
  const signedIn = Boolean(profile?.sessionKey);
  const linked = profile?.rooms.find(r => r.roomCode === roomId);
  const [error, setError] = useState('');
  const needsSeat = accessOpen || view === 'picks' || view === 'trades';
  const seat = linked && { role: linked.role, userName: linked.displayName };

  usePublicSquads(roomId, view === 'squad' && !(accessOpen && seat && !error), onSquads);
  const host = seat?.role === 'AUCTIONEER';
  const sections = [
    { id: 'squad', title: host ? 'Squads' : 'My squad', detail: 'Players & auction bids', Icon: UsersIcon },
    {
      id: 'picks',
      title: host ? 'Manage players' : 'Booster cards',
      detail: host ? 'Squad replacements' : 'Weekly & single-use cards',
      Icon: host ? WrenchScrewdriverIcon : StarIcon,
    },
    { id: 'trades', title: 'Trading window', detail: 'Offers, votes & history', Icon: ArrowsRightLeftIcon },
    { id: 'leaderboard', title: 'Leaderboard', detail: 'Fantasy points & ranks', Icon: TrophyIcon },
    { id: 'rules', title: 'Fantasy rules', detail: 'Defaults & room scoring', Icon: AdjustmentsHorizontalIcon },
    { id: 'schedule', title: league + ' ' + IPL_SEASON + ' schedule', detail: host ? 'Matches & week dates' : 'Matches, venues & times', Icon: CalendarDaysIcon },
  ] as const;

  return (
    <>
      {(!management || ended || hasFixtures) && <nav className="results-nav" aria-label="Room sections">
        {sections.filter(({ id }) => {
          if (id === 'schedule' && !hasFixtures) return false;
          if (!ended && id !== 'squad' && id !== 'schedule' && id !== 'rules') return false;
          return management === (id === 'picks' || id === 'trades' || id === 'schedule');
        }).map(({ id, title, detail, Icon }) => (
          <button type="button" key={id} aria-pressed={view === id} onClick={() => onView(id)}>
            <Icon aria-hidden="true" />
            <span>{title}<small>{detail}</small></span>
          </button>
        ))}
      </nav>}
      {view === 'rules' && <FantasyRules roomId={roomId} sessionKey={host ? profile?.sessionKey : null} />}
      {view === 'schedule' && <FixturePanel league={league} roomId={roomId} sessionKey={host ? profile?.sessionKey : null} />}
      {needsSeat && (seat && !error ? (
        <ConnectedSquad roomId={roomId} hasFixtures={hasFixtures} view={view} accessOpen={accessOpen} seat={seat} onSquads={onSquads}
          onTeamJoined={onTeamJoined} onJoinFailed={setError} />
      ) : (
        <section className="squad-tools">
          {error ? (
            <>
              <p role="alert" className="squad-feedback">{error}</p>
              <button className="squad-primary" onClick={() => setError('')}>Try again</button>
            </>
          ) : (
            <p>{signedIn
              ? 'This account has no team or auctioneer role in this room. Sign in with the account you used for the auction.'
              : 'Sign in above with the Google account you used for the auction.'}</p>
          )}
        </section>
      ))}
    </>
  );
}
