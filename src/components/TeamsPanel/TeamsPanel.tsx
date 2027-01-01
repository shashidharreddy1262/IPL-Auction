import React from 'react';
import './TeamsPanel.css';
import type { Player, TeamWithPlayers } from '../../types';
import TeamCard from '../TeamCard/TeamCard';
import { UsersIcon } from '@heroicons/react/24/outline';
import { canTeamAfford, canTeamBidForPlayer, getNextBid } from '../../utils/auction';

interface TeamsPanelProps {
  teams: TeamWithPlayers[];
  minPlayersPerTeam: number;
  auctionStarted: boolean;
  ended?: boolean;
  currentPlayer: Player | null;
  currentBidCr: number | null;
  currentBidTeamId: string | null;
  onTeamBid: (teamId: string) => void;
  onSellToTeam: (teamId: string) => void;
  role: 'AUCTIONEER' | 'PARTICIPANT';
  myTeamId: string | null;
}

const TeamsPanel: React.FC<TeamsPanelProps> = ({
  teams,
  minPlayersPerTeam,
  auctionStarted,
  ended,
  currentPlayer,
  currentBidCr,
  currentBidTeamId,
  onTeamBid,
  onSellToTeam,
  role,
  myTeamId,
}) => {
  const safeTeams = Array.isArray(teams) ? teams : [];
  return (
    <div className="desk-team-panel">
      {safeTeams.length === 0 ? (
        <div className="desk-panel desk-empty">
          <UsersIcon aria-hidden="true" />
          <strong>Waiting for teams</strong>
          Share the room link. Each team will appear here as it joins.
        </div>
      ) : (
        <div className="desk-team-grid">
          {safeTeams.map((team) => {
            const isLeading = team.id === currentBidTeamId;
            const isOwnTeam = myTeamId != null && team.id === myTeamId;
            const isParticipant = role === 'PARTICIPANT';
            const isLeadingSoCannotBidAgain = isLeading;
            const nextBidAmount =
              currentPlayer
                ? getNextBid(currentBidTeamId ? currentBidCr : null, currentPlayer.basePriceCr)
                : null;
            const effectiveCanBid =
              isParticipant &&
              isOwnTeam &&
              !!currentPlayer &&
              !isLeadingSoCannotBidAgain &&
              canTeamBidForPlayer(team) &&
              (nextBidAmount == null || canTeamAfford(team, nextBidAmount));
            return (
              <TeamCard
                key={team.id}
                team={team}
                minPlayersPerTeam={minPlayersPerTeam}
                currentPlayer={currentPlayer}
                ownTeam={isOwnTeam}
                isLeadingBidder={isLeading}
                ended={ended}
                canBid={effectiveCanBid}
                onBid={() => onTeamBid(team.id)}
                onSellToTeam={onSellToTeam}
              />
            );
          })}
        </div>
      )}

      {auctionStarted && currentPlayer && (
        <div className="desk-live-summary">
          <span className="label">Live player</span>
          <span className="value">
            {currentPlayer.name}{' '}
            {currentBidCr != null ? `· ₹ ${currentBidCr.toFixed(2)} Cr` : ''}
          </span>
        </div>
      )}
    </div>
  );
};

export default TeamsPanel;

