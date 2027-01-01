import { useId, useRef, useState, type FormEvent } from 'react';
import { ArrowPathIcon, MinusIcon, PlusIcon, UserPlusIcon, UserGroupIcon, UsersIcon } from '@heroicons/react/24/outline';
import BoosterPicker from './BoosterPicker';
import { initialTeams } from '../data/teams';
import { getTeamLogoUrl, wplTeamLogos } from '../data/teamLogos';
import type { League } from './leagues';
import { formatPriceCr, stepBasePrice } from '../utils/auction';
import './BoosterDeck.css';
import './PlayerManager.css';
import type { Player, TeamWithPlayers } from '../types';
import type { useAuctionConnection } from './useAuctionConnection';

interface Props {
  league?: League;
  socket: ReturnType<typeof useAuctionConnection>;
  teams: TeamWithPlayers[];
  pool: Player[];
  unsold: Player[];
  ended: boolean;
}

const roles = ['Batsman', 'Bowler', 'All-Rounder', 'Wicket-Keeper'];
const iplFranchises = initialTeams.map(t => t.shortName).sort();
const wplFranchises = Object.keys(wplTeamLogos);

function defaultRole(raw: string | undefined) {
  if (/keeper|^wk/i.test(raw ?? '')) return 'Wicket-Keeper';
  if (/all[ -]?rounder/i.test(raw ?? '')) return 'All-Rounder';
  if (/^bat/i.test(raw ?? '')) return 'Batsman';
  if (/bowl/i.test(raw ?? '')) return 'Bowler';
  return '';
}

const actions = { ADD: 'Add player', EDIT: 'Edit player', REPLACE: 'Replace player', REMOVE: 'Remove player' };
type Action = keyof typeof actions;

const setNumber = (player?: Player) => Number(player?.setId?.match(/\d+/)?.[0] ?? 1);

function BasePriceField({ initial }: { initial?: number }) {
  const id = useId();
  const [entered, setValue] = useState<string>();
  const value = entered ?? initial?.toFixed(2) ?? '';
  const price = Number(value);
  const valid = Number.isFinite(price) && price >= 0 && /^([0-9]+)?([.][0-9]{0,2})?$/.test(value);
  const lower = stepBasePrice(price, -1);
  const higher = stepBasePrice(price, 1);

  function adjust(next: number) {
    if (valid && next > 0 && next !== price) setValue(next.toFixed(2));
  }

  return (
    <div className="base-price-field">
      <label htmlFor={id}>Base price (Cr)</label>
      <div className="price-stepper">
        <button type="button" aria-label="Decrease base price" disabled={!valid || lower === price}
          title={formatPriceCr(lower)} onClick={() => adjust(lower)}><MinusIcon aria-hidden="true" /></button>
        <input id={id} name="price" inputMode="decimal" required value={value}
          pattern="(?=.*[1-9])([0-9]+([.][0-9]{1,2})?|[.][0-9]{1,2})"
          title="Enter a positive amount in crores with up to two decimal places."
          onChange={event => setValue(event.target.value)}
          onKeyDown={event => {
            if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
            event.preventDefault();
            adjust(event.key === 'ArrowUp' ? higher : lower);
          }} />
        <button type="button" aria-label="Increase base price" disabled={!valid}
          title={formatPriceCr(higher)} onClick={() => adjust(higher)}><PlusIcon aria-hidden="true" /></button>
      </div>
    </div>
  );
}

export default function PlayerManager(props: Props) {
  const { socket, pool, ended } = props;
  if (ended) return (
    <section className="booster-deck player-manager" aria-labelledby="manage-title">
      <div className="booster-heading">
        <div><span>Auctioneer</span><h2 id="manage-title">Manage <em>players</em></h2></div>
        <span className="manager-count"><UserGroupIcon aria-hidden="true" />{props.teams.length} teams</span>
      </div>
      {socket.playerUpdate.message && <p className="booster-warning" role="status">{socket.playerUpdate.message}</p>}
      <PlayerForm key={socket.playerUpdate.count} {...props} />
    </section>
  );
  return (
    <details className="squad-tools">
      <summary>{`Manage player sets · ${pool.length} players`}</summary>
      <p>Changes apply only to this room. Edit a player to move sets or replace a withdrawn player before starting.</p>
      <PlayerForm key={socket.playerUpdate.count} {...props} />
      {socket.playerUpdate.message && <p className="squad-feedback" role="status">{socket.playerUpdate.message}</p>}
    </details>
  );
}

