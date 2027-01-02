import { Link } from 'react-router-dom';
import { indiaDateTime, nextTradeOpening, tradeScheduleError, type TradingDates } from './roomAccess';
import { Fragment, useId, useRef, useState } from 'react';
import {
  ArrowDownLeftIcon, ArrowUpRightIcon, ArrowsRightLeftIcon, CheckIcon, ChevronDownIcon, ClockIcon, XMarkIcon,
  MagnifyingGlassIcon, PlusIcon, UserGroupIcon,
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
  PENDING: 'Pending', ACCEPTED: 'Traded', DECLINED: 'Declined',
  WITHDRAWN: 'Withdrawn', EXPIRED: 'Expired',
};

function windowText({ phase, opensAt, closesAt, intervals, match35Start, match36Start }: TradeBoard['window']) {
  switch (phase) {
    case 'AWAITING_SETUP': return 'Trading is closed until the auctioneer publishes the dates.';
    case 'SCHEDULED': return 'Trading opens ' + indiaTime(opensAt) + '.';
    case 'FIRST_WINDOW':
    case 'SECOND_WINDOW':
    case 'OPEN': return 'Trading closes ' + indiaTime(closesAt) + '.';
    case 'PRE_SEASON': return 'Pre-season trading closes ' + indiaTime(closesAt) + '.';
    case 'WAITING': return 'Trading is closed until match 35 finishes. It starts ' + indiaTime(match35Start) + '.';
    case 'CONFIRM_FINISH': return 'Waiting for the auctioneer to confirm match 35 has ended. Trading closes at ' + indiaTime(match36Start) + '.';
    case 'MID_SEASON': return 'Mid-season trading closes when match 36 starts at ' + indiaTime(closesAt) + '.';
    case 'CLOSED': return intervals?.length ? 'Trading is currently closed.' : 'Trading has closed for this season.';
    case 'NO_SCHEDULE': return 'Trading is closed. The fixture schedule is incomplete.';
  }
}

function newWindow(after = ''): TradingDates {
  const start = Math.max(Date.now(), after ? Date.parse(after + '+05:30') : 0);
  return { opensAt: indiaDateTime(start), closesAt: indiaDateTime(start + 7 * 86400000) };
}

function TradeSetup({ socket, published }: Pick<Props, 'socket'> & { published: TradingDates[] }) {
  const [drafts, setDrafts] = useState<TradingDates[]>(() => published.length ? [] : [newWindow()]);
  const [error, setError] = useState('');
  const lastClose = published.at(-1)?.closesAt;
  const earliest = nextTradeOpening(lastClose);

  if (!drafts.length) {
    return (
      <div>
        <button type="button" className="trade-primary" onClick={() => setDrafts([newWindow(earliest)])}>
          <PlusIcon aria-hidden="true" />Add trading window
        </button>
      </div>
    );
  }

  function update(index: number, dates: Partial<TradingDates>) {
    setDrafts(current => current.map((item, i) => i === index ? { ...item, ...dates } : item));
    setError('');
  }

  return (
    <form className="trade-setup" onSubmit={event => {
      event.preventDefault();
      const problem = tradeScheduleError(drafts, published);
      if (problem) return setError(problem);
      socket.publish('schedule-trading', { windows: drafts });
    }}>
      <div>
        <h3>{published.length ? 'Add trading windows' : 'Set trading dates'}</h3>
        <p>{lastClose ? 'The last published window ends on ' + indiaTime(lastClose) + '. '
          : 'All times are in IST. Keep the opening time as shown to start trading immediately. '}
          Each window can open when the previous one closes or later.</p>
      </div>
      {drafts.map(({ opensAt, closesAt }, index) => {
        const title = 'Window ' + (published.length + index + 1);
        return (
          <Fragment key={index}>
            <ScheduleDatePicker label={title + ' opens'} min={index ? drafts[index - 1].closesAt : earliest}
              value={opensAt} onApply={value => update(index, { opensAt: value })} />
            <ScheduleDatePicker label={title + ' closes'} min={opensAt}
              value={closesAt} onApply={value => update(index, { closesAt: value })} />
          </Fragment>
        );
      })}
      <div className="trade-actions">
        <button type="button" onClick={() => {
          setDrafts([...drafts, newWindow(drafts.at(-1)?.closesAt)]);
          setError('');
        }}><PlusIcon width={17} height={17} aria-hidden="true" />Add another window</button>
        {drafts.length > 1 && <button type="button" onClick={() => {
          setDrafts(drafts.slice(0, -1));
          setError('');
        }}>Remove last window</button>}
        {published.length > 0 && <button type="button" onClick={() => {
          setDrafts([]);
          setError('');
        }}>Cancel</button>}
      </div>
      {error && <p role="alert">{error}</p>}
      <div className="trade-preview">
        <p>Published dates are final. You can add more windows later.</p>
        <button type="submit" className="trade-primary">Publish trading dates</button>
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
          const initials = player.name.trim().split(/\s+/).slice(0, 2).map(word => word[0]).join('').toUpperCase();
          return (
            <button type="button" className="trade-player" key={player.id} aria-pressed={selected}
              onClick={() => setChosen(selected ? chosen.filter(id => id !== player.id) : [...chosen, player.id])}>
              <span className="trade-initials" aria-hidden="true">{initials}</span>
              <span>
                <strong>{player.name}</strong>
                <small>{[player.role, player.franchise].filter(Boolean).join(' · ')}</small>
              </span>
              <Direction aria-hidden="true" strokeWidth={2} />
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
      </> : <p className="trade-hint">Select a team to compare squads and propose a player trade.</p>}
    </form>
  );
}

