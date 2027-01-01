import React, { useState } from 'react';
import { BoltIcon, HandRaisedIcon, PlayIcon, SignalIcon, TrophyIcon, UserPlusIcon } from '@heroicons/react/24/outline';
import { getTeamLogoUrl } from '../../data/teamLogos';
import './AuctionPanel.css';
import type { League } from '../../app/leagues';
import type { SquadLimits } from '../../app/RoomControls';
import type { Player, TeamWithPlayers } from '../../types';
import { canTeamAfford, canTeamBidForPlayer, formatPriceCr, getNextBid } from '../../utils/auction';
import { AVAILABLE_PLAYER } from '../PlayerCard/PlayerCard';
import Toast from '../Toast/Toast';
import type { ToastData } from '../Toast/Toast';

interface AuctionPanelProps {
  league: League;
  auctionStarted: boolean;
  roomStateLoaded?: boolean;
  participantCount: number | null;
  limits: SquadLimits;
  onStartAuction: () => void;
  onSelectPlayer: (playerId: string) => void;
  currentPlayer: Player | null;
  currentBidCr: number | null;
  teams: TeamWithPlayers[];
  currentBidTeamId: string | null;
  selectedSellTeamId: string;
  onBid: (teamId: string) => void;
  onSellToTeam: (teamId: string) => void;
  onUnsold: () => void;
  selectedSetName?: string;
  currentSetCompleted: boolean;
  toast: ToastData | null;
  onDismissToast: () => void;
  isAuctioneer?: boolean;
  connectionError?: string | null;
  role?: 'AUCTIONEER' | 'PARTICIPANT';
  myTeamId?: string | null;
}

const DRAG_TYPE_LIVE_PLAYER = 'application/ipl-auction-live-player';

