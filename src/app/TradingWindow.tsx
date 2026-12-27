import { indiaDateTime, tradeDateError } from './roomAccess';
import { useState } from 'react';
import { ArrowsRightLeftIcon } from '@heroicons/react/24/outline';
import type { TeamWithPlayers } from '../types';
import type { TradeBoard, TradeOffer, useAuctionConnection } from './useAuctionConnection';
import type { SquadLimits } from './RoomControls';
import './TradingWindow.css';

interface Props {
  socket: ReturnType<typeof useAuctionConnection>;
  teams: TeamWithPlayers[];
  host: boolean;
  limits: SquadLimits;
}

const time = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit',
  hour12: true, timeZone: 'Asia/Kolkata',
});
const indiaTime = (date: string | null) => date ? time.format(new Date(date)) + ' IST' : '';
const labels = {
  PENDING: 'Pending', ACCEPTED: 'Swapped', DECLINED: 'Declined',
  WITHDRAWN: 'Withdrawn', EXPIRED: 'Expired',
};

function windowText({ phase, opensAt, closesAt, match35Start, match36Start }: TradeBoard['window']) {
  switch (phase) {
    case 'AWAITING_SETUP': return 'Trading is closed until the auctioneer publishes the dates.';
    case 'SCHEDULED': return 'Trading opens ' + indiaTime(opensAt) + '.';
    case 'FIRST_WINDOW': return 'Trading closes ' + indiaTime(closesAt) + '.';
    case 'SECOND_WINDOW': return 'The second trading window closes ' + indiaTime(closesAt) + '.';
    case 'PRE_SEASON': return 'Pre-season trading closes ' + indiaTime(closesAt) + '.';
    case 'WAITING': return 'Trading is closed until match 35 finishes. It starts ' + indiaTime(match35Start) + '.';
    case 'CONFIRM_FINISH': return 'Waiting for the auctioneer to confirm match 35 has ended. Trading closes at ' + indiaTime(match36Start) + '.';
    case 'MID_SEASON': return 'Mid-season trading closes when match 36 starts at ' + indiaTime(closesAt) + '.';
    case 'CLOSED': return 'Trading has closed for this season.';
    case 'NO_SCHEDULE': return 'Trading is closed. The fixture schedule is incomplete.';
  }
}

function TradeSetup({ socket }: Pick<Props, 'socket'>) {
  const [second, setSecond] = useState(false);
  const [error, setError] = useState('');
  const [now] = useState(Date.now);

  return (
    <form className="trade-setup" onChange={() => setError('')} onSubmit={event => {
      event.preventDefault();
      const data = new FormData(event.currentTarget);
      const field = (name: string) => String(data.get(name) ?? '');
      const start = field('tradeOpensAt');
      const end = field('tradeClosesAt');
      const next = field('secondTradeOpensAt');
      const last = field('secondTradeClosesAt');
      const problem = tradeDateError(start, end, next, last);
      if (problem) return setError(problem);
      socket.publish('schedule-trading', {
        tradeOpensAt: start, tradeClosesAt: end,
        secondTradeOpensAt: next || undefined, secondTradeClosesAt: last || undefined,
      });
    }}>
      <div>
        <h3>Set trading dates</h3>
        <p>All times are in IST. Keep the opening time as shown to start trading immediately.</p>
      </div>
      <label>Opens<input type="datetime-local" name="tradeOpensAt" defaultValue={indiaDateTime(now)} required /></label>
      <label>Closes<input type="datetime-local" name="tradeClosesAt" defaultValue={indiaDateTime(now + 7 * 86400000)} required /></label>
      {second && <>
        <label>Second window opens<input type="datetime-local" name="secondTradeOpensAt" required /></label>
        <label>Second window closes<input type="datetime-local" name="secondTradeClosesAt" required /></label>
      </>}
      <div>
        <button type="button" aria-expanded={second} onClick={() => { setSecond(!second); setError(''); }}>
          {second ? 'Remove second window' : '+ Add second window'}
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
      <div className="trade-preview">
        <p>Everyone in this room will see the dates. Once published, the schedule is final.</p>
        <button type="submit" className="trade-primary">Publish trading dates</button>
      </div>
    </form>
  );
}

