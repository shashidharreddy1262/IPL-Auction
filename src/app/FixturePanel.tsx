import { useState } from 'react';
import { CalendarDaysIcon, ClockIcon, PencilSquareIcon, PlusIcon, UserGroupIcon } from '@heroicons/react/24/outline';
import FixtureDetails from './FixtureDetails';
import FixtureEditor from './FixtureEditor';
import BoosterPicker from './BoosterPicker';
import { useSearchParams } from 'react-router-dom';
import MatchWeekEditor from './MatchWeekEditor';
import { weekTitle, type MatchWeek } from './boosterCards';
import PickDeadlineEditor from './PickDeadlineEditor';
import { displayWeeks, matchDay } from './matchWeeks';
import type { League } from './leagues';
import { wplTeamLogos } from '../data/teamLogos';
import { IPL_SEASON, fixtureTeamLabel, useFixtures, type Fixture } from './useFixtures';
import './BoosterDeck.css';
import './FixturePanel.css';

export function FixtureList({ league, matches, now, onEdit, periods }: { league: League; periods?: MatchWeek[]; matches: Fixture[]; now: number; onEdit?: (match: Fixture) => void }) {
  const weeks = new Map<string, Fixture[]>();
  for (const match of matches) {
    if (!weeks.has(match.weekStart)) weeks.set(match.weekStart, []);
    weeks.get(match.weekStart)?.push(match);
  }
  return (
    <div className="fixture-list" role="region" aria-label="Matches by week" tabIndex={0}>
      {Array.from(weeks, ([week, fixtures]) => (
        <section key={week}>
          <h3><CalendarDaysIcon aria-hidden="true" />{weekTitle(week, periods)}</h3>
          <ol>
            {fixtures.map(match => {
              const start = new Date(match.startsAt);
              return (
                <li key={match.matchNumber} className={onEdit ? 'fixture-row fixture-manage' : 'fixture-row'}>
                  <FixtureDetails league={league} match={match} />
                  {onEdit && (start.getTime() > now
                    ? <button type="button" className="fixture-edit" aria-label={'Edit match ' + match.matchNumber}
                        onClick={() => onEdit(match)}><PencilSquareIcon aria-hidden="true" />Edit</button>
                    : <small className="fixture-locked">Locked</small>)}
                </li>
              );
            })}
          </ol>
        </section>
      ))}
    </div>
  );
}

export default function FixturePanel({ roomId, league, sessionKey }: { roomId: string; league: League; sessionKey?: string | null }) {
  const result = useFixtures(roomId);
  const [params, setParams] = useSearchParams();
  const editWeeks = !!sessionKey && params.get('weeks') === 'edit';
  const closeWeeks = () => setParams({ view: 'schedule' }, { replace: true });
  const season = result?.season ?? IPL_SEASON;
  const [editing, setEditing] = useState<Fixture | 'new' | 'deadlines'>();
  const [notice, setNotice] = useState('');
  const openEditor = (match: Fixture | 'new' | 'deadlines') => { setNotice(''); setEditing(match); };
  const [team, setTeam] = useState('');
  const matches = result?.matches ?? [];
  const teams = [...new Set(matches.flatMap(m => [m.teamOne, m.teamTwo]))]
    .filter(code => league !== 'WPL' || Object.hasOwn(wplTeamLogos, code)).sort();
  const restDay = league === 'WPL' && season === 2027 && !matches.some(m => matchDay(m) === '2027-02-06');
  const visible = matches.filter(m => !team || m.teamOne === team || m.teamTwo === team);
  const dummy = matches.some(m => m.dummy);
  return (
    <section className="booster-deck fixture-panel" aria-labelledby="fixture-title">
      <div className="booster-heading">
        <div>
          <span>Match calendar</span>
          <h2 id="fixture-title">{league} {season} <em>schedule</em></h2>
        </div>
        {teams.length > 0 && (
          <div className="booster-week">
            <BoosterPicker label="Filter by franchise" value={team} onChoose={setTeam}
              choices={[{ value: '', label: 'All franchises' }, ...teams.map(code => ({ value: code, label: code }))]}>
              <UserGroupIcon aria-hidden="true" />
              <span className="booster-description">
                <small>Franchise</small>
                <strong>{team || 'All franchises'}</strong>
              </span>
            </BoosterPicker>
          </div>
        )}
      </div>
      {sessionKey && result && !result.error && (
        editWeeks ? <MatchWeekEditor season={season} saved={result.weeks} matches={matches} now={result.now}
          cancel={closeWeeks} onSave={async weeks => {
            await result.save(weeks, sessionKey);
            setNotice('Match weeks saved for this room');
            setTeam('');
            closeWeeks();
          }} /> : editing === 'deadlines' ? <PickDeadlineEditor saved={result.deadlines}
          cancel={() => setEditing(undefined)} onSave={async values => {
            await result.save(values, sessionKey);
            setEditing(undefined);
            setNotice('Pick deadlines saved for this room');
          }} /> : editing ? <FixtureEditor league={league} key={editing === 'new' ? 'new' : editing.matchNumber}
          match={editing === 'new' ? undefined : editing} season={season}
          cancel={() => setEditing(undefined)}
          onSave={async edit => {
            await result.save(edit, sessionKey);
            setEditing(undefined);
            setNotice((edit.matchNumber ? 'Match updated' : 'Match added') + ' · ' + fixtureTeamLabel(edit.teamOne) + ' vs ' + fixtureTeamLabel(edit.teamTwo));
            setTeam('');
          }} /> :
          <div className="fixture-admin">
            <p role="status">{notice || 'Auctioneer · Manage matches for this room'}</p>
            {matches.some(m => m.stage === 'League') && <button type="button"
              onClick={() => setParams({ view: 'schedule', weeks: 'edit' }, { replace: true })}>
              <CalendarDaysIcon aria-hidden="true" />Set match weeks
            </button>}
            <button type="button" onClick={() => openEditor('deadlines')}>
              <ClockIcon aria-hidden="true" />Pick deadlines
            </button>
            <button type="button" className="fixture-primary" onClick={() => openEditor('new')}>
              <PlusIcon aria-hidden="true" />Add match
            </button>
          </div>
      )}
      {!result ? <p role="status">Loading the {league} schedule…</p>
        : result.error ? <p role="alert">The schedule could not be loaded. Refresh to try again.</p>
        : !matches.length ? <p>No fixtures have been published for this season.</p>
        : (
          <>
            <div className="fixture-info">
              <strong role="status">{visible.length} {visible.length === 1 ? 'match' : 'matches'}{team && ' · ' + team}</strong>
              {restDay && <p><span>6 Feb</span>Rest day</p>}
              {dummy && <p><span>Test data</span>Includes sample fixtures from 2026.</p>}
            </div>
            <FixtureList league={league} key={team} periods={displayWeeks(matches, result.weeks)} matches={visible} now={result.now} onEdit={sessionKey && !editing && !editWeeks ? openEditor : undefined} />
          </>
        )}
    </section>
  );
}