const AuctionPanel: React.FC<AuctionPanelProps> = ({
  league,
  auctionStarted,
  roomStateLoaded = true,
  participantCount,
  limits,
  onStartAuction,
  onSelectPlayer,
  currentPlayer,
  currentBidCr,
  teams,
  currentBidTeamId,
  selectedSellTeamId,
  onBid,
  onSellToTeam,
  onUnsold,
  selectedSetName,
  currentSetCompleted,
  toast,
  onDismissToast,
  isAuctioneer = true,
  connectionError = null,
  role = 'AUCTIONEER',
  myTeamId = null,
}) => {
  const [dragging, setDragging] = useState(false);
  const safeTeams = Array.isArray(teams) ? teams : [];
  const readyToStart = participantCount == null ? safeTeams.length > 0 : safeTeams.length === participantCount;
  const currentBidder = currentBidTeamId != null ? String(currentBidTeamId).trim().toLowerCase() : '';
  const selectedBidder = selectedSellTeamId != null ? String(selectedSellTeamId).trim().toLowerCase() : '';
  const leadingTeam =
    safeTeams.find(
      (t) =>
        String(t.id) === String(currentBidTeamId) ||
        (currentBidder && t.name?.trim().toLowerCase() === currentBidder)
    ) || null;
  const selectedTeam =
    safeTeams.find(
      (t) =>
        String(t.id) === String(selectedSellTeamId) ||
        (selectedBidder && t.name?.trim().toLowerCase() === selectedBidder)
    ) ||
    leadingTeam ||
    null;
  const effectiveSellTeamId = selectedTeam?.id ?? currentBidTeamId ?? safeTeams[0]?.id ?? '';
  const soldPrice = currentPlayer && (currentBidCr ?? currentPlayer.basePriceCr);
  // Frontend no longer blocks sell based on purse/squad; backend is source of truth.
  const canSelectedTeamAccept = !!currentBidTeamId && !!selectedTeam && !!soldPrice;

  const leadingTeamLabel = leadingTeam
    ? `${leadingTeam.shortName || leadingTeam.name || 'Team'}`
    : null;

  const isParticipantView = role === 'PARTICIPANT';
  const myTeam =
    safeTeams.find(
      (team) =>
        String(team.id) === String(myTeamId) ||
        (myTeamId != null && team.name?.trim().toLowerCase() === String(myTeamId).trim().toLowerCase())
    ) || null;
  const isOwnTeamLeading =
    isParticipantView &&
    myTeamId != null &&
    currentBidTeamId != null &&
    String(currentBidTeamId) === String(myTeamId);
  // If no leading team yet, ignore currentBidCr (backend sets it to basePriceCr on select)
  // so first bid = basePriceCr; otherwise increment from currentBidCr
  const participantNextBidCr =
    currentPlayer && isParticipantView && !!myTeamId
      ? getNextBid(currentBidTeamId ? currentBidCr : null, currentPlayer.basePriceCr)
      : null;
  const isParticipantSquadFull = !!myTeam && !canTeamBidForPlayer(myTeam);
  const isParticipantShortOnPurse =
    !!myTeam && participantNextBidCr != null && !canTeamAfford(myTeam, participantNextBidCr);
  const participantCanBid =
    isParticipantView &&
    !!myTeamId &&
    !!currentPlayer &&
    !isOwnTeamLeading &&
    !isParticipantSquadFull &&
    !isParticipantShortOnPurse;
  const sellButtonLabel =
    currentBidTeamId && selectedTeam
      ? `Sell to ${selectedTeam.shortName || selectedTeam.name || 'team'}`
      : 'No bid';

  const logo = getTeamLogoUrl(currentPlayer?.franchise, league);
  return (
    <section className="desk-panel auction-stage" aria-label="Auction">
      <div className="stage-heading">
        <span className="desk-kicker"><SignalIcon aria-hidden="true" />
          {auctionStarted ? 'Live auction' : 'Auction lobby'}
        </span>
        <span className={currentPlayer ? 'stage-badge bidding' : 'stage-badge'}>
          {currentPlayer ? 'Bidding open' : auctionStarted ? 'Between players' : 'Before the first bid'}
        </span>
      </div>

      {!auctionStarted ? (
        <div className="stage-ready">
          <div className="stage-symbol"><TrophyIcon aria-hidden="true" /></div>
          {!roomStateLoaded ? <p>Connecting to the auction room…</p> : <>
            <h2>{!isAuctioneer ? <>You’re <em>in</em></> : readyToStart
              ? <>Ready to <em>start?</em></> : <>Waiting for <em>teams</em></>}</h2>
            <dl className="stage-limits" aria-label="Squad limits per team">
              <div><dt>Minimum players</dt><dd>{limits.minPlayersPerTeam}</dd></div>
              <div><dt>Maximum players</dt><dd>{limits.maxPlayersPerTeam}</dd></div>
            </dl>
            {isAuctioneer ? (
              <button type="button" onClick={onStartAuction} className="desk-button gold" disabled={!readyToStart}>
                <PlayIcon aria-hidden="true" />Start the auction
              </button>
            ) : <p>Waiting for the auctioneer to start the auction.</p>}
          </>}
        </div>
      ) : !currentPlayer ? (
        <div
          className={'stage-ready stage-next' + (dragging ? ' auction-drop-ready' : '')}
          onDragOver={event => {
            if (!isAuctioneer || !event.dataTransfer.types.includes(AVAILABLE_PLAYER)) return;
            event.preventDefault();
            event.dataTransfer.dropEffect = 'move';
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={event => {
            setDragging(false);
            const id = event.dataTransfer.getData(AVAILABLE_PLAYER);
            if (isAuctioneer && id) {
              event.preventDefault();
              onSelectPlayer(id);
            }
          }}
        >
          <div className="stage-symbol"><UserPlusIcon aria-hidden="true" /></div>
          <h2>{isAuctioneer ? <>Choose a <em>player</em></> : <>Up <em>next</em></>}</h2>
          <p>{isAuctioneer ? 'Drag a player here or use Send to Auction in the Available list.'
            : 'The auctioneer is choosing the next player.'}</p>
          {currentSetCompleted && selectedSetName && <p><strong>{selectedSetName}</strong> complete.</p>}
        </div>
      ) : (
        <div className="stage-live">
          <div
            className="stage-player"
            draggable
            onDragStart={(e) => {
              e.dataTransfer.setData(DRAG_TYPE_LIVE_PLAYER, '1');
              e.dataTransfer.effectAllowed = 'move';
            }}
          >
            <div className="stage-profile">
              <div className="stage-crest">
                {logo ? <img src={logo} alt="" draggable={false} /> : <HandRaisedIcon aria-hidden="true" />}
              </div>
              <div>
                <h2>{currentPlayer.name}</h2>
                <p>{[currentPlayer.franchise, currentPlayer.role, currentPlayer.country,
                  currentPlayer.capped === true ? 'Capped' : currentPlayer.capped === false ? 'Uncapped' : ''].filter(Boolean).join(' · ')}</p>
              </div>
            </div>
            <div className="stage-board" aria-live="polite" aria-atomic="true">
              <span>{leadingTeamLabel ? 'Current bid' : 'Opening bid'}</span>
              <strong>{formatPriceCr(currentBidCr ?? currentPlayer.basePriceCr)}</strong>
              <div className="stage-facts">
                <div><span>Base price</span><b>{formatPriceCr(currentPlayer.basePriceCr)}</b></div>
                <div><span>Leading team</span><b>{leadingTeamLabel || 'No bids yet'}</b></div>
              </div>
            </div>
          </div>
          {isParticipantView && currentPlayer && (
            <div className="stage-bid">
              <button
                type="button"
                className="desk-button gold"
                disabled={!participantCanBid || !participantNextBidCr}
                onClick={() => {
                  if (!participantCanBid || !participantNextBidCr || !myTeamId) return;
                  onBid(myTeamId);
                }}
              >
                <BoltIcon aria-hidden="true" />
                {participantCanBid && participantNextBidCr
                  ? `Bid ${formatPriceCr(participantNextBidCr)}`
                  : isOwnTeamLeading
                    ? 'You are currently leading'
                    : isParticipantSquadFull
                      ? 'Squad complete'
                      : isParticipantShortOnPurse
                        ? 'Insufficient purse'
                    : 'Waiting for your turn'}
              </button>
              <p className="auction-participant-bid-hint">
                {isParticipantSquadFull
                  ? 'You have completed your squad.'
                  : isParticipantShortOnPurse
                    ? 'You do not have enough purse left for the next bid.'
                : leadingTeamLabel
                  ? `Currently leading: ${leadingTeamLabel}`
                  : 'No bids yet – you can start the bidding.'}
              </p>
            </div>
          )}

          {isAuctioneer && (
            <>
              {connectionError && (
                <p className="auction-connection-error" role="alert">
                  {connectionError}
                </p>
              )}
              <p>{currentBidTeamId ? 'When bidding ends, award the player to the leading team.'
                : 'Waiting for the first bid. Mark unsold if no team bids.'}</p>
              <div className="stage-actions">
                {!currentBidTeamId && (
                  <button
                    className="desk-button"
                    type="button"
                    onClick={() => onUnsold()}
                  >
                    Mark Unsold
                  </button>
                )}
                <button
                  className={currentBidTeamId ? 'desk-button gold' : 'desk-button'}
                  type="button"
                  onClick={() => {
                    if (!effectiveSellTeamId || !canSelectedTeamAccept) return;
                    onSellToTeam(effectiveSellTeamId);
                  }}
                  disabled={!currentBidTeamId || !effectiveSellTeamId || !canSelectedTeamAccept}
                >
                  {sellButtonLabel}
                </button>
              </div>
            </>
          )}
        </div>
      )}

      {auctionStarted && toast && <Toast data={toast} onDismiss={onDismissToast} />}
    </section>
  );
};

export default AuctionPanel;

