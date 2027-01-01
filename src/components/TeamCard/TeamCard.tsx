import React, { useState } from 'react';
import './TeamCard.css';
import type { TeamWithPlayers, Player } from '../../types';
import { formatPriceCr, getRemainingPurseCr } from '../../utils/auction';
import { getTeamLogoUrl } from '../../data/teamLogos';

const DRAG_TYPE_LIVE_PLAYER = 'application/ipl-auction-live-player';

interface TeamCardProps {
  team: TeamWithPlayers;
  minPlayersPerTeam: number;
  currentPlayer: Player | null;
  isLeadingBidder: boolean;
  ownTeam: boolean;
  onBid: () => void;
  canBid: boolean;
  ended?: boolean;
  onSellToTeam?: (teamId: string) => void;
}

const TeamCard: React.FC<TeamCardProps> = ({
  team,
  minPlayersPerTeam,
  currentPlayer,
  isLeadingBidder,
  ownTeam,
  onBid,
  canBid,
  ended,
  onSellToTeam,
}) => {
  const [isDragOver, setIsDragOver] = useState(false);
  const disabled = !currentPlayer || !canBid;
  const label = isLeadingBidder ? 'Leading bid' : 'Bid unavailable';
  const canAcceptDrop = currentPlayer && canBid && onSellToTeam;
  const remainingPurseCr = getRemainingPurseCr(team);
  const logoUrl = getTeamLogoUrl(team.shortName);
  const handleDragOver = (e: React.DragEvent) => {
    if (!canAcceptDrop) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setIsDragOver(true);
  };

  const handleDragLeave = () => setIsDragOver(false);

  const handleDrop = (e: React.DragEvent) => {
    setIsDragOver(false);
    if (!canAcceptDrop) return;
    if (!e.dataTransfer.types.includes(DRAG_TYPE_LIVE_PLAYER)) return;
    e.preventDefault();
    onSellToTeam?.(team.id);
  };

  const belowMinimum = team.players.length < minPlayersPerTeam;
  const isSquadFull = team.players.length >= team.maxPlayers;

  return (
    <article
      className="desk-panel desk-team"
      data-leading={isLeadingBidder}
      data-own={ownTeam}
      data-drag={isDragOver}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <div className="desk-team-heading">
        {logoUrl ? <img src={logoUrl} alt="" /> :
          <span className="desk-initials" aria-hidden="true">{team.name.slice(0, 2).toUpperCase()}</span>}
        <div>
          <h3>{team.name}</h3>
          {ownTeam && <small>Your team</small>}
        </div>
        <span className="desk-team-size" data-minimum-met={!belowMinimum}>
          {team.players.length} {team.players.length === 1 ? 'player' : 'players'}
        </span>
      </div>
      <div className="desk-purse">
        <div><span>Purse left</span><strong>{formatPriceCr(remainingPurseCr)}</strong></div>
        <progress aria-label={team.name + ' remaining purse'} max={team.budgetCr} value={remainingPurseCr} />
      </div>
      {team.players.length === 0 ? <p className="desk-team-empty">No players bought yet</p> :
        <ul className="desk-roster" aria-label={team.name + ' squad'} tabIndex={0}>
          {team.players.map(p => (
            <li key={p.id}>
              <span>{p.name}<small>{[p.franchise, p.role].filter(Boolean).join(' · ')}</small></span>
              <b>{formatPriceCr(p.soldPriceCr)}</b>
            </li>
          ))}
        </ul>}
      {!ended && (isSquadFull || isLeadingBidder || (ownTeam && currentPlayer)) && (
        <div className="desk-team-actions">
          {ownTeam && currentPlayer ? (
            <button type="button" className="desk-button" onClick={onBid} disabled={disabled}>
              {disabled ? label : 'Bid for ' + currentPlayer.name}
            </button>
          ) : isLeadingBidder && <strong>Leading bid</strong>}
          {isSquadFull && <span>Squad full</span>}
        </div>
      )}
    </article>
  );
};

export default TeamCard;