function PlayerList({ title, team, chosen, setChosen }: {
  title: string;
  team: TeamWithPlayers;
  chosen: string[];
  setChosen: (ids: string[]) => void;
}) {
  return (
    <fieldset>
      <legend>{title} · {chosen.length} selected</legend>
      <div className="trade-players">
        {team.players.map(player => (
          <label key={player.id}>
            <input type="checkbox" checked={chosen.includes(player.id)} onChange={event => {
              setChosen(event.target.checked ? [...chosen, player.id] : chosen.filter(id => id !== player.id));
            }} />
            {player.name}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function Propose({ me, teams, limits, socket }: Pick<Props, 'teams' | 'limits' | 'socket'> & { me: TeamWithPlayers }) {
  const [give, setGive] = useState<string[]>([]);
  const [get, setGet] = useState<string[]>([]);
  const [otherId, setOther] = useState('');
  const partners = teams.filter(t => t.id !== me.id && t.players.length > 0);
  const partner = partners.find(t => t.id === otherId);
  if (!me.players.length || !partners.length) return <p>Two teams with purchased players are needed to trade.</p>;
  const mySize = me.players.length + get.length - give.length;
  const otherSize = (partner?.players.length ?? 0) + give.length - get.length;
  const fits = (size: number) => size >= limits.minPlayersPerTeam && size <= limits.maxPlayersPerTeam;
  const valid = fits(mySize) && fits(otherSize);

  return (
    <form onSubmit={event => {
      event.preventDefault();
      if (!partner || !valid || !give.length || !get.length) return;
      socket.publish('trade-offer', {
        recipientId: Number(partner.id), offeredPlayerIds: give, requestedPlayerIds: get,
      });
      setGive([]);
      setGet([]);
    }}>
      <label className="trade-partner">Trade with
        <select value={partner?.id ?? ''} required onChange={event => {
          setOther(event.target.value);
          setGet([]);
        }}>
          <option value="">Select a team</option>
          {partners.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
        </select>
      </label>
      {partner && <>
        <PlayerList title="You give" team={me} chosen={give} setChosen={setGive} />
        <PlayerList title="You receive" team={partner} chosen={get} setChosen={setGet} />
        <div className="trade-preview">
          <div aria-live="polite">
            After trade · {me.name} {mySize} · {partner.name} {otherSize}
            {!valid && <small>Both squads must have {limits.minPlayersPerTeam}–{limits.maxPlayersPerTeam} players.</small>}
          </div>
          <button className="trade-primary" disabled={!valid || !give.length || !get.length}>Send offer</button>
        </div>
      </>}
    </form>
  );
}

export default function TradingWindow({ socket, teams, host, limits }: Props) {
  const { myTeamId, trades, publish } = socket;
  const me = teams.find(t => t.id === myTeamId);
  if (!trades) return <p role="status">Loading trading window…</p>;
  const { window: period, eligible, required, offers } = trades;
  const pending = offers.filter(o => o.status === 'PENDING');
  const history = offers.filter(o => o.status !== 'PENDING');
  const players = new Map(teams.flatMap(t => t.players.map(p => [p.id, p.name] as const)));
  const names = (ids: string[]) => ids.map(id => players.get(id) ?? 'Replaced player').join(', ');
  const teamName = (id: number) => teams.find(t => t.id === String(id))?.name;

  function row(offer: TradeOffer) {
    const incoming = String(offer.recipientId) === myTeamId;
    const outgoing = String(offer.senderId) === myTeamId;
    const open = offer.status === 'PENDING';
    const give = names(offer.offeredPlayerIds);
    const get = names(offer.requestedPlayerIds);
    function decide(action: 'ACCEPT' | 'DECLINE' | 'WITHDRAW' | 'APPROVE' | 'REJECT') {
      if (action === 'ACCEPT' && !window.confirm(
        `Give ${get} to ${teamName(offer.senderId)} and receive ${give}? ` +
        (eligible ? 'This starts the team vote.' : 'The swap will be immediate.')
      )) return;
      publish('trade-decision', { offerId: offer.id, action });
    }
    return (
      <li key={offer.id}>
        <div>
          <div>{teamName(offer.senderId)} gives <strong>{give}</strong></div>
          <div>{teamName(offer.recipientId)} gives <strong>{get}</strong></div>
          {offer.voting && eligible > 0 && (
            <small>
              {offer.approvals} approved · {offer.rejections} rejected · {required} of {eligible} needed
              {offer.automaticApprovals > 0 && ' · ' + offer.automaticApprovals + ' automatic approvals'}
            </small>
          )}
          {open && <small>{offer.voting ? 'Vote by ' : 'Accept by '}{indiaTime(offer.deadline)}</small>}
        </div>
        <div className="trade-actions">
          {!open ? <span>{labels[offer.status]}</span> : offer.voting ? (
            host || incoming || outgoing ? <span>Awaiting votes</span>
              : offer.myVote != null ? <span>You voted to {offer.myVote ? 'approve' : 'reject'}</span>
              : <>
                <button onClick={() => decide('REJECT')}>Reject</button>
                <button className="trade-primary" onClick={() => decide('APPROVE')}>Approve</button>
              </>
          ) : incoming ? <>
            <button onClick={() => decide('DECLINE')}>Decline</button>
            <button className="trade-primary" onClick={() => decide('ACCEPT')}>Accept swap</button>
          </> : <button onClick={() => decide('WITHDRAW')}>Withdraw</button>}
        </div>
      </li>
    );
  }

  return (
    <section className="panel-card trading-window" id="trading-window" aria-label="Trading window">
      <div className="panel-header">
        <h2 className="panel-title"><ArrowsRightLeftIcon />Trading window</h2>
        {me && <span>{me.name}</span>}
      </div>
      <div className="trade-content">
        {host && period.phase === 'AWAITING_SETUP' ? <TradeSetup socket={socket} />
          : <p role="status"><strong>{windowText(period)}</strong></p>}
        {!!period.intervals?.length && (
          <div className="trade-dates">
            {period.intervals.map((interval, i) => (
              <div key={interval.opensAt}>
                <strong>Window {i + 1}</strong>
                <time dateTime={interval.opensAt}>{indiaTime(interval.opensAt)}</time> –{' '}
                <time dateTime={interval.closesAt}>{indiaTime(interval.closesAt)}</time>
              </div>
            ))}
          </div>
        )}
        {host && period.phase === 'CONFIRM_FINISH' && (
          <button className="trade-primary" onClick={() => {
            if (window.confirm('Has match 35 finished? Confirm to open the final trading window.')) {
              publish('open-midseason');
            }
          }}>Confirm match 35 ended and open trading</button>
        )}
        {(period.closesAt || pending.length > 0) && (
          <p>Both owners must agree before closing. Purses and auction prices stay unchanged.{' '}
            {eligible > 0
              ? `${required} of the other ${eligible} teams must approve. Missing votes count as approvals after six hours, even if the window closes earlier.`
              : 'The swap takes effect when both teams agree.'}
          </p>
        )}
        {pending.length > 0 && (
          <div aria-live="polite">
            <h3>Open offers and votes ({pending.length})</h3>
            <ul>{pending.map(row)}</ul>
          </div>
        )}
        {me && period.closesAt && (
          <Propose key={JSON.stringify(teams.map(t => t.players.map(p => p.id)))}
            me={me} teams={teams} limits={limits} socket={socket} />
        )}
        {!pending.length && period.phase !== 'AWAITING_SETUP' && <p>No pending offers.</p>}
        {history.length > 0 && <details>
          <summary>Trade history ({history.length})</summary>
          <ul>{history.map(row)}</ul>
        </details>}
      </div>
    </section>
  );
}
