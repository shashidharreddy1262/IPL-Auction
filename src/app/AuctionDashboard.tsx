import { useCallback, useMemo, useRef, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import PlayerManager from './PlayerManager';
import './SquadTools.css';
import RoomControls, { type AuctionStatus } from './RoomControls';
import { useAuctionConnection } from './useAuctionConnection';
import { DocumentDuplicateIcon, ShareIcon } from '@heroicons/react/24/outline';

import { initialTeams, TEAM_BUDGET_CR, CUSTOM_TEAM_COLORS } from '../data/teams';
import { auctionSets } from '../data/sets';
import type { Player, PlayerFromApi, TeamWithPlayers } from '../types';

import { getNextBid, MAX_PLAYERS_PER_TEAM } from '../utils/auction';

import AvailablePlayersPanel from '../components/AvailablePlayersPanel/AvailablePlayersPanel';
import AuctionPanel from '../components/AuctionPanel/AuctionPanel';
import UnsoldPlayersPanel from '../components/UnsoldPlayersPanel/UnsoldPlayersPanel';
import TeamsPanel from '../components/TeamsPanel/TeamsPanel';
import RulesModal from '../components/RulesModal/RulesModal';
import type { ToastData } from '../components/Toast/Toast';
import { headerFooterAssets, headerTeamLogosLeft, headerTeamLogosRight } from '../data/headerFooterLogos';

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

// Older catalog rows may have a set ID but no numeric order.
function setNumberOf(p: PlayerFromApi) {
  const number = p.set_number ?? p.setNumber;
  if (number != null && Number.isFinite(number)) return number;
  if (p.setId === 'batsmen') return 2;
  return Number(p.setId?.match(/^set_?(\d+)$/)?.[1] ?? 1);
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
  const [season, setSeason] = useState<number>();
  const [limits, setLimits] = useState({ minPlayersPerTeam: 20, maxPlayersPerTeam: 25 });
  const [roomStateLoaded, setRoomStateLoaded] = useState(false);
  const [unsoldPlayers, setUnsoldPlayers] = useState<Player[]>([]);
  // Start with no teams; they will be loaded from backend state to avoid flashing default 10 teams on refresh
  const [teams, setTeams] = useState<TeamWithPlayers[]>([]);
  /** Build set labels from the restored room rather than the global player catalog. */
  const [auctionSetsFromData, setAuctionSetsFromData] = useState<{ id: string; name: string }[]>(() => [
    ...auctionSets,
  ]);
  const [selectedSetId, setSelectedSetId] = useState<string>(auctionSets[0]?.id ?? '');
  const [showRules, setShowRules] = useState(false);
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

  const handleCopyRoomLink = useCallback(() => {
    if (!roomId) return;
    const baseUrl = window.location.origin;
    const link = `${baseUrl}/room/${roomId}`;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(link).catch(() => {
        // ignore clipboard errors
      });
    }
  }, [roomId]);

  const handleShareWhatsApp = useCallback(() => {
    if (!roomId) return;
    const baseUrl = window.location.origin;
    const link = `${baseUrl}/room/${roomId}`;
    const message = `Join my IPL Fantasy Auction room: ${roomId}\n${link}`;
    const url = `https://wa.me/?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  }, [roomId]);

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
    <div className="app-root">
      <p role="status">{socket.connection === 'Reconnecting' ? 'Reconnecting to the auction…' : 'Connecting to the auction…'}</p>
      <Link className="room-btn room-btn--secondary" to="/">Back home</Link>
    </div>
  );
  if (status === 'ENDED') return <Navigate to="/" replace state={{ endedRoomId: roomId }} />;

  return (
    <div className="app-root">
      <header className="app-header">
        <div className="app-header-inner">
          <div className="app-header-logos-row">
            <div className="app-header-teams app-header-teams--left">
              {headerTeamLogosLeft.map((src, i) => (
                <img key={i} src={src} alt="" className="app-header-team-logo" />
              ))}
            </div>
            <div className="app-header-brand">
              <h1 className="app-title-main">
                <span className="app-title-main-base">IPL {season}</span>
                <span className="app-title-main-gradient">FANTASY</span>
                <span className="app-title-main-gradient">AUCTION</span>
              </h1>
            </div>
            <div className="app-header-teams app-header-teams--right">
              {headerTeamLogosRight.map((src, i) => (
                <img key={i} src={src} alt="" className="app-header-team-logo" />
              ))}
            </div>
          </div>
          <p className="app-subtitle">
            Room <strong>{roomId}</strong> · You are playing as <strong>{userName}</strong> ({role.toLowerCase()}).
          </p>
          <div className="app-header-actions">
            <div className="room-created">
              <div className="room-id-pill">
                <span className="room-id-dot" aria-hidden="true" />
                <span className="room-id-value">{roomId}</span>
              </div>
              <div className="room-share-buttons">
                <button
                  type="button"
                  className="room-btn room-btn--secondary"
                  onClick={handleCopyRoomLink}
                >
                  <DocumentDuplicateIcon className="room-btn-icon" aria-hidden="true" />
                  <span>Copy link</span>
                </button>
                <button
                  type="button"
                  className="room-btn room-btn--whatsapp"
                  onClick={handleShareWhatsApp}
                >
                  <ShareIcon className="room-btn-icon" aria-hidden="true" />
                  <span>WhatsApp</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </header>

      <RoomControls roomId={roomId} host={role === 'AUCTIONEER'} status={status} limits={limits} teams={teams} socket={socket} />
      <main className="app-main" inert={controlsDisabled}>
        {roomStateLoaded && role === 'AUCTIONEER' && status === 'NOT_STARTED' && (
          <PlayerManager socket={socket} teams={teams} pool={availablePlayers} unsold={unsoldPlayers} ended={false} />
        )}
        <div className="top-panels-carousel-wrap">
          <div className="top-panels-scroll-wrap">
          <section className="top-panels">
            <AvailablePlayersPanel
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

          <AuctionPanel
            auctionStarted={auctionStarted}
            roomStateLoaded={roomStateLoaded}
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
            onEndAuction={() => publish('end')}
            selectedSetName={selectedSet?.name}
            currentSetCompleted={!!currentSetCompleted}
            toast={toast}
            onDismissToast={handleDismissToast}
            soldImageUrl={headerFooterAssets.auctionSoldIcon}
            unsoldImageUrl={headerFooterAssets.auctionSoldIcon}
            role={role}
            myTeamId={myTeamId}
          />

          <UnsoldPlayersPanel
            players={unsoldPlayers}
            onReAuctionAll={handleReAuctionUnsold}
            onAddBackToPool={handleAddUnsoldBackToPool}
            auctionStarted={auctionStarted}
            toastVisible={!!toast}
            isAuctioneer={role === 'AUCTIONEER'}
          />
          </section>
          </div>
        </div>

        <section className="teams-section">
          <TeamsPanel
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

      <footer className="app-footer">
        <p className="app-footer-copyright">
          © 2026 IPL. All rights reserved.
        </p>
      </footer>

      <RulesModal
        isOpen={showRules}
        onClose={() => setShowRules(false)}
        iplMainLogoUrl={headerFooterAssets.iplMainLogo}
      />
    </div>
  );
}

export default AuctionDashboard;

