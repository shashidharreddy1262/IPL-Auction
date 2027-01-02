import { useState } from 'react';
import { ClockIcon } from '@heroicons/react/24/outline';
import { defaultDeadlines, type PickDeadlines } from './pickDeadlines';

interface Props {
  saved?: PickDeadlines;
  onSave: (values: PickDeadlines) => Promise<void>;
  cancel: () => void;
}

export default function PickDeadlineEditor({ saved = defaultDeadlines, onSave, cancel }: Props) {
  const [captain, setCaptain] = useState(String(saved.captainMinutes));
  const [booster, setBooster] = useState(String(saved.boosterMinutes));
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  return (
    <form className="fixture-editor deadline-editor" onSubmit={async event => {
      event.preventDefault();
      setBusy(true);
      setError('');
      try {
        await onSave({ captainMinutes: Number(captain), boosterMinutes: Number(booster) });
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Could not save pick deadlines.');
        setBusy(false);
      }
    }}>
      <h3><ClockIcon aria-hidden="true" />Pick deadlines</h3>
      <p>Set how early picks close for everyone in this room. Use 0 to close at match time.</p>
      <fieldset disabled={busy}>
        <label>
          <strong>Captain and vice-captain</strong>
          Minutes before the first match of each week
          <input type="number" required min="0" step="1" value={captain} onChange={event => setCaptain(event.target.value)} />
        </label>
        <label>
          <strong>Season boosters</strong>
          Minutes before the selected match
          <input type="number" required min="0" step="1" value={booster} onChange={event => setBooster(event.target.value)} />
        </label>
      </fieldset>
      {error && <p role="alert">{error}</p>}
      <div className="fixture-actions">
        <button type="button" disabled={busy} onClick={() => {
          setCaptain(String(defaultDeadlines.captainMinutes));
          setBooster(String(defaultDeadlines.boosterMinutes));
        }}>Reset to 60 minutes</button>
        <button type="button" disabled={busy} onClick={cancel}>Cancel</button>
        <button className="fixture-primary" type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save deadlines'}</button>
      </div>
    </form>
  );
}
