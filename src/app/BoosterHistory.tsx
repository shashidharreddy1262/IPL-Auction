import { CalendarDaysIcon, ClockIcon } from '@heroicons/react/24/outline';
import { boosterNames, weekTitle, type MatchWeek } from './boosterCards';
import { fixtureLabel, type Fixture } from './useFixtures';
import type { WeekHistory } from './useAuctionConnection';
import './BoosterHistory.css';

const savedTime = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata',
});

function Timestamp({ value }: { value: string }) {
  return <time dateTime={value}>{savedTime.format(new Date(value))} IST</time>;
}

function WeekRow({ entry, currentWeek, matches, weeks }: { entry: WeekHistory; currentWeek: string; matches?: Fixture[]; weeks?: MatchWeek[] }) {
  const { weekStart, picks, booster, lockedAt } = entry;
  const [latest, ...earlier] = picks;
  const fixture = matches?.find(match => match.matchNumber === entry.matchNumber);
  return (
    <article className="history-week">
      <h4>
        {weekTitle(weekStart, weeks)}
        {weekStart === currentWeek && <small>This week</small>}
      </h4>
      <dl>
        <div><dt>Captain</dt><dd>{latest?.captain ?? 'No pick'}</dd></div>
        <div><dt>Vice-captain</dt><dd>{latest?.viceCaptain ?? 'No pick'}</dd></div>
        <div>
          <dt>Season booster</dt>
          <dd>{booster ? <strong>{boosterNames[booster]}</strong> : 'None'}</dd>
          {entry.matchNumber != null && <small className="booster-match">
            {fixture ? fixtureLabel(fixture) : 'Match ' + entry.matchNumber}
            {entry.matchStartsAt && <Timestamp value={entry.matchStartsAt} />}
          </small>}
          {booster && entry.matchNumber == null && <small className="booster-match">No match selected</small>}
          {lockedAt && entry.matchNumber != null && <small>Locked <Timestamp value={lockedAt} /></small>}
        </div>
      </dl>
      {latest && <small>Picks saved <Timestamp value={latest.savedAt} /></small>}
      {earlier.length > 0 && (
        <details>
          <summary>Earlier picks ({earlier.length})</summary>
          {earlier.map(({ captain, viceCaptain, savedAt }, index) => (
            <div key={savedAt + index}>
              <span>{captain} (C) · {viceCaptain} (VC)</span>
              <Timestamp value={savedAt} />
            </div>
          ))}
        </details>
      )}
    </article>
  );
}

export default function BoosterHistory({ history, currentWeek, matches, weeks }: { history?: WeekHistory[]; currentWeek: string; matches?: Fixture[]; weeks?: MatchWeek[] }) {
  const past = history?.filter(row => row.weekStart <= currentWeek) ?? [];
  const future = history?.filter(row => row.weekStart > currentWeek).reverse() ?? [];
  return (
    <section className="booster-history" aria-labelledby="history-heading">
      <h3 id="history-heading"><ClockIcon aria-hidden="true" />Weekly history</h3>
      {!history ? <p>Update the auction server to see your history.</p>
        : !past.length ? <p>Your saved weeks will appear here when they begin.</p>
        : past.map(entry => <WeekRow key={entry.weekStart} entry={entry} currentWeek={currentWeek} matches={matches} weeks={weeks} />)}
      {future.length > 0 && (
        <section className="history-future" aria-labelledby="upcoming-heading">
          <h3 id="upcoming-heading"><CalendarDaysIcon aria-hidden="true" />Upcoming weeks ({future.length})</h3>
          {future.map(entry => <WeekRow key={entry.weekStart} entry={entry} currentWeek={currentWeek} matches={matches} weeks={weeks} />)}
        </section>
      )}
    </section>
  );
}
