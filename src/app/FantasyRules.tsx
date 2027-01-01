import { useEffect, useState, type FormEvent } from 'react';
import { AdjustmentsHorizontalIcon, PencilSquareIcon } from '@heroicons/react/24/outline';
import { buildApiUrl } from '../config/api';
import './FantasyRules.css';

interface Rule {
  key: string;
  group: string;
  label: string;
  defaultValue: number;
  unit: 'pts' | 'balls' | 'overs';
  min: number;
  max: number;
}

interface Settings {
  rules: Rule[];
  overrides: Record<string, number>;
}

function display(value: number, unit: Rule['unit']) {
  return unit === 'pts' ? (value > 0 ? '+' : '') + value : value + ' ' + unit;
}

export default function FantasyRules({ roomId, sessionKey }: { roomId: string; sessionKey?: string | null }) {
  const url = buildApiUrl('/api/rooms/' + roomId + '/fantasy-rules');
  const [settings, setSettings] = useState<Settings>();
  const [draft, setDraft] = useState<Record<string, string> | null>(null);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [showDefaults, setShowDefaults] = useState(false);
  const [busy, setBusy] = useState(false);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    fetch(url, { signal: controller.signal, cache: 'no-store' })
      .then(response => {
        if (!response.ok) throw new Error();
        return response.json();
      })
      .then((next: Settings) => { if (!controller.signal.aborted) setSettings(next); })
      .catch(() => { if (!controller.signal.aborted) setError('Could not load fantasy rules.'); });
    return () => controller.abort();
  }, [url, retry]);

  if (!settings) return error ? (
    <p role="alert" className="results-error">{error}{' '}
      <button className="rule-button" onClick={() => { setError(''); setRetry(n => n + 1); }}>Retry</button>
    </p>
  ) : <p role="status">Loading fantasy rules…</p>;

  const { rules, overrides } = settings;
  const groups = [...new Set(rules.map(rule => rule.group))];
  const current = (rule: Rule) => overrides[rule.key] ?? rule.defaultValue;
  const count = Object.keys(overrides).length;
  const editing = !!sessionKey && draft !== null;
  const changed = draft && rules.some(rule => String(current(rule)) !== draft[rule.key]);

  function edit(defaults: boolean) {
    setShowDefaults(false);
    setError('');
    setSaved(false);
    setDraft(Object.fromEntries(rules.map(rule => [rule.key, String(defaults ? rule.defaultValue : current(rule))])));
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!sessionKey || !draft || !changed || busy) return;
    const values = Object.fromEntries(rules.map(rule => [rule.key, Number(draft[rule.key])]));
    setBusy(true);
    setError('');
    try {
      const response = await fetch(url, {
        method: 'POST', credentials: 'include',
        headers: { 'Content-Type': 'application/json', 'X-Auction-Session': sessionKey },
        body: JSON.stringify(values),
      });
      if (!response.ok) {
        setError([400, 401, 403].includes(response.status) ? await response.text() : 'Unable to save these rules. Please retry.');
        return;
      }
      setSettings(await response.json());
      setDraft(null);
      setSaved(true);
    } catch {
      setError('Unable to save these rules. Check the connection and retry.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="fantasy-rules" onSubmit={save}>
      <header>
        <div>
          <span className="rules-kicker"><AdjustmentsHorizontalIcon aria-hidden="true" />Room {roomId.toUpperCase()}</span>
          <h2>Fantasy <em>rules</em></h2>
          <p>{editing ? 'Edit the values below and save to apply them.' : showDefaults ? 'Viewing the original defaults.'
            : count ? count + ' custom ' + (count === 1 ? 'value' : 'values') + ' outlined in gold.' : 'This room uses the default scores.'}
            {' '}Only the auctioneer can edit them.</p>
        </div>
        {!editing && (count > 0 || sessionKey) && (
          <div className="rules-actions">
            {count > 0 && (
              <button type="button" className="rule-button" onClick={() => setShowDefaults(value => !value)}>
                {showDefaults ? 'View room rules' : 'View defaults'}
              </button>
            )}
            {sessionKey && !showDefaults && (
              <button type="button" className="rule-button primary" onClick={() => edit(false)}>
                <PencilSquareIcon aria-hidden="true" />Edit rules
              </button>
            )}
          </div>
        )}
      </header>
      {saved && <p className="rules-saved" role="status">Saved. Open Leaderboard to see recalculated points.</p>}
      <p>Points are calculated from the scorecard. Only the highest milestone and wicket haul apply per innings.
        Rate bonuses and penalties apply once the minimum is reached.</p>
      <div className="rules-grid">
        {groups.map(group => (
          <section key={group} className="rules-group">
            <h3>{group}</h3>
            <div className="rules-columns rules-head"><span>Condition</span><span>{showDefaults ? 'Default' : 'Points'}</span></div>
            {rules.filter(rule => rule.group === group).map(rule => {
              const value = editing ? Number(draft[rule.key]) : showDefaults ? rule.defaultValue : current(rule);
              return (
                <div key={rule.key} className="rules-columns" data-custom={value !== rule.defaultValue}>
                  <span>{rule.label}</span>
                  {editing ? (
                    <input aria-label={group + ', ' + rule.label + ' in ' + rule.unit}
                      type="number" step="1" min={rule.min} max={rule.max} required disabled={busy}
                      value={draft[rule.key]} onChange={event => setDraft({ ...draft, [rule.key]: event.target.value })} />
                  ) : <b>{display(value, rule.unit)}</b>}
                </div>
              );
            })}
          </section>
        ))}
      </div>
      <aside>
        <h3>How points are applied</h3>
        <p>A duck requires a confirmed dismissal and an eligible role. Starting XI points require explicit lineup data.
          If the scorecard omits the run-out type, the unclassified value applies.</p>
        <p>The captain earns 2× and the vice-captain earns 1.5×. An eligible match booster doubles that subtotal.</p>
      </aside>
      {editing && (
        <footer>
          <p>Saving changes recalculates this room’s past and future matches with saved scorecards. Previous emails stay unchanged.</p>
          {error && <p role="alert" className="results-error">{error}</p>}
          <div>
            <button className="rule-button" type="button" disabled={busy} onClick={() => edit(true)}>Use defaults</button>
            <button className="rule-button" type="button" disabled={busy} onClick={() => { setDraft(null); setError(''); }}>Cancel</button>
            <button className="rule-button primary" type="submit" disabled={busy || !changed}>{busy ? 'Saving…' : 'Save & recalculate'}</button>
          </div>
        </footer>
      )}
    </form>
  );
}
