import { useState, type FormEvent } from 'react';
import type { Player, TeamWithPlayers } from '../types';
import type { useAuctionConnection } from './useAuctionConnection';

interface Props {
  socket: ReturnType<typeof useAuctionConnection>;
  teams: TeamWithPlayers[];
  pool: Player[];
  unsold: Player[];
  ended: boolean;
}

const actions = { ADD: 'Add player', EDIT: 'Edit player', REPLACE: 'Replace player', REMOVE: 'Remove player' };
type Action = keyof typeof actions;

const setNumber = (player?: Player) => Number(player?.setId?.match(/\d+/)?.[0] ?? 1);

export default function PlayerManager(props: Props) {
  const { socket, pool, ended } = props;
  return (
    <details className="squad-tools">
      <summary>{ended ? 'Replace a squad player' : `Manage player sets · ${pool.length} players`}</summary>
      <p>{ended
        ? 'The replacement joins the same team at the original price. Pending offers for the outgoing player will close.'
        : 'Changes apply only to this room. Edit a player to move sets or replace a withdrawn player before starting.'}</p>
      <PlayerForm key={socket.playerUpdate.count} {...props} />
      {socket.playerUpdate.message && <p className="squad-feedback" role="status">{socket.playerUpdate.message}</p>}
    </details>
  );
}

function PlayerForm({ socket, pool, unsold, ended, teams }: Props) {
  const [action, setAction] = useState<Action>(ended ? 'REPLACE' : 'ADD');
  const [teamId, setTeam] = useState('');
  const [outgoingId, setOutgoing] = useState('');
  const [existingId, setExisting] = useState('');
  const team = teams.find(t => t.id === teamId);
  const players = ended ? team?.players ?? [] : pool;
  const old = players.find(p => p.id === outgoingId);
  const editing = action === 'EDIT' ? old : undefined;
  const choices = [...pool, ...unsold];
  const incoming = choices.find(p => p.id === existingId);
  const sets = new Map(pool.map(p => [setNumber(p), p.setContains]));
  const showDetails = action !== 'REMOVE' && !incoming && (action === 'ADD' || !!old);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const player = showDetails ? {
      id: data.get('playerId'), name: data.get('name'), country: data.get('country'),
      role: data.get('role'), basePriceCr: ended ? old?.soldPriceCr : Number(data.get('price')),
      setNumber: ended ? setNumber(old) : Number(data.get('set')), setContains: data.get('label'),
      franchise: data.get('franchise'), capped: data.has('capped'),
    } : null;
    if (action === 'REMOVE' && !window.confirm(`Remove ${old?.name} from this room?`)) return;
    if (action === 'REPLACE' && !window.confirm(
      `Replace ${old?.name} with ${incoming?.name ?? player?.name}${team ? ' for ' + team.name : ''}?`
    )) return;
    socket.publish('manage-player', {
      action, teamId: team ? Number(team.id) : null, outgoingId: old?.id, existingId: incoming?.id, player,
    });
  }

  return (
    <form onSubmit={submit}>
      <div className="squad-fields">
        {ended ? (
          <label>Team
            <select aria-label="Team" value={teamId} required onChange={e => { setTeam(e.target.value); setOutgoing(''); }}>
              <option value="">Choose a team</option>
              {teams.filter(t => t.players.length).map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          </label>
        ) : (
          <label>Action
            <select value={action} onChange={e => { setAction(e.target.value as Action); setOutgoing(''); }}>
              {Object.entries(actions).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
        )}
        {action !== 'ADD' && <label>Current player
          <select required value={old?.id ?? ''} onChange={e => setOutgoing(e.target.value)}>
            <option value="">Choose a player</option>
            {players.map(p => <option key={p.id} value={p.id}>{p.name}{ended ? '' : ' · Set ' + setNumber(p)}</option>)}
          </select>
        </label>}
        {ended && <label>Replacement
          <select value={incoming?.id ?? ''} onChange={e => setExisting(e.target.value)}>
            <option value="">Enter a new player</option>
            {choices.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </label>}
      </div>
      {showDetails && <fieldset key={action + outgoingId}>
        <legend>{editing ? 'Player details' : 'New player'}</legend>
        <div className="squad-fields">
          <label>Player name<input name="name" required maxLength={100} defaultValue={editing?.name} /></label>
          <label>Role<select name="role" defaultValue={editing?.role}>
            {['Batsman', 'Bowler', 'All-Rounder', 'Wicket-Keeper'].map(role => <option key={role}>{role}</option>)}
          </select></label>
          <label>Country<input name="country" maxLength={100} defaultValue={editing?.country ?? 'India'} /></label>
          <label>Franchise<input name="franchise" maxLength={100} defaultValue={editing?.franchise} placeholder="e.g. RCB" /></label>
          {!ended && <>
            <label>Base price (Cr)<input type="number" name="price" min="0.01" step="0.01" required
              defaultValue={old?.basePriceCr ?? 0.3} /></label>
            <label>Set number<input type="number" name="set" min="1" step="1" required list="room-sets"
              defaultValue={setNumber(old)} /></label>
            <datalist id="room-sets">
              {[...sets].map(([n, label]) => <option key={n} value={n}>{label}</option>)}
            </datalist>
            <label>New set label<input name="label" maxLength={100} placeholder="Optional" defaultValue={old?.setContains} /></label>
          </>}
          <label>CricketData player ID<input name="playerId" maxLength={50} pattern="[A-Za-z0-9_\-]+"
            readOnly={!!editing} defaultValue={editing?.id} placeholder="Optional for testing" /></label>
          <label className="squad-check"><input name="capped" type="checkbox" defaultChecked={editing?.capped} />Capped</label>
        </div>
        {!editing && <small>Use the provider ID for automatic fantasy scoring. Leave blank to generate a local ID.</small>}
      </fieldset>}
      <button className="squad-primary" disabled={action !== 'ADD' && !old}>
        {action === 'EDIT' ? 'Save changes' : actions[action]}
      </button>
    </form>
  );
}
