import { Link } from 'react-router-dom';
import { indiaDateTime, secondTradeDateError, tradeDateError } from './roomAccess';
import { useId, useRef, useState } from 'react';
import {
  ArrowDownLeftIcon, ArrowUpRightIcon, ArrowsRightLeftIcon, ChevronDownIcon, ClockIcon,
  MagnifyingGlassIcon, MinusIcon, PlusIcon, UserGroupIcon,
} from '@heroicons/react/24/outline';
import TeamPicker from './BoosterPicker';
import ScheduleDatePicker from './ScheduleDatePicker';
import './BoosterDeck.css';
import type { TeamWithPlayers } from '../types';
import type { TradeBoard, TradeOffer, useAuctionConnection } from './useAuctionConnection';
import type { SquadLimits } from './RoomControls';
import './BoosterHistory.css';
import './TradingWindow.css';

interface Props {
  socket: ReturnType<typeof useAuctionConnection>;
  teams: TeamWithPlayers[];
  host: boolean;
  hasFixtures?: boolean;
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

function windowText({ phase, opensAt, closesAt, intervals, match35Start, match36Start }: TradeBoard['window']) {
  switch (phase) {
    case 'AWAITING_SETUP': return 'Trading is closed until the auctioneer publishes the dates.';
    case 'SCHEDULED': return 'Trading opens ' + indiaTime(opensAt) + '.';
    case 'FIRST_WINDOW': return 'Trading closes ' + indiaTime(closesAt) + '.';
    case 'SECOND_WINDOW': return 'The second trading window closes ' + indiaTime(closesAt) + '.';
    case 'PRE_SEASON': return 'Pre-season trading closes ' + indiaTime(closesAt) + '.';
    case 'WAITING': return 'Trading is closed until match 35 finishes. It starts ' + indiaTime(match35Start) + '.';
    case 'CONFIRM_FINISH': return 'Waiting for the auctioneer to confirm match 35 has ended. Trading closes at ' + indiaTime(match36Start) + '.';
    case 'MID_SEASON': return 'Mid-season trading closes when match 36 starts at ' + indiaTime(closesAt) + '.';
    case 'CLOSED': return intervals?.length === 1
      ? 'The first trading window has closed.' : 'Trading has closed for this season.';
    case 'NO_SCHEDULE': return 'Trading is closed. The fixture schedule is incomplete.';
  }
}

function TradeSetup({ socket, firstClose }: Pick<Props, 'socket'> & { firstClose?: string }) {
  const [second, setSecond] = useState(false);
  const [error, setError] = useState('');
  const [now, setNow] = useState(Date.now);
  if (firstClose && !second) {
    return (
      <div>
        <button type="button" className="trade-primary" onClick={() => {
          setNow(Date.now());
          setSecond(true);
        }}>+ Add second window</button>
      </div>
    );
  }
  // The date inputs use whole minutes. Round up so the windows never overlap.
  const earliest = firstClose ? Math.ceil(Date.parse(firstClose) / 60000) * 60000 : undefined;
  const firstEnd = earliest === undefined ? undefined : indiaDateTime(earliest);
  const suggestedStart = Math.max(earliest ?? now, now);

  return (
    <form className="trade-setup" onSubmit={event => {
      event.preventDefault();
      const data = new FormData(event.currentTarget);
      const field = (name: string) => String(data.get(name) ?? '');
      const start = field('tradeOpensAt');
      const end = field('tradeClosesAt');
      const next = field('secondTradeOpensAt');
      const last = field('secondTradeClosesAt');
      if (second && (!next || !last)) return setError('Choose both dates for the second trading window.');
      const problem = firstEnd
        ? secondTradeDateError(firstEnd, next, last)
        : tradeDateError(start, end, next, last);
      if (problem) return setError(problem);
      socket.publish('schedule-trading', {
        tradeOpensAt: start || undefined, tradeClosesAt: end || undefined,
        secondTradeOpensAt: next || undefined, secondTradeClosesAt: last || undefined,
      });
    }}>
      <div>
        <h3>{firstClose ? 'Add second window' : 'Set trading dates'}</h3>
        <p>{firstClose
          ? 'The second window can open when the first closes or any time after. All times are in IST.'
          : 'All times are in IST. Keep the opening time as shown to start trading immediately.'}</p>
      </div>
      {!firstClose && <>
        <ScheduleDatePicker label="Opens" name="tradeOpensAt" defaultValue={indiaDateTime(now)} onApply={() => setError('')} />
        <ScheduleDatePicker label="Closes" name="tradeClosesAt" defaultValue={indiaDateTime(now + 7 * 86400000)} onApply={() => setError('')} />
      </>}
      {second && <>
        <ScheduleDatePicker label="Second window opens" name="secondTradeOpensAt" min={firstEnd}
          defaultValue={firstClose ? indiaDateTime(suggestedStart) : undefined} onApply={() => setError('')} />
        <ScheduleDatePicker label="Second window closes" name="secondTradeClosesAt"
          defaultValue={firstClose ? indiaDateTime(suggestedStart + 7 * 86400000) : undefined} onApply={() => setError('')} />
      </>}
      <div>
        <button type="button" aria-expanded={second} onClick={() => { setSecond(!second); setError(''); }}>
          {firstClose ? 'Cancel' : second ? 'Remove second window' : '+ Add second window'}
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
      <div className="trade-preview">
        <p>Published dates are final. {second ? 'Two windows are allowed per season.' : 'You can add a second window later.'}</p>
        <button type="submit" className="trade-primary">{firstClose ? 'Publish second window' : 'Publish trading dates'}</button>
      </div>
    </form>
  );
}

function PlayerList({ title, team, chosen, setChosen, incoming }: {
  title: string;
  team: TeamWithPlayers;
  chosen: string[];
  setChosen: (ids: string[]) => void;
  incoming?: boolean;
}) {
  const [search, setSearch] = useState('');
  const query = search.trim().toLowerCase();
  const players = team.players.filter(player =>
    [player.name, player.role, player.franchise].some(value => value?.toLowerCase().includes(query)));
  const Direction = incoming ? ArrowDownLeftIcon : ArrowUpRightIcon;

  return (
    <section className="trade-side" aria-label={title + ' · ' + team.name}>
      <div className="trade-side-title">
        <Direction aria-hidden="true" />
        <h4>{title}</h4>
        <span>{chosen.length} selected</span>
      </div>
      {team.players.length > 6 && (
        <label className="trade-search">
          <MagnifyingGlassIcon aria-hidden="true" />
          <input type="search" placeholder="Search players or roles" value={search}
            aria-label={'Search ' + team.name + ' players'}
            onKeyDown={event => { if (event.key === 'Enter') event.preventDefault(); }}
            onChange={event => setSearch(event.target.value)} />
        </label>
      )}
      <div className="trade-players">
        {players.map(player => {
          const selected = chosen.includes(player.id);
          const Toggle = selected ? MinusIcon : PlusIcon;
          const initials = player.name.trim().split(/\s+/).slice(0, 2).map(word => word[0]).join('').toUpperCase();
          return (
            <button type="button" className="trade-player" key={player.id} aria-pressed={selected}
              onClick={() => setChosen(selected ? chosen.filter(id => id !== player.id) : [...chosen, player.id])}>
              <span className="trade-initials" aria-hidden="true">{initials}</span>
              <span>
                <strong>{player.name}</strong>
                <small>{[player.role, player.franchise].filter(Boolean).join(' · ')}</small>
              </span>
              <Toggle aria-hidden="true" />
            </button>
          );
        })}
        {!players.length && <p role="status">No matching players.</p>}
      </div>
    </section>
  );
}

function Propose({ me, teams, limits, socket }: Pick<Props, 'teams' | 'limits' | 'socket'> & { me: TeamWithPlayers }) {
  const [give, setGive] = useState<string[]>([]);
  const [get, setGet] = useState<string[]>([]);
  const [otherId, setOther] = useState('');
  const [showPlayers, setShowPlayers] = useState(false);
  const partners = teams.filter(t => t.id !== me.id && t.players.length > 0);
  const partner = partners.find(t => t.id === otherId);
  if (!me.players.length || !partners.length) return <p>Two teams with purchased players are needed to trade.</p>;
  const mySize = me.players.length + get.length - give.length;
  const otherSize = (partner?.players.length ?? 0) + give.length - get.length;
  const fits = (size: number) => size >= limits.minPlayersPerTeam && size <= limits.maxPlayersPerTeam;
  const valid = fits(mySize) && fits(otherSize);
  const describe = (team: TeamWithPlayers, ids: string[]) =>
    team.players.filter(player => ids.includes(player.id)).map(player => player.name).join(', ') || 'Select at least one player';

  return (
    <form className="trade-proposal" onSubmit={event => {
      event.preventDefault();
      if (!partner || !valid || !give.length || !get.length) return;
      socket.publish('trade-offer', {
        recipientId: Number(partner.id), offeredPlayerIds: give, requestedPlayerIds: get,
      });
      setGive([]);
      setGet([]);
    }}>
      <div className="trade-pair">
        <div className="trade-owner">
          <span className="booster-symbol"><UserGroupIcon aria-hidden="true" /></span>
          <span className="booster-description">
            <small>Your squad · {me.players.length} players</small>
            <strong>{me.name}</strong>
          </span>
        </div>
        <ArrowsRightLeftIcon className="trade-direction" aria-hidden="true" />
        <div className={partner ? 'trade-partner selected' : 'trade-partner'}>
          {partner && (
            <button type="button" className="trade-toggle" aria-expanded={showPlayers}
              onClick={() => setShowPlayers(visible => !visible)}>
              <span className="booster-description">
                <small>Trade with · {partner.players.length} players</small>
                <strong>{partner.name}</strong>
                <small>{showPlayers ? 'Hide players' : 'Show players'}</small>
              </span>
              <ChevronDownIcon className="booster-chevron" aria-hidden="true" />
            </button>
          )}
          <TeamPicker key="partner" label="Choose a trading partner" value={partner?.id ?? ''}
            onChoose={id => {
              if (id !== otherId) { setOther(id); setGet([]); }
              setShowPlayers(true);
            }}
            choices={partners.map(team => ({
              value: team.id, label: team.name, hint: team.players.length + (team.players.length === 1 ? ' player' : ' players'),
            }))}>
            {partner ? <span>Change team</span> : <>
              <span className="booster-symbol"><UserGroupIcon aria-hidden="true" /></span>
              <span className="booster-description">
                <small>Trade with</small>
                <strong>Choose a team</strong>
              </span>
            </>}
          </TeamPicker>
        </div>
      </div>
      {partner ? <>
        {showPlayers && <>
          <PlayerList title="You offer" team={me} chosen={give} setChosen={setGive} />
          <PlayerList key={partner.id} title="You request" team={partner} chosen={get} setChosen={setGet} incoming />
        </>}
        {(showPlayers || give.length > 0 || get.length > 0) && <div className="trade-preview">
          <div aria-live="polite">
            <h4>Offer summary</h4>
            <p><strong>{me.name} sends</strong> {describe(me, give)}</p>
            <p><strong>{partner.name} sends</strong> {describe(partner, get)}</p>
            <small>After trade · {me.name} {mySize} · {partner.name} {otherSize}</small>
            {!valid && <small className="trade-warning">Both squads must have {limits.minPlayersPerTeam}–{limits.maxPlayersPerTeam} players.</small>}
          </div>
          <button type="submit" className="trade-primary" disabled={!valid || !give.length || !get.length}>
            Send offer <ArrowUpRightIcon aria-hidden="true" />
          </button>
        </div>}
      </> : <p className="trade-hint">Choose a team to compare squads and build an offer.</p>}
    </form>
  );
}

function AcceptSwap({ partner, give, receive, voting, onAccept }: {
  partner: string;
  give: string;
  receive: string;
  voting: boolean;
  onAccept: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  return (
    <>
      <button type="button" className="trade-primary" onClick={() => dialog.current?.showModal()}>
        Accept swap
      </button>
      <dialog className="trade-confirm" ref={dialog} aria-labelledby={titleId}
        onClick={event => { if (event.target === event.currentTarget) dialog.current?.close(); }}>
        <div>
          <h3 id={titleId}>Swap with <em>{partner}</em>?</h3>
          <div className="trade-confirm-side">
            <ArrowUpRightIcon aria-hidden="true" />
            <div><small>You give</small><strong>{give}</strong></div>
          </div>
          <div className="trade-confirm-side">
            <ArrowDownLeftIcon aria-hidden="true" />
            <div><small>You receive</small><strong>{receive}</strong></div>
          </div>
          <p>{voting ? 'Accepting sends this offer to the other teams for a vote.' : 'The players will swap teams immediately.'}</p>
          <div className="trade-actions">
            <button type="button" onClick={() => dialog.current?.close()}>Cancel</button>
            <button type="button" className="trade-primary" onClick={() => {
              dialog.current?.close();
              onAccept();
            }}>{voting ? 'Accept & start vote' : 'Confirm swap'}</button>
          </div>
        </div>
      </dialog>
    </>
  );
}

export default function TradingWindow({ socket, teams, host, limits, hasFixtures }: Props) {
  const { myTeamId, trades, publish } = socket;
  const me = teams.find(t => t.id === myTeamId);
  if (!trades) return <p role="status">Loading trading window…</p>;
  const { window: period, eligible, required, offers } = trades;
  const pending = offers.filter(o => o.status === 'PENDING');
  const history = offers.filter(o => o.status !== 'PENDING');
  const players = new Map(teams.flatMap(t => t.players.map(p => [p.id, p.name] as const)));
  const names = (ids: string[]) => ids.map(id => players.get(id) ?? 'Replaced player').join(', ');
  const teamName = (id: number) => teams.find(t => t.id === String(id))?.name;

  function pendingRow(offer: TradeOffer) {
    const incoming = String(offer.recipientId) === myTeamId;
    const outgoing = String(offer.senderId) === myTeamId;
    const give = names(offer.offeredPlayerIds);
    const get = names(offer.requestedPlayerIds);
    function decide(action: 'ACCEPT' | 'DECLINE' | 'WITHDRAW' | 'APPROVE' | 'REJECT') {
      publish('trade-decision', { offerId: offer.id, action });
    }
    return (
      <li key={offer.id}>
        <div>
          <div className="trade-transfer"><span>{teamName(offer.senderId)}</span><ArrowUpRightIcon aria-label="gives" /><strong>{give}</strong></div>
          <div className="trade-transfer"><span>{teamName(offer.recipientId)}</span><ArrowUpRightIcon aria-label="gives" /><strong>{get}</strong></div>
          {offer.voting && eligible > 0 && (
            <small>
              {offer.approvals} approved · {offer.rejections} rejected · {required} of {eligible} needed
              {offer.automaticApprovals > 0 && ' · ' + offer.automaticApprovals + ' automatic approvals'}
            </small>
          )}
          <small>
            {offer.voting ? 'Vote by ' : 'Awaiting ' + (teamName(offer.recipientId) ?? 'recipient') + ' · Accept by '}
            {indiaTime(offer.deadline)}
          </small>
        </div>
        <div className="trade-actions">
          {offer.voting ? (
            host || incoming || outgoing ? <span>Awaiting votes</span>
              : offer.myVote != null ? <span>You voted to {offer.myVote ? 'approve' : 'reject'}</span>
              : <>
                <button onClick={() => decide('REJECT')}>Reject</button>
                <button className="trade-primary" onClick={() => decide('APPROVE')}>Approve</button>
              </>
          ) : incoming ? <>
            <button onClick={() => decide('DECLINE')}>Decline</button>
            <AcceptSwap partner={teamName(offer.senderId) ?? 'the other team'} give={get} receive={give}
              voting={eligible > 0} onAccept={() => decide('ACCEPT')} />
          </> : <button onClick={() => decide('WITHDRAW')}>Withdraw</button>}
        </div>
      </li>
    );
  }

  return (
    <section className="trading-window" id="trading-window" aria-labelledby="trading-title">
      <div className="trade-heading">
        <div>
          <span>{me?.name ?? (host ? 'Auctioneer' : 'Team management')}</span>
          <h2 id="trading-title">Trading <em>window</em></h2>
        </div>
        <p className="trade-status" role="status">
          <ClockIcon aria-hidden="true" />
          {host && period.phase === 'AWAITING_SETUP' ? 'Set the dates to open trading.' : windowText(period)}
        </p>
      </div>
      <div className="trade-content">
        {(period.closesAt || pending.length > 0) && (
          <p className="trade-rules">Both owners must agree before closing. Purses and auction prices stay unchanged.{' '}
            {eligible > 0
              ? `${required} of the other ${eligible} teams must approve. Missing votes count as approvals after six hours, even if the window closes earlier.`
              : 'The swap takes effect when both teams agree.'}
          </p>
        )}
        {host && hasFixtures && (
          <Link className="trade-week-link" to="?view=schedule&weeks=edit">
            <ClockIcon aria-hidden="true" />Set match weeks
          </Link>
        )}
        {host && period.phase === 'AWAITING_SETUP' && <TradeSetup socket={socket} />}
        {host && period.intervals?.length === 1 && (
          <TradeSetup socket={socket} firstClose={period.intervals[0].closesAt} />
        )}
        {host && period.phase === 'CONFIRM_FINISH' && (
          <button className="trade-primary" onClick={() => {
            if (window.confirm('Has match 35 finished? Confirm to open the final trading window.')) {
              publish('open-midseason');
            }
          }}>Confirm match 35 ended and open trading</button>
        )}
        {pending.length > 0 && (
          <div aria-live="polite">
            <h3 className="trade-offers-title">
              <ArrowsRightLeftIcon aria-hidden="true" />
              <span>Offers <em>&amp; votes</em></span>
              <span className="trade-count">{pending.length} open {pending.length === 1 ? 'offer' : 'offers'}</span>
            </h3>
            <ul>{pending.map(pendingRow)}</ul>
          </div>
        )}
        {me && period.closesAt && (
          <Propose key={JSON.stringify(teams.map(t => t.players.map(p => p.id)))}
            me={me} teams={teams} limits={limits} socket={socket} />
        )}
        {!pending.length && period.phase !== 'AWAITING_SETUP' && <p className="trade-hint">No pending offers.</p>}
      </div>
      <section className="booster-history trade-history" aria-labelledby="trade-history-title">
        <h3 id="trade-history-title"><ClockIcon aria-hidden="true" />Trade history</h3>
        {!history.length && <p>Offers will appear here once they’re settled.</p>}
        {history.map(offer => {
          const sender = teamName(offer.senderId) ?? 'Sender';
          const recipient = teamName(offer.recipientId) ?? 'Recipient';
          const action = offer.status === 'ACCEPTED' ? 'sent' : 'would send';
          return (
            <article className="history-week" key={offer.id}>
              <h4>{sender} &amp; {recipient}<small>{labels[offer.status]}</small></h4>
              <dl>
                <div><dt>{sender} {action}</dt><dd>{names(offer.offeredPlayerIds)}</dd></div>
                <div><dt>{recipient} {action}</dt><dd>{names(offer.requestedPlayerIds)}</dd></div>
              </dl>
              {offer.voting && eligible > 0 && (
                <small>
                  {offer.approvals} approved · {offer.rejections} rejected · {required} of {eligible} needed
                  {offer.automaticApprovals > 0 && ' · ' + offer.automaticApprovals + ' automatic approvals'}
                </small>
              )}
            </article>
          );
        })}
      </section>
    </section>
  );
}
