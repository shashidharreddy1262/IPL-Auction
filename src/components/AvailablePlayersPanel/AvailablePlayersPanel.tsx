import React from 'react';
import { RectangleStackIcon } from '@heroicons/react/24/outline';
import BoosterPicker from '../../app/BoosterPicker';
import './AvailablePlayersPanel.css';
import type { Player } from '../../types';
import type { AuctionSet } from '../../types';
import PlayerCard from '../PlayerCard/PlayerCard';

interface AvailablePlayersPanelProps {
  players: Player[];
  onStartAuction: (playerId: string) => void;
  isPlayerInAuction: (playerId: string) => boolean;
  auctionStarted: boolean;
  selectedSetId: string;
  onSetIdChange: (id: string) => void;
  sets: AuctionSet[];
  hasPlayerInAuction: boolean;
  isAuctioneer?: boolean;
}

const AvailablePlayersPanel: React.FC<AvailablePlayersPanelProps> = ({
  players,
  onStartAuction,
  isPlayerInAuction,
  auctionStarted,
  selectedSetId,
  onSetIdChange,
  sets,
  hasPlayerInAuction,
  isAuctioneer = true,
}) => {
  const canSendToAuction = auctionStarted && !hasPlayerInAuction;
  const selectedSet = sets.find((s) => s.id === selectedSetId);

  return (
    <section className="desk-pool-content" aria-label="Available players">
      <div className="desk-set">
        <BoosterPicker label="Choose a player set" value={selectedSetId}
          choices={sets.map(set => ({ value: set.id, label: set.name }))}
          onChoose={onSetIdChange}>
          <RectangleStackIcon aria-hidden="true" />
          <strong>{selectedSet?.name ?? 'Select a set'}</strong>
          <small>{players.length} left</small>
        </BoosterPicker>
      </div>
      <div className="desk-list-scroll" key={selectedSetId} tabIndex={0} role="region" aria-label="Players in this set">
        {!players.length ? <div className="desk-empty"><RectangleStackIcon aria-hidden="true" />
          <strong>Set complete</strong>Choose another set to see available players.</div>
          : players.map(player => (
            <PlayerCard
              key={player.id}
              player={player}
              actionLabel={
                isAuctioneer
                  ? (isPlayerInAuction(player.id) ? 'In Auction' : 'Send to Auction')
                  : undefined
              }
              onClick={
                isAuctioneer && canSendToAuction && !isPlayerInAuction(player.id)
                  ? () => onStartAuction(player.id)
                  : undefined
              }
              disabled={isAuctioneer ? (isPlayerInAuction(player.id) || !canSendToAuction) : false}
            />
          ))}
      </div>
    </section>
  );
};

export default AvailablePlayersPanel;
