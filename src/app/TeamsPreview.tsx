import { useState } from 'react';
import { ArrowLeftIcon, UserGroupIcon } from '@heroicons/react/24/outline';
import { Link } from 'react-router-dom';
import TeamsPanel from '../components/TeamsPanel/TeamsPanel';
import { buildCustomTeams } from '../data/teams';
import { previewPurchases } from '../data/previewPurchases';
import type { Player } from '../types';
import { leagues } from './leagues';
import './AuctionDashboard.css';

const sampleTeams = buildCustomTeams(Object.keys(previewPurchases)).map(team => ({
  ...team,
  players: previewPurchases[team.name].map(([name, franchise, role, country, basePriceCr, soldPriceCr], index): Player => ({
    id: 'preview-' + team.id + '-' + index,
    name, franchise, role, country, basePriceCr, soldPriceCr,
    status: 'sold', soldToTeamId: team.id, setId: 'preview',
  })),
}));

export default function TeamsPreview() {
  const [squadSize, setSquadSize] = useState(15);
  const teams = sampleTeams.map(team => ({ ...team, players: team.players.slice(0, squadSize) }));

  return (
    <main className="auction-desk">
      <div className="desk-shell">
        <header className="desk-header">
          <div className="desk-brand">
            <Link to="/auction" aria-label="Back to auction setup"><ArrowLeftIcon aria-hidden="true" /></Link>
            <div>
              <span className="desk-kicker">IPL · Sample room</span>
              <h1>Auction <em>preview</em></h1>
            </div>
          </div>
          <div className="pool-switch preview-size" role="group" aria-label="Players per team">
            {[0, 10, 15].map(size => (
              <button key={size} type="button" aria-pressed={squadSize === size} onClick={() => setSquadSize(size)}>
                {size === 0 ? 'Empty' : size + ' players'}
              </button>
            ))}
          </div>
        </header>
        <section className="desk-teams">
          <div className="desk-section-title">
            <h2><UserGroupIcon aria-hidden="true" />Teams</h2>
            {squadSize > 0 ? <span>{squadSize * teams.length} players bought</span> : (
              <span className="desk-registration" aria-live="polite">{teams.length}/{teams.length} teams registered</span>
            )}
          </div>
          <TeamsPanel
            teams={teams}
            minPlayersPerTeam={leagues.IPL.minimum}
            auctionStarted={squadSize > 0}
            currentPlayer={null}
            currentBidCr={null}
            currentBidTeamId={null}
            role="AUCTIONEER"
            myTeamId={null}
            onTeamBid={() => {}}
            onSellToTeam={() => {}}
          />
        </section>
      </div>
    </main>
  );
}
