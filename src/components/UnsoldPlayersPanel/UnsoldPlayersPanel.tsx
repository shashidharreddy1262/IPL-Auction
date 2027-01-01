import React, { useMemo, useState } from 'react';
import { ArrowPathIcon, MagnifyingGlassIcon } from '@heroicons/react/24/outline';
import './UnsoldPlayersPanel.css';
import type { Player } from '../../types';
import PlayerCard from '../PlayerCard/PlayerCard';

interface UnsoldPlayersPanelProps {
  players: Player[];
  onReAuctionAll: () => void;
  onAddBackToPool: (playerId: string) => void;
  auctionStarted: boolean;
  toastVisible?: boolean;
  isAuctioneer?: boolean;
}

const UnsoldPlayersPanel: React.FC<UnsoldPlayersPanelProps> = ({
  players,
  onReAuctionAll,
  onAddBackToPool,
  auctionStarted,
  toastVisible = false,
  isAuctioneer = true,
}) => {
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    if (!search.trim()) return players;
    const q = search.trim().toLowerCase();
    return players.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        (p.franchise?.toLowerCase().includes(q)) ||
        p.role.toLowerCase().includes(q) ||
        p.country.toLowerCase().includes(q)
    );
  }, [players, search]);

  const showUnsoldList = auctionStarted && players.length > 0;

  return (
    <section className="desk-pool-content" aria-label="Unsold players">
      {showUnsoldList && (
        <div className="pool-tools">
          <label className="desk-search">
            <MagnifyingGlassIcon aria-hidden="true" />
            <input type="search" aria-label="Search unsold players" placeholder="Search unsold players"
              value={search} onChange={event => setSearch(event.target.value)} />
          </label>
          {isAuctioneer && (
            <button type="button" className="desk-button" onClick={onReAuctionAll} disabled={toastVisible}>
              <ArrowPathIcon aria-hidden="true" /> Re-auction all ({players.length})
            </button>
          )}
        </div>
      )}
      <div className="desk-list-scroll" role="region" aria-label="Unsold player list" tabIndex={0}>
        {!showUnsoldList ? <div className="desk-empty">
          <ArrowPathIcon aria-hidden="true" /><strong>No unsold players yet</strong>
          Players who receive no bids will appear here for re-auction.
        </div> : !filtered.length ? <div className="desk-empty">No players match your search.</div>
          : filtered.map(player => (
            <PlayerCard
              key={player.id}
              player={player}
              actionLabel={isAuctioneer ? 'Add back to pool' : undefined}
              onClick={isAuctioneer ? () => onAddBackToPool(player.id) : undefined}
              disabled={toastVisible}
              allowDrag={false}
            />
          ))}
      </div>
    </section>
  );
};

export default UnsoldPlayersPanel;
