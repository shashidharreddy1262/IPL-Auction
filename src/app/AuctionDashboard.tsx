import { setNumberOf } from './auctionSets';
import { wplTeamLogos } from '../data/teamLogos';
import type { League } from './leagues';
import { useCallback, useMemo, useRef, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import RoomLeavePrompt from './RoomLeavePrompt';
import RoomControls, { type AuctionStatus } from './RoomControls';
import { useAuctionConnection } from './useAuctionConnection';
import { ArrowLeftIcon, CheckIcon, DocumentDuplicateIcon, ShareIcon, UserCircleIcon, UserGroupIcon } from '@heroicons/react/24/outline';

import { initialTeams, TEAM_BUDGET_CR, CUSTOM_TEAM_COLORS } from '../data/teams';
import { auctionSets } from '../data/sets';
import type { Player, PlayerFromApi, TeamWithPlayers } from '../types';

import { getNextBid, MAX_PLAYERS_PER_TEAM } from '../utils/auction';

import AvailablePlayersPanel from '../components/AvailablePlayersPanel/AvailablePlayersPanel';
import AuctionPanel from '../components/AuctionPanel/AuctionPanel';
import UnsoldPlayersPanel from '../components/UnsoldPlayersPanel/UnsoldPlayersPanel';
import TeamsPanel from '../components/TeamsPanel/TeamsPanel';
import './BoosterDeck.css';
import './AuctionDashboard.css';
import type { ToastData } from '../components/Toast/Toast';
import { headerTeamLogosLeft, headerTeamLogosRight } from '../data/headerFooterLogos';

const TEAM_DEFAULTS_BY_KEY: Record<string, TeamWithPlayers> = initialTeams.reduce(
  (acc, team) => {
    const nameKey = team.name.toLowerCase();
    const shortKey = team.shortName.toLowerCase();
    acc[nameKey] = team;
    acc[shortKey] = team;
    return acc;
  },
  {} as Record<string, TeamWithPlayers>
);

/** Map backend role (Batter, Wicket Keeper) to frontend PlayerRole */
function normalizeRole(role: string | undefined): Player['role'] {
  const r = (role ?? '').trim();
  if (r === 'Batter') return 'Batsman';
  if (r === 'Wicket Keeper') return 'Wicket-Keeper';
  if (r === 'Batsman' || r === 'Bowler' || r === 'All-Rounder' || r === 'Wicket-Keeper') return r as Player['role'];
  return 'Batsman';
}

function normalizePlayerFromApi(p: PlayerFromApi): Player {
  const setId = p.setId === 'reauction' ? 'reauction' : `set_${setNumberOf(p)}`;
  const basePriceCr =
    typeof p.base_price_cr === 'number' && Number.isFinite(p.base_price_cr)
      ? p.base_price_cr
      : typeof p.basePriceCr === 'number' && Number.isFinite(p.basePriceCr)
        ? p.basePriceCr
        : 0;
  return {
    id: String(p.id ?? ''),
    name: String(p.name ?? ''),
    role: normalizeRole(p.role),
    country: String(p.country ?? ''),
    basePriceCr,
    status: 'available',
    setId,
    season: p.season,
    contractPriceCr: p.contractPriceCr,
    setContains: p.setContains ?? p.set_contains ?? '',
    franchise: p.franchise != null ? String(p.franchise) : undefined,
    capped: p.capped === 1 || p.capped === true,
  };
}

/** Build auction sets from raw API players: unique set_number + set_contains from DB, plus Re-auction. Supports both snake_case and camelCase. */
function buildSetsFromApiPlayers(apiPlayers: PlayerFromApi[]): { id: string; name: string }[] {
  const bySetNumber = new Map<number, string>();
  for (const p of apiPlayers) {
    if (p.setId === 'reauction') continue;
    const n = setNumberOf(p);
    const label = (p.set_contains ?? p.setContains ?? '').trim();
    if (!bySetNumber.get(n)) bySetNumber.set(n, label);
  }
  const setIds = Array.from(bySetNumber.keys()).sort((a, b) => a - b);
  const sets = setIds.map((n) => ({
    id: `set_${n}`,
    name: bySetNumber.get(n) ? `Set ${n} – ${bySetNumber.get(n)}` : `Set ${n}`,
  }));
  sets.push({ id: 'reauction', name: 'Re-auction (Unsold)' });
  return sets;
}

interface AuctionDashboardProps {
  roomId: string;
  role: 'AUCTIONEER' | 'PARTICIPANT';
  userName: string;
  email?: string;
  onJoinFailed: (message: string, code?: string) => void;
}

function AuctionDashboard({ roomId, role, userName, email, onJoinFailed }: AuctionDashboardProps) {
  const [availablePlayers, setAvailablePlayers] = useState<Player[]>([]);
  const [league, setLeague] = useState<League>('IPL');
  const [season, setSeason] = useState<number>();
  const [limits, setLimits] = useState({ minPlayersPerTeam: 20, maxPlayersPerTeam: 25 });
  const [participantCount, setParticipantCount] = useState<number | null>(null);
  const [roomStateLoaded, setRoomStateLoaded] = useState(false);
  const [unsoldPlayers, setUnsoldPlayers] = useState<Player[]>([]);
  // Start with no teams; they will be loaded from backend state to avoid flashing default 10 teams on refresh
  const [teams, setTeams] = useState<TeamWithPlayers[]>([]);
  /** Build set labels from the restored room rather than the global player catalog. */
  const [auctionSetsFromData, setAuctionSetsFromData] = useState<{ id: string; name: string }[]>(() => [
    ...auctionSets,
  ]);
  const [selectedSetId, setSelectedSetId] = useState<string>(auctionSets[0]?.id ?? '');
  const [poolView, setPoolView] = useState<'available' | 'unsold'>('available');
  const [copyState, setCopyState] = useState<'ready' | 'copied' | 'failed'>('ready');
  const [toast, setToast] = useState<ToastData | null>(null);
  const [status, setStatus] = useState<AuctionStatus>('NOT_STARTED');
  const auctionStarted = status !== 'NOT_STARTED';

  const [currentPlayer, setCurrentPlayer] = useState<Player | null>(null);
  const [currentBidCr, setCurrentBidCr] = useState<number | null>(null);
  const [currentBidTeamId, setCurrentBidTeamId] = useState<string | null>(null);
  const initialized = useRef(false);
  /** Track previous live player/current bid state so sold/unsold toasts can be shown from shared backend state */
  const currentPlayerRef = useRef<Player | null>(null);
  const lastResolvedToastPlayerIdRef = useRef<string | null>(null);

  interface BackendAuctionState {
    roomId?: string;
    league: League;
    participantCount?: number | null;
    minPlayersPerTeam: number;
    maxPlayersPerTeam: number;
    auctionStatus: AuctionStatus;
    currentPlayer?: Player | null;
    currentBid?: number | string | null;
    current_bid?: number | string | null;
    highestBidderTeamId?: string | number | null;
    highest_bidder_team_id?: string | null;
    availablePlayers?: Player[];
    unsoldPlayers?: Player[];
    teams?: TeamWithPlayers[];
  }

  const applyBackendState = useCallback(
    (state: BackendAuctionState) => {
      setLeague(state.league ?? 'IPL');
      const rawAvailable = state.availablePlayers ?? [];
      const nextAvailable = rawAvailable.map(normalizePlayerFromApi);
      if (!initialized.current || state.auctionStatus === 'NOT_STARTED') {
        initialized.current = true;
        const pool = [...rawAvailable, ...(state.unsoldPlayers ?? []), ...(state.currentPlayer ? [state.currentPlayer] : [])];
        const list = buildSetsFromApiPlayers(pool);
        const year = pool.find(p => p.season)?.season ?? state.teams?.flatMap(t => t.players).find(p => p.season)?.season;
        if (year) setSeason(year);
        setAuctionSetsFromData(list);
        const remaining = new Set(nextAvailable.map(player => player.setId));
        const first = list.find(set => remaining.has(set.id));
        setSelectedSetId(first?.id ?? nextAvailable[0]?.setId ?? auctionSets[0].id);
      }
      const nextUnsold = state.unsoldPlayers ?? [];
      const rawTeams = state.teams ?? [];

      const nextTeams: TeamWithPlayers[] = rawTeams.map((team, index) => {
        const rawNameKey = team.name?.trim().toLowerCase();
        const rawShortKey = team.shortName?.trim?.().toLowerCase?.();
        const defaults =
          (rawNameKey && TEAM_DEFAULTS_BY_KEY[rawNameKey]) ||
          (rawShortKey && TEAM_DEFAULTS_BY_KEY[rawShortKey]) ||
          undefined;

        const budgetCr =
          typeof team.budgetCr === 'number' && Number.isFinite(team.budgetCr)
            ? team.budgetCr
            : defaults?.budgetCr ?? TEAM_BUDGET_CR;

        const maxPlayers =
          typeof team.maxPlayers === 'number' && team.maxPlayers > 0
            ? team.maxPlayers
            : defaults?.maxPlayers ?? MAX_PLAYERS_PER_TEAM;

        let primaryColor = team.primaryColor;
        let secondaryColor = team.secondaryColor;

        if (!primaryColor || !secondaryColor) {
          if (defaults) {
            primaryColor = defaults.primaryColor;
            secondaryColor = defaults.secondaryColor;
          } else {
            const [primary, secondary] = CUSTOM_TEAM_COLORS[index % CUSTOM_TEAM_COLORS.length];
            primaryColor = primary;
            secondaryColor = secondary;
          }
        }

        return {
          ...defaults,
          ...team,
          id: String(team.id),
          budgetCr,
          maxPlayers,
          primaryColor,
          secondaryColor,
        };
      });

      const previousPlayer = currentPlayerRef.current;
      const nextCurrentPlayer = state.currentPlayer ?? null;
      if (nextCurrentPlayer) {
        lastResolvedToastPlayerIdRef.current = null;
      }
      setAvailablePlayers(nextAvailable);
      setUnsoldPlayers(nextUnsold);
      setTeams(nextTeams);
      currentPlayerRef.current = nextCurrentPlayer;
      setCurrentPlayer(nextCurrentPlayer);
      const rawBid = state.currentBid ?? state.current_bid;
      const bidder = state.highestBidderTeamId ?? state.highest_bidder_team_id;
      setCurrentBidTeamId(bidder == null ? null : String(bidder));
      setCurrentBidCr(rawBid == null ? null : Number(rawBid));
      setLimits({ minPlayersPerTeam: state.minPlayersPerTeam, maxPlayersPerTeam: state.maxPlayersPerTeam });
      setParticipantCount(state.participantCount ?? null);
      setStatus(state.auctionStatus);
      setRoomStateLoaded(true);

      // Show sold/unsold toast for everyone from backend-driven room state transition.
      if (
        previousPlayer &&
        !nextCurrentPlayer &&
        state.auctionStatus === 'RUNNING' &&
        lastResolvedToastPlayerIdRef.current !== String(previousPlayer.id)
      ) {
        const previousPlayerId = String(previousPlayer.id);
        const becameUnsold = nextUnsold.some((player) => String(player.id) === previousPlayerId);
        const soldTeam = nextTeams.find((team) =>
          team.players.some((player) => String(player.id) === previousPlayerId)
        );
        const soldPlayer = soldTeam?.players.find((player) => String(player.id) === previousPlayerId);

        if (becameUnsold) {
          lastResolvedToastPlayerIdRef.current = previousPlayerId;
          setToast({
            type: 'unsold',
            playerName: previousPlayer.name,
          });
        } else if (soldTeam) {
          lastResolvedToastPlayerIdRef.current = previousPlayerId;
          setToast({
            type: 'sold',
            playerName: soldPlayer?.name ?? previousPlayer.name,
            teamName: soldTeam.shortName || soldTeam.name,
            priceCr: soldPlayer?.soldPriceCr,
          });
        }
      }

    },
    []
  );

  const socket = useAuctionConnection({ roomId, role, userName, email, onJoinFailed, onState: applyBackendState });
  const { publish, myTeamId } = socket;
  const controlsDisabled = socket.connection !== 'Connected' || status === 'PAUSED';

  const handleCopyRoomLink = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(window.location.origin + '/room/' + roomId);
      setCopyState('copied');
    } catch {
      setCopyState('failed');
    }
    window.setTimeout(() => setCopyState('ready'), 3000);
  }, [roomId]);

  const handleShareWhatsApp = useCallback(() => {
    if (!roomId) return;
    const baseUrl = window.location.origin;
    const link = `${baseUrl}/room/${roomId}`;
    const message = `Join my ${league} Fantasy Auction room: ${roomId}\n${link}`;
    const url = `https://wa.me/?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  }, [roomId, league]);

  const availableInSelectedSet = useMemo(() => {
    if (!selectedSetId) return availablePlayers;
    return availablePlayers.filter(p => p.setId === selectedSetId);
  }, [availablePlayers, selectedSetId]);

  const selectedSet = auctionSetsFromData.find((s) => s.id === selectedSetId);
  const currentSetCompleted = auctionStarted && !currentPlayer && availableInSelectedSet.length === 0 && selectedSetId;

  const isPlayerInAuction = useMemo(
    () => (playerId: string) => currentPlayer?.id === playerId,
    [currentPlayer]
  );

  const handleStartAuctionForPlayer = (playerId: string) => {
    if (role === 'AUCTIONEER') publish('select-player', { playerId });
  };

  const handleTeamBid = (teamId: string) => {
    if (role !== 'PARTICIPANT' || !currentPlayer || teamId !== myTeamId) return;
    publish('place-bid', {
      playerId: currentPlayer.id,
      teamId,
      bidAmount: getNextBid(currentBidTeamId ? currentBidCr : null, currentPlayer.basePriceCr),
    });
  };

  const handleAddUnsoldBackToPool = (playerId: string) => {
    if (role !== 'AUCTIONEER') return;
    publish('add-back-to-pool', { playerId });
    setSelectedSetId('reauction');
  };

  const handleReAuctionUnsold = () => {
    unsoldPlayers.forEach(player => handleAddUnsoldBackToPool(player.id));
  };

  const handleSellToTeam = (teamId: string) => {
    if (role === 'AUCTIONEER' && teamId === currentBidTeamId) publish('sell-player');
  };
  const handleDismissToast = useCallback(() => setToast(null), []);

  if (!roomStateLoaded) return (
    <main className="auction-desk room-connecting">
      <p role="status">{socket.connection === 'Reconnecting' ? 'Reconnecting to the auction…' : 'Connecting to the auction…'}</p>
      <Link to="/"><ArrowLeftIcon aria-hidden="true" />Back home</Link>
    </main>
  );
  if (status === 'ENDED') return <Navigate to="/" replace state={{ endedRoomId: roomId, league }} />;

  const host = role === 'AUCTIONEER';
  const sold = teams.reduce((sum, team) => sum + team.players.length, 0);
  const roomCode = <div className="desk-code"><span>Room ID</span><strong>{roomId.toUpperCase()}</strong></div>;
  const invitation = (
    <div className="desk-invite">
      <span className="desk-kicker"><UserGroupIcon aria-hidden="true" />Invite your league</span>
      {roomCode}
      <p>Share this ID or the room link with everyone joining the auction.</p>
      <div className="invite-actions">
        <button type="button" onClick={handleCopyRoomLink}>
          {copyState === 'copied' ? <CheckIcon aria-hidden="true" /> : <DocumentDuplicateIcon aria-hidden="true" />}
          <span aria-live="polite">{copyState === 'copied' ? 'Copied' : 'Copy link'}</span>
        </button>
        <button type="button" onClick={handleShareWhatsApp}><ShareIcon aria-hidden="true" />WhatsApp</button>
      </div>
      {copyState === 'failed' && <small role="alert">Copy unavailable. Share the room ID above.</small>}
    </div>
  );

  return (
    <div className="auction-desk">
      <RoomLeavePrompt status={status} host={host} />
      <div className="desk-shell">
        <header className="desk-header">
          <div className="desk-brand">
            <Link to="/" state={{ league }} aria-label="Home" title="Home"><ArrowLeftIcon aria-hidden="true" /></Link>
            <div>
              <span className="desk-kicker">{league} {season} · Fantasy league</span>
              <h1>Auction <em>room</em></h1>
            </div>
          </div>
          {auctionStarted && roomCode}
          <div className="desk-identity">
            <UserCircleIcon aria-hidden="true" />
            <span><strong>{userName}</strong><small>{host ? 'Auctioneer' : 'Participant'}</small></span>
          </div>
        </header>
        <RoomControls
          roomId={roomId} host={host} status={status} limits={limits} teams={teams} socket={socket}
          hasLivePlayer={!!currentPlayer}
        />
        <main className="desk-body">
          <div className={auctionStarted ? 'desk-floor' : 'desk-floor lobby'}>
            <div className="desk-stage" inert={controlsDisabled}>
              <AuctionPanel
                league={league}
                auctionStarted={auctionStarted}
                roomStateLoaded={roomStateLoaded}
                participantCount={participantCount}
                limits={limits}
                onStartAuction={() => publish('start')}
                onSelectPlayer={handleStartAuctionForPlayer}
                isAuctioneer={role === 'AUCTIONEER'}
                currentPlayer={currentPlayer}
                currentBidCr={currentBidCr}
                teams={teams}
                currentBidTeamId={currentBidTeamId}
                selectedSellTeamId={currentBidTeamId ?? ''}
                onBid={handleTeamBid}
                onSellToTeam={handleSellToTeam}
                onUnsold={() => publish('unsell-player')}
                selectedSetName={selectedSet?.name}
                currentSetCompleted={!!currentSetCompleted}
                toast={toast}
                onDismissToast={handleDismissToast}
                role={role}
                myTeamId={myTeamId}
              />
            </div>
            {!auctionStarted ? <section className="desk-panel desk-welcome" aria-label="Room invitation">
              {invitation}
              <div className="desk-clubs" aria-hidden="true">
                {(league === 'WPL' ? Object.values(wplTeamLogos) : [...headerTeamLogosLeft, ...headerTeamLogosRight])
                  .map(src => <img key={src} alt="" src={src} />)}
              </div>
            </section> : (
              <section className="desk-panel desk-pool" aria-label="Player pool" inert={controlsDisabled}>
                <div className="pool-switch" role="group" aria-label="Player lists">
                  <button type="button" aria-pressed={poolView === 'available'} onClick={() => setPoolView('available')}>
                    Available <span>{availablePlayers.length}</span>
                  </button>
                  <button type="button" aria-pressed={poolView === 'unsold'} onClick={() => setPoolView('unsold')}>
                    Unsold <span>{unsoldPlayers.length}</span>
                  </button>
                </div>
                <div className="desk-list-pane" hidden={poolView !== 'available'}>
                  <AvailablePlayersPanel
                    key={selectedSetId}
                    players={availableInSelectedSet}
                    onStartAuction={handleStartAuctionForPlayer}
                    isPlayerInAuction={isPlayerInAuction}
                    auctionStarted={auctionStarted}
                    selectedSetId={selectedSetId}
                    onSetIdChange={setSelectedSetId}
                    sets={auctionSetsFromData}
                    hasPlayerInAuction={!!currentPlayer}
                    isAuctioneer={role === 'AUCTIONEER'}
                  />
                </div>
                <div className="desk-list-pane" hidden={poolView !== 'unsold'}>
                  <UnsoldPlayersPanel
                    players={unsoldPlayers}
                    onReAuctionAll={() => { handleReAuctionUnsold(); setPoolView('available'); }}
                    onAddBackToPool={id => { handleAddUnsoldBackToPool(id); setPoolView('available'); }}
                    auctionStarted={auctionStarted}
                    toastVisible={!!toast}
                    isAuctioneer={role === 'AUCTIONEER'}
                  />
                </div>
              </section>
            )}
          </div>
          <section className="desk-teams" inert={controlsDisabled}>
            <div className="desk-section-title">
              <h2><UserGroupIcon aria-hidden="true" />Teams</h2>
              {auctionStarted ? <span>{sold} sold · {unsoldPlayers.length} unsold</span> : host && (
                <span className="desk-registration" aria-live="polite" aria-atomic="true">
                  {teams.length}/{participantCount ?? 10} teams registered
                </span>
              )}
            </div>
            <TeamsPanel
              minPlayersPerTeam={limits.minPlayersPerTeam}
              teams={teams}
              auctionStarted={auctionStarted}
              ended={false}
              currentPlayer={currentPlayer}
              currentBidCr={currentBidCr}
              currentBidTeamId={currentBidTeamId}
              onTeamBid={handleTeamBid}
              onSellToTeam={handleSellToTeam}
              role={role}
              myTeamId={myTeamId}
            />
          </section>
        </main>
      </div>
    </div>
  );
}

export default AuctionDashboard;