function PlayerForm({ socket, pool, unsold, ended, teams, league = 'IPL' }: Props) {
  const [action, setAction] = useState<Action>(ended ? 'REPLACE' : 'ADD');
  const [teamId, setTeam] = useState('');
  const [outgoingId, setOutgoing] = useState('');
  const [existingId, setExisting] = useState('');
  const [chosenRole, setRole] = useState<string>();
  const [chosenFranchise, setFranchise] = useState<string>();
  const franchises = league === 'WPL' ? wplFranchises : iplFranchises;
  const [source, setSource] = useState<'new' | 'pool'>('new');
  const [search, setSearch] = useState('');
  const dialog = useRef<HTMLDialogElement>(null);
  const [review, setReview] = useState<{ name: string; payload: object }>();
  const team = teams.find(t => t.id === teamId);
  const players = ended ? team?.players ?? [] : pool;
  const old = players.find(p => p.id === outgoingId);
  // The replacement can be entered first. Only fill defaults the auctioneer hasn't chosen.
  const code = old?.franchise?.trim().toUpperCase() ?? '';
  const role = chosenRole ?? defaultRole(old?.role);
  const franchise = chosenFranchise ?? (franchises.includes(code) ? code : '');
  const logo = getTeamLogoUrl(franchise, league);
  const editing = action === 'EDIT' ? old : undefined;
  const choices = [...pool, ...unsold];
  const incoming = source === 'pool' ? choices.find(p => p.id === existingId) : undefined;
  const filtered = choices.filter(p => (p.name + ' ' + (p.franchise ?? '')).toLowerCase().includes(search.trim().toLowerCase()));
  const detail = (player: Player) => [player.franchise, player.role, player.country].filter(Boolean).join(' · ');
  const sets = new Map(pool.map(p => [setNumber(p), p.setContains]));
  const showDetails = action !== 'REMOVE' && source === 'new' && (ended || action === 'ADD' || !!old);

  function chooseTeam(id: string) {
    if (id === teamId) return;
    setTeam(id);
    setOutgoing('');
    setSource('new');
    setExisting('');
    setSearch('');
    setRole(undefined);
    setFranchise(undefined);
    setReview(undefined);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (ended && (!team || !old || (source === 'pool' && !incoming))) return;
    if (ended && showDetails && (!role || !franchise)) return;
    const data = new FormData(event.currentTarget);
    const player = showDetails ? {
      id: data.get('playerId'), name: data.get('name'), country: data.get('country'),
      role: ended ? role : data.get('role'), basePriceCr: Number(data.get('price')),
      setNumber: ended ? setNumber(old) : Number(data.get('set')), setContains: data.get('label'),
      franchise: ended ? franchise : data.get('franchise'), capped: data.has('capped'),
    } : null;
    if (action === 'REMOVE' && !window.confirm(`Remove ${old?.name} from this room?`)) return;
    const payload = {
      action, teamId: team ? Number(team.id) : null, outgoingId: old?.id, existingId: incoming?.id, player,
    };
    if (ended) {
      setReview({ name: incoming?.name ?? String(player?.name), payload });
      dialog.current?.showModal();
      return;
    }
    if (action === 'REPLACE' && !window.confirm('Replace ' + old?.name + ' with ' + player?.name + '?')) return;
    socket.publish('manage-player', payload);
  }

  return (
    <form onSubmit={submit}>
      {ended ? <>
        <div className="booster-group">
          <h3>Replace a squad player</h3>
          {team && <p>Choose the player leaving this squad. This change applies only to this room.</p>}
          <div className="manager-pickers">
            <BoosterPicker label="Choose a team" value={teamId}
              choices={teams.filter(t => t.players.length).map(t => ({ value: t.id, label: t.name, hint: t.players.length + ' players' }))}
              onChoose={chooseTeam}>
              <UserGroupIcon aria-hidden="true" />
              <span className="booster-description"><small>Team</small><strong>{team?.name || 'Choose a team'}</strong></span>
            </BoosterPicker>
            {team && <BoosterPicker label="Choose a player" value={outgoingId}
              choices={players.map(p => ({ value: p.id, label: p.name, hint: detail(p) }))}
              onChoose={setOutgoing}>
              <ArrowPathIcon aria-hidden="true" />
              <span className="booster-description"><small>Outgoing player</small><strong>{old?.name || 'Choose a player'}</strong>
                {old && <span>{detail(old)}</span>}</span>
            </BoosterPicker>}
          </div>
        </div>
        {team && <div className="booster-group">
          <h3>Incoming player</h3>
          <div className="manager-pickers">
            <button className="booster-choice" type="button" aria-pressed={source === 'new'} onClick={() => setSource('new')}>
              <UserPlusIcon aria-hidden="true" />
              <span className="booster-description"><strong>Add a new replacement</strong><span>Enter a player missing from the auction pool</span></span>
            </button>
            <button className="booster-choice" type="button" aria-pressed={source === 'pool'} disabled={!choices.length} onClick={() => setSource('pool')}>
              <UsersIcon aria-hidden="true" />
              <span className="booster-description"><strong>Choose from the pool</strong><span>{choices.length} available or unsold players</span></span>
            </button>
          </div>
          {source === 'pool' && <div className="manager-pickers">
            <label>Search players<input type="search" value={search} placeholder="Name or franchise"
              onChange={e => { setSearch(e.target.value); setExisting(''); }} /></label>
            <BoosterPicker label="Choose a replacement" value={existingId} onChoose={setExisting}
              disabled={!filtered.length} choices={filtered.map(p => ({ value: p.id, label: p.name, hint: detail(p) }))}>
              <UsersIcon aria-hidden="true" />
              <span className="booster-description"><small>Replacement</small>
                <strong>{incoming?.name || (filtered.length ? 'Choose a player' : 'No matching players')}</strong>
                {incoming && <span>{detail(incoming)}</span>}</span>
            </BoosterPicker>
          </div>}
        </div>}
      </> : <div className="squad-fields">
          <label>Action
            <select value={action} onChange={e => { setAction(e.target.value as Action); setOutgoing(''); }}>
              {Object.entries(actions).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          {action !== 'ADD' && <label>Current player
            <select required value={old?.id ?? ''} onChange={e => setOutgoing(e.target.value)}>
              <option value="">Choose a player</option>
              {players.map(p => <option key={p.id} value={p.id}>{p.name} · Set {setNumber(p)}</option>)}
            </select>
          </label>}
      </div>}
      {(ended ? team : showDetails) && <fieldset key={ended ? teamId : action + outgoingId}
        disabled={!showDetails} hidden={!showDetails}>
        <legend>{editing ? 'Player details' : 'New player'}</legend>
        <div className="squad-fields">
          <label>Player name<input name="name" required maxLength={100} defaultValue={editing?.name} /></label>
          {ended ? (
            <div className="manager-select">
              <span>Role</span>
              <BoosterPicker label="Choose a role" value={role} onChoose={setRole}
                choices={roles.map(value => ({ value, label: value }))}>
                <span className="booster-description"><strong>{role || 'Choose a role'}</strong></span>
              </BoosterPicker>
            </div>
          ) : <label>Role<select name="role" defaultValue={editing?.role}>
            {roles.map(value => <option key={value}>{value}</option>)}
          </select></label>}
          <label>Country<input name="country" maxLength={100} required={ended} defaultValue={ended ? '' : editing?.country ?? 'India'} placeholder="e.g. Zimbabwe" /></label>
          {ended ? (
            <div className="manager-select">
              <span>Franchise</span>
              <BoosterPicker label="Choose a franchise" value={franchise} onChoose={setFranchise}
                choices={franchises.map(code => ({
                  value: code, label: code,
                  hint: league === 'IPL' ? initialTeams.find(t => t.shortName === code)?.name : undefined,
                }))}>
                {logo && <img width="25" height="25" alt="" src={logo} />}
                <span className="booster-description"><strong>{franchise || 'Choose a franchise'}</strong></span>
              </BoosterPicker>
            </div>
          ) : <label>Franchise<input name="franchise" maxLength={100} defaultValue={editing?.franchise} placeholder="e.g. RCB" /></label>}
          <BasePriceField initial={ended ? old?.basePriceCr || undefined : old?.basePriceCr ?? 0.3} />
          {!ended && <>
            <label>Set number<input type="number" name="set" min="1" step="1" required list="room-sets"
              defaultValue={setNumber(old)} /></label>
            <datalist id="room-sets">
              {[...sets].map(([n, label]) => <option key={n} value={n}>{label}</option>)}
            </datalist>
            <label>New set label<input name="label" maxLength={100} placeholder="Optional" defaultValue={old?.setContains} /></label>
          </>}
          <label>CricketData player ID<input name="playerId" maxLength={50} pattern="[A-Za-z0-9_\-]+"
            readOnly={!!editing} defaultValue={editing?.id} placeholder="Optional" /></label>
          <label className="squad-check"><input name="capped" type="checkbox" defaultChecked={editing?.capped} />Capped</label>
        </div>
        {!editing && <small>Enter the CricketData ID for automatic scoring. A blank ID creates a local player who will need to be linked for scoring.</small>}
      </fieldset>}
      {ended ? team && <>
        <div className="booster-save manager-review">
          {old ? <p>{team?.name} keeps the original winning bid{old.soldPriceCr != null && ' of ' + formatPriceCr(old.soldPriceCr)}. Pending offers for {old.name} will close.</p>
            : <p>Select the outgoing player to review this replacement.</p>}
          <button type="submit" disabled={!old || (source === 'pool' ? !incoming : !role || !franchise)}>Review replacement</button>
        </div>
        <dialog ref={dialog} className="manager-dialog" aria-labelledby="review-title">
          <h3 id="review-title">Confirm replacement</h3>
          <p>{team?.name}</p>
          <div className="manager-summary"><span>Out</span><strong>{old?.name}</strong>
            <span>In</span><strong>{review?.name}</strong>
            {source === 'new' && <><span>Details</span><strong>{role} · {franchise}</strong></>}</div>
          <p>The team’s purse stays the same. Past scores stay with the original player. Pending trade offers for the outgoing player will close.</p>
          <div className="booster-save">
            <button type="button" onClick={() => dialog.current?.close()}>Cancel</button>
            <button type="button" disabled={!old || !review || (source === 'pool' && !incoming)} onClick={() => {
              dialog.current?.close();
              if (review && old) socket.publish('manage-player', review.payload);
            }}>Confirm replacement</button>
          </div>
        </dialog>
      </> : <button className="squad-primary" disabled={action !== 'ADD' && !old}>
        {action === 'EDIT' ? 'Save changes' : actions[action]}
      </button>}
    </form>
  );
}
