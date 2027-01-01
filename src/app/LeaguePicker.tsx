import { CheckIcon } from '@heroicons/react/24/outline';
import { leagueIds, leagues, type Availability, type League } from './leagues';
import './LeaguePicker.css';

interface Props {
  selected: League;
  onChange: (league: League) => void;
  catalogs: Availability[];
  disabled?: boolean;
}

export default function LeaguePicker({ selected, onChange, catalogs, disabled }: Props) {
  return (
    <div className="league-picker" role="group" aria-label="Available leagues">
      <span>Available leagues</span>
      {leagueIds.map(id => {
        const current = catalogs.find(row => row.league === id);
        return (
          <button key={id} type="button" aria-pressed={selected === id} disabled={disabled}
            onClick={() => onChange(id)} title={leagues[id].name}>
            <i aria-hidden="true">{selected === id && <CheckIcon />}</i>
            {leagues[id].label}
            {current && <small>{current.playerCount ? current.playerCount + ' players' : 'No players'}</small>}
          </button>
        );
      })}
    </div>
  );
}
