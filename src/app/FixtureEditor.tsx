import { useEffect, useRef, useState } from 'react';
import { CalendarDaysIcon } from '@heroicons/react/24/outline';
import BoosterPicker from './BoosterPicker';
import { indiaDateTime } from './roomAccess';
import type { League } from './leagues';
import { wplTeamLogos } from '../data/teamLogos';
import { fixtureTeamLabel, type Fixture, type FixtureEdit } from './useFixtures';

const iplFranchises = ['CSK', 'DC', 'GT', 'KKR', 'LSG', 'MI', 'PBKS', 'RCB', 'RR', 'SRH'];
const iplStages = ['League', 'Qualifier 1', 'Eliminator', 'Qualifier 2', 'Final'];

const wplStages = ['League', 'Eliminator', 'Final'];
const wplFranchises = Object.keys(wplTeamLogos);
const playoffSlots: Record<string, string[]> = { Eliminator: ['2nd', '3rd'], Final: ['1st', 'ELW'] };

interface Props {
  league: League;
  match?: Fixture;
  season: number;
  onSave: (edit: FixtureEdit) => Promise<void>;
  cancel: () => void;
}

export default function FixtureEditor({ league, match, season, onSave, cancel }: Props) {
  const franchises = league === 'WPL' ? wplFranchises : iplFranchises;
  const stages = league === 'WPL' ? wplStages : iplStages;
  const [teamOne, setOne] = useState(match?.teamOne ?? '');
  const [teamTwo, setTwo] = useState(match?.teamTwo ?? '');
  const [stage, setStage] = useState(match?.stage ?? 'League');
  const slots = league === 'WPL' ? playoffSlots[stage] : undefined;
  function changeStage(next: string) {
    if (stage === next) return;
    setStage(next);
    if (!franchises.includes(teamOne)) setOne('');
    if (!franchises.includes(teamTwo)) setTwo('');
  }

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
    heading.current?.scrollIntoView({ block: 'nearest' });
  }, []);

  return (
    <form className="fixture-editor" onSubmit={async event => {
      event.preventDefault();
      if (saving || !teamOne || !teamTwo) return;
      const data = new FormData(event.currentTarget);
      setError('');
      setSaving(true);
      try {
        await onSave({
          matchNumber: match?.matchNumber, teamOne, teamTwo, stage,
          startsAtIst: String(data.get('start')), venue: String(data.get('venue')).trim(),
        });
      } catch (failure) {
        setError(failure instanceof Error ? failure.message : 'Could not save the match.');
        setSaving(false);
      }
    }}>
      <h3 ref={heading} tabIndex={-1}><CalendarDaysIcon aria-hidden="true" />
        {match ? 'Edit match ' + match.matchNumber : 'Add match'}
      </h3>
      <p>Changes apply to this room only. {match && 'Locked boosters follow this match if you move it.'}</p>
      <fieldset disabled={saving}>
        {([
          ['Team 1', teamOne, setOne, teamTwo, slots ? [...franchises, slots[0]] : franchises],
          ['Team 2', teamTwo, setTwo, teamOne, slots ? [...franchises, slots[1]] : franchises],
          ['Stage', stage, changeStage, '', stages],
        ] as const).map(([label, value, select, other, options]) => (
          <BoosterPicker key={label} label={label} value={value} onChoose={select}
            choices={options.map(code => ({ label: fixtureTeamLabel(code), value: code, disabled: code === other }))}>
            <span className="booster-description">
              <small>{label}</small><strong>{fixtureTeamLabel(value) || 'Choose team'}</strong>
            </span>
          </BoosterPicker>
        ))}
        <label>Match start · IST
          <input name="start" type="datetime-local" required min={season + '-01-01T00:00'}
            max={season + '-12-31T23:59'} defaultValue={match && indiaDateTime(Date.parse(match.startsAt))} />
        </label>
        <label>Venue
          <input name="venue" required maxLength={100} defaultValue={match?.venue} placeholder="City or stadium" />
        </label>
      </fieldset>
      {error && <p role="alert">{error}</p>}
      <div className="fixture-actions">
        <button type="button" disabled={saving} onClick={cancel}>Cancel</button>
        <button className="fixture-primary" disabled={saving || !teamOne || !teamTwo} type="submit">
          {saving ? 'Saving…' : match ? 'Save changes' : 'Add match'}
        </button>
      </div>
    </form>
  );
}
