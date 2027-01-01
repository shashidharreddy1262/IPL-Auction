import { useState } from 'react';
import { CalendarDaysIcon } from '@heroicons/react/24/outline';
import BoosterPicker from './BoosterPicker';
import ScheduleDatePicker from './ScheduleDatePicker';
import type { MatchWeek } from './boosterCards';
import { matchDay, shift, suggestWeeks, weekIssue } from './matchWeeks';
import type { Fixture } from './useFixtures';

interface Props {
  season: number;
  matches: Fixture[];
  now: number;
  saved?: MatchWeek[];
  onSave: (weeks: MatchWeek[]) => Promise<void>;
  cancel: () => void;
}

const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const pattern = (index: number) => days[index] + ' – ' + days[(index + 6) % 7];

export default function MatchWeekEditor({ season, matches, now, saved, onSave, cancel }: Props) {
  const [weeks, setWeeks] = useState(() => saved?.length ? saved : suggestWeeks(matches, 6, now));
  const [weekday, setWeekday] = useState(saved?.length ? '' : '6');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const problem = weekIssue(weeks, matches, now);
  const last = weeks[weeks.length - 1];
  const locked = new Set(matches.filter(m => Date.parse(m.startsAt) <= now).map(m => m.weekStart));

  function update(next: MatchWeek[]) {
    setWeeks(next);
    setWeekday('');
    setError('');
  }

  function change(index: number, key: 'start' | 'end', value: string) {
    const next = weeks.map(row => ({ ...row }));
    next[index][key] = value;
    if (key === 'end' && next[index + 1] && !next[index + 1].playoffs) next[index + 1].start = shift(value, 1);
    update(next);
  }

  return (
    <form className="fixture-editor week-editor" onSubmit={async event => {
      event.preventDefault();
      if (problem || saving) return;
      setSaving(true);
      setError('');
      try { await onSave(weeks); }
      catch (e) {
        setError(e instanceof Error ? e.message : 'Could not save match weeks.');
        setSaving(false);
      }
    }}>
      <h3><CalendarDaysIcon aria-hidden="true" />Set match weeks</h3>
      <p>Choose a weekly pattern to rebuild the dates. Adjust the opening week, merge a short final week or set a separate playoff round. Dates include both days in IST.</p>
      <div className="booster-week">
        <BoosterPicker label="Rebuild weeks" value={weekday} disabled={saving}
          choices={days.map((_, i) => ({ value: String(i), label: pattern(i) }))}
          onChoose={value => {
            update(suggestWeeks(matches, Number(value), now));
            setWeekday(value);
          }}>
          <CalendarDaysIcon aria-hidden="true" />
          <span className="booster-description"><small>Regular weeks</small>
            <strong>{weekday ? pattern(Number(weekday)) : 'Custom dates'}</strong></span>
        </BoosterPicker>
      </div>
      {weeks.map((week, i) => {
        const count = matches.filter(m => week.start <= matchDay(m) && matchDay(m) <= week.end).length;
        const title = week.playoffs ? 'Playoffs' : 'Week ' + (i + 1);
        const previous = weeks[i - 1];
        const fixed = locked.has(week.start);
        return (
          <div key={i} className="week-row">
            <div><strong>{title}</strong><small>{count} {count === 1 ? 'match' : 'matches'}</small></div>
            {(['start', 'end'] as const).map(key => (
              <ScheduleDatePicker key={key} dateOnly context={title} label={key === 'start' ? 'From' : 'Through'}
                value={week[key]} min={season + '-01-01'} max={season + '-12-31'}
                disabled={saving || (key === 'start' ? fixed || (i > 0 && !week.playoffs) : locked.has(weeks[i + 1]?.start))}
                onApply={value => change(i, key, value)} />
            ))}
            <div className="fixture-actions">
              {previous && !week.playoffs && !fixed && <button type="button" disabled={saving}
                onClick={() => update([...weeks.slice(0, i - 1), { ...previous, end: week.end }, ...weeks.slice(i + 1)])}>
                Merge with previous
              </button>}
              {!week.playoffs && !fixed && week.start < week.end && <button type="button" disabled={saving}
                onClick={() => {
                  const start = shift(week.start, 7) <= week.end ? shift(week.start, 7) : week.end;
                  update([...weeks.slice(0, i), { ...week, end: shift(start, -1) }, { ...week, start }, ...weeks.slice(i + 1)]);
                }}>Split</button>}
              {week.playoffs && !fixed && !matches.some(m => m.stage !== 'League') &&
                <button type="button" disabled={saving} onClick={() => update(weeks.slice(0, -1))}>Remove</button>}
              {fixed && <small>In play</small>}
            </div>
          </div>
        );
      })}
      {last && !last.playoffs && <div className="fixture-actions">
        <button type="button" disabled={saving} onClick={() => update([...weeks, {
          start: shift(last.end, 1), end: shift(last.end, 7), playoffs: true,
        }])}>Add playoff week</button>
      </div>}
      <p>Captains follow the first match of their original week. When weeks merge, the latest saved pair applies. Boosters stay on their selected matches.</p>
      {(problem || error) && <p role="alert">{problem || error}</p>}
      <div className="fixture-actions">
        <button type="button" disabled={saving} onClick={cancel}>Cancel</button>
        <button type="submit" className="fixture-primary" disabled={saving || !!problem}>{saving ? 'Saving…' : 'Save match weeks'}</button>
      </div>
    </form>
  );
}