function AcceptTrade({ partner, give, receive, voting, onAccept }: {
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
        Accept trade
      </button>
      <dialog className="trade-confirm" ref={dialog} aria-labelledby={titleId}
        onClick={event => { if (event.target === event.currentTarget) dialog.current?.close(); }}>
        <div>
          <h3 id={titleId}>Trade with <em>{partner}</em>?</h3>
          <div className="trade-confirm-side">
            <ArrowUpRightIcon aria-hidden="true" />
            <div><small>You give</small><strong>{give}</strong></div>
          </div>
          <div className="trade-confirm-side">
            <ArrowDownLeftIcon aria-hidden="true" />
            <div><small>You receive</small><strong>{receive}</strong></div>
          </div>
          <p>{voting ? 'Accepting sends this offer to the other teams for a vote.' : 'The trade takes effect immediately.'}</p>
          <div className="trade-actions">
            <button type="button" onClick={() => dialog.current?.close()}>Cancel</button>
            <button type="button" className="trade-primary" onClick={() => {
              dialog.current?.close();
              onAccept();
            }}>{voting ? 'Accept & start vote' : 'Confirm trade'}</button>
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
  const published = period.intervals ?? [];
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
                <button className="vote-approve" onClick={() => decide('APPROVE')}><CheckIcon aria-hidden="true" />Approve</button>
                <button className="vote-reject" onClick={() => decide('REJECT')}><XMarkIcon aria-hidden="true" />Reject</button>
              </>
          ) : incoming ? <>
            <button onClick={() => decide('DECLINE')}>Decline</button>
            <AcceptTrade partner={teamName(offer.senderId) ?? 'the other team'} give={get} receive={give}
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
          <p className="trade-rules">
            {eligible === 0 ? 'The trade takes effect once both owners agree.' : (
              <>
                Once both owners agree, {eligible === 1
                  ? 'the remaining team'
                  : <>at least <strong>{required} of the other {eligible} teams</strong></>} must approve the trade.{' '}
                Missing votes count as approvals after six hours, even if the window closes earlier.
              </>
            )}
          </p>
        )}
        {host && hasFixtures && (
          <Link className="trade-week-link" to="?view=schedule&weeks=edit">
            <ClockIcon aria-hidden="true" />Set match weeks
          </Link>
        )}
        {host && (period.phase === 'AWAITING_SETUP' || published.length > 0) && (
          <TradeSetup key={published.length} socket={socket} published={published} />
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
