import { useState } from 'react';
import { IPL_SEASON, useFixtures, type Fixture } from './useFixtures';
import './FixturePanel.css';

const day = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', weekday: 'short' });
const time = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit', hour12: true });

export function FixtureList({ matches }: { matches: Fixture[] }) {
  return (
    <ol className="fixture-list">
      {matches.map(match => {
        const start = new Date(match.startsAt);
        return (
          <li key={match.matchNumber}>
            <time dateTime={match.startsAt}>{day.format(start)} <span>{time.format(start)}</span></time>
            <strong>{match.teamOne} vs {match.teamTwo}</strong>
            <span>{match.venue}</span>
            <small>{match.stage === 'League' ? `Match ${match.matchNumber}` : match.stage}</small>
          </li>
        );
      })}
    </ol>
  );
}

export default function FixturePanel({ season = IPL_SEASON }: { season?: number }) {
  const result = useFixtures(season);
  const [team, setTeam] = useState('');
  if (!result) return <p role="status">Loading the IPL schedule…</p>;
  const { matches, error } = result;
  if (!matches.length && !error) return <p className="results-note">No fixtures have been published for this season.</p>;
  const teams = [...new Set(matches.flatMap(m => [m.teamOne, m.teamTwo]))].sort();
  const visible = matches.filter(m => !team || m.teamOne === team || m.teamTwo === team);
  const dummy = matches.some(m => m.dummy);
  return (
    <section className="fixture-panel">
      <h2>IPL {season} schedule {dummy && <span>Test data</span>}</h2>
      {error ? <p>The schedule could not be loaded. Refresh to try again.</p> : (
        <>
          {dummy && <p>These test dates use the 2026 fixtures and playoff pairings. All times are in IST.</p>}
          <div className="fixture-filters">
            <select aria-label="Filter matches by franchise" value={team} onChange={e => setTeam(e.target.value)}>
              <option value="">All franchises</option>
              {teams.map(code => <option key={code}>{code}</option>)}
            </select>
            <span>{visible.length} matches · IST</span>
          </div>
          <FixtureList key={team} matches={visible} />
        </>
      )}
    </section>
  );
}
