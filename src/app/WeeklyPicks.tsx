import { useState } from 'react';
import { FixtureList } from './FixturePanel';
import { IPL_SEASON, useFixtures } from './useFixtures';
import type { TeamWithPlayers } from '../types';
import type { useAuctionConnection } from './useAuctionConnection';

function shiftDay(day: string, offset: number) {
  const date = new Date(day);
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toISOString().slice(0, 10);
}

function weekLabel(monday: string) {
  const format = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
  return format.formatRange(new Date(monday), new Date(shiftDay(monday, 6)));
}

interface Props {
  socket: ReturnType<typeof useAuctionConnection>;
  team?: TeamWithPlayers;
  season?: number;
}

export default function WeeklyPicks({ socket, team, season }: Props) {
  // Legacy rooms and fully sold, restored squads can lack a catalog year.
  const fixtures = useFixtures(season ?? IPL_SEASON)?.matches ?? [];
  const [week, setWeek] = useState('');
  const [matchDate, setMatchDate] = useState('');
  const { schedule, publish } = socket;
  if (!schedule || !team) return <p role="status">Loading weekly picks…</p>;
  const weekStart = week || schedule.currentWeek;
  const saved = schedule.selections.find(s => s.weekStart === weekStart);
  const owned = (id: string) => team.players.find(player => player.id === id);
  const missing = schedule.selections.filter(s => !owned(s.captainId) || !owned(s.viceCaptainId));
  const needsChange = saved && (!owned(saved.captainId) || !owned(saved.viceCaptainId));
  const weeks = Array.from({ length: 10 }, (_, i) => shiftDay(schedule.currentWeek, i * 7));
  const fixtureWeeks = fixtures.map(match => match.weekStart).filter(start => start >= schedule.currentWeek);
  const options = [...new Set([...weeks, ...fixtureWeeks, ...schedule.selections.map(s => s.weekStart), weekStart])].sort();
  const thisWeek = fixtures.filter(match => match.weekStart === weekStart);

  return (
    <section className="squad-tools" id="weekly-picks" aria-label="Weekly picks">
      <h2>Weekly picks · {team.name}</h2>
      <p>Monday to Sunday, India time. Save before the match starts. Changes apply to upcoming matches only.</p>
      {missing.length > 0 && !needsChange && (
        <p className="squad-feedback">Your squad changed. Review weeks marked “Update picks”.</p>
      )}
      <div className="squad-fields">
        <label>Match week
          <select value={weekStart} onChange={event => {
            setWeek(event.target.value);
            setMatchDate('');
          }}>
            {options.map(day => <option key={day} value={day}>
              {weekLabel(day)}{day === schedule.currentWeek ? ' · This week' : ''}
              {fixtureWeeks.includes(day) && ' · Matches'}
              {missing.some(s => s.weekStart === day) ? ' · Update picks'
                : schedule.selections.some(s => s.weekStart === day) ? ' · Saved' : ''}
            </option>)}
          </select>
        </label>
        <label>Or choose a match date
          <input type="date" min={schedule.currentWeek} max="9999-12-25" value={matchDate} onChange={event => {
            const date = event.target.value;
            setMatchDate(date);
            if (date && event.target.validity.valid) setWeek(shiftDay(date, -((new Date(date).getUTCDay() + 6) % 7)));
          }} />
        </label>
      </div>
      {thisWeek.length > 0 && (
        <details className="fixture-week">
          <summary>View {thisWeek.length} {thisWeek.length === 1 ? 'match' : 'matches'} · IST
            {thisWeek.some(match => match.dummy) && ' · Test data'}
          </summary>
          <FixtureList matches={thisWeek} />
        </details>
      )}
      {team.players.length < 2 ? <p>You need at least two players to choose captains.</p> : (
        <form key={[weekStart, saved?.captainId, saved?.viceCaptainId, ...team.players.map(p => p.id)].join('/')}
          onChange={event => {
            const form = event.currentTarget;
            const data = new FormData(form);
            const samePlayer = data.get('captain') && data.get('captain') === data.get('vice');
            form.querySelector<HTMLSelectElement>('select[name=vice]')?.setCustomValidity(samePlayer ? 'Choose two different players.' : '');
          }}
          onSubmit={event => {
            event.preventDefault();
            const form = new FormData(event.currentTarget);
            publish('save-picks', { weekStart, captainId: form.get('captain'), viceCaptainId: form.get('vice') });
          }}>
          <div className="squad-fields">
            {(['captain', 'vice'] as const).map(field => {
              const id = field === 'captain' ? saved?.captainId : saved?.viceCaptainId;
              return (
                <label key={field}>{field === 'captain' ? 'Captain · 2×' : 'Vice-captain · 1.5×'}
                  <select name={field} required defaultValue={id && owned(id) ? id : ''}>
                    <option value="">Choose a player</option>
                    {team.players.map(player => <option key={player.id} value={player.id}>{player.name}</option>)}
                  </select>
                </label>
              );
            })}
            <button className="squad-primary">Save picks</button>
          </div>
          <p role="status" className="squad-feedback">
            {needsChange ? 'Your squad changed. Choose a replacement for the missing pick.'
              : saved ? `Saved for ${weekLabel(weekStart)} · ${owned(saved.captainId)?.name} (2×) · ${owned(saved.viceCaptainId)?.name} (1.5×)`
              : 'No picks saved for this week. All players score at 1×.'}
          </p>
        </form>
      )}
    </section>
  );
}
