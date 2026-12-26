import { useState } from 'react';
import { ArrowsRightLeftIcon } from '@heroicons/react/24/outline';
import type { TeamWithPlayers } from '../types';
import type { TradeOffer, useAuctionConnection } from './useAuctionConnection';
import './TradingWindow.css';

interface Props {
  socket: ReturnType<typeof useAuctionConnection>;
  teams: TeamWithPlayers[];
  host: boolean;
}

const labels = {
  PENDING: 'Pending', ACCEPTED: 'Swapped', DECLINED: 'Declined',
  WITHDRAWN: 'Withdrawn', EXPIRED: 'Closed after squad change',
};

export default function TradingWindow({ socket, teams, host }: Props) {
  const [giveId, setGiveId] = useState('');
  const [otherId, setOtherId] = useState('');
  const [getId, setGetId] = useState('');
  const { myTeamId, trades, publish } = socket;
  const me = teams.find(t => t.id === myTeamId);
  const partners = teams.filter(t => t.id !== myTeamId && t.players.length > 0);
  const partner = partners.find(t => t.id === otherId);
  const give = me?.players.find(p => p.id === giveId);
  const get = partner?.players.find(p => p.id === getId);
  const playerNames = new Map(teams.flatMap(t => t.players.map(p => [p.id, p.name] as const)));
  const pending = trades?.filter(o => o.status === 'PENDING') ?? [];
  const history = trades?.filter(o => o.status !== 'PENDING') ?? [];
  const duplicate = pending.some(o =>
    (o.offeredPlayerId === giveId && o.requestedPlayerId === getId) ||
    (o.offeredPlayerId === getId && o.requestedPlayerId === giveId));

  function row(offer: TradeOffer) {
    const incoming = String(offer.recipientId) === myTeamId;
    const other = teams.find(t => t.id === String(incoming ? offer.senderId : offer.recipientId));
    const giving = playerNames.get(incoming ? offer.requestedPlayerId : offer.offeredPlayerId);
    const receiving = playerNames.get(incoming ? offer.offeredPlayerId : offer.requestedPlayerId);
    function decide(action: 'ACCEPT' | 'DECLINE' | 'WITHDRAW') {
      if (action === 'ACCEPT' && !window.confirm(
        `Give ${giving} to ${other?.name} and receive ${receiving}? This immediately swaps the players.`
      )) return;
      publish('trade-decision', { offerId: offer.id, action });
    }
    return (
      <li key={offer.id}>
        <div>
          <small>{incoming ? 'From' : 'Sent to'} {other?.name}</small>
          <div>Give <strong>{giving ?? 'Replaced player'}</strong> · Receive <strong>{receiving ?? 'Replaced player'}</strong></div>
        </div>
        {offer.status !== 'PENDING' ? <span>{labels[offer.status]}</span> : incoming ? (
          <div className="trade-actions">
            <button type="button" onClick={() => decide('DECLINE')}>Decline</button>
            <button type="button" className="trade-primary" onClick={() => decide('ACCEPT')}>Accept swap</button>
          </div>
        ) : (
          <div className="trade-actions">
            <span>Pending</span>
            <button type="button" onClick={() => decide('WITHDRAW')}>Withdraw</button>
          </div>
        )}
      </li>
    );
  }

  return (
    <section className="panel-card trading-window" aria-label="Trading window">
      <div className="panel-header">
        <h2 className="panel-title"><ArrowsRightLeftIcon />Trading window</h2>
        {me && <span>{me.name}</span>}
      </div>
      <div className="trade-content">
        <p>Swap one player for another. Both teams must agree. Purses and auction prices stay unchanged.</p>
        {host ? <p>Only participants can trade. The squads below update after each accepted swap.</p>
          : !me || !trades ? <p role="status">Loading your offers…</p>
          : (
            <>
              {!me.players.length || !partners.length ? (
                <p>At least two teams, including yours, need a player to trade.</p>
              ) : (
                <form onSubmit={event => {
                  event.preventDefault();
                  if (!give || !get || !partner || duplicate) return;
                  publish('trade-offer', { recipientId: partner.id, offeredPlayerId: give.id, requestedPlayerId: get.id });
                }}>
                  <label>You give
                    <select required value={give?.id ?? ''} onChange={event => setGiveId(event.target.value)}>
                      <option value="">Select your player</option>
                      {me.players.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                    </select>
                  </label>
                  <label>Trade with
                    <select required value={partner?.id ?? ''} onChange={event => {
                      setOtherId(event.target.value);
                      setGetId('');
                    }}>
                      <option value="">Select a team</option>
                      {partners.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                    </select>
                  </label>
                  <label>You receive
                    <select required disabled={!partner} value={get?.id ?? ''} onChange={event => setGetId(event.target.value)}>
                      <option value="">Select their player</option>
                      {partner?.players.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                    </select>
                  </label>
                  <button className="trade-primary" disabled={!give || !get || duplicate}>
                    {duplicate ? 'Offer pending' : 'Send offer'}
                  </button>
                </form>
              )}
              <div aria-live="polite">
                <h3>Open offers ({pending.length})</h3>
                {pending.length > 0 ? <ul>{pending.map(row)}</ul> : <p>No pending offers.</p>}
                {history.length > 0 && <>
                  <h3>Trade history</h3>
                  <ul>{history.map(row)}</ul>
                </>}
              </div>
            </>
          )}
      </div>
    </section>
  );
}
