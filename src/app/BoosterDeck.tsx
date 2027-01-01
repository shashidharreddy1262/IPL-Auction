import { BoltIcon, CheckCircleIcon, GlobeAltIcon, ShieldCheckIcon } from '@heroicons/react/24/outline';
import { boosterNames, type Booster } from './boosterCards';
import './BoosterDeck.css';

const specials = [
  { card: 'DOUBLE_POWER', Icon: BoltIcon, effect: 'Entire squad' },
  { card: 'INDIAN_WARRIOR', Icon: ShieldCheckIcon, effect: 'Indian players' },
  { card: 'OVERSEAS_STARS', Icon: GlobeAltIcon, effect: 'Overseas players' },
] as const;

interface Props {
  weeks: Partial<Record<Booster, string>>;
  matches: Partial<Record<Booster, number>>;
  unavailable: string;
  week: string;
  currentWeek: string;
  selected?: Booster;
  onSelect: (card?: Booster) => void;
}

export default function BoosterDeck({ weeks, matches, week, currentWeek, selected, onSelect, unavailable }: Props) {
  const reserved = specials.find(({ card }) => weeks[card] === week)?.card;
  const locked = reserved && matches[reserved] != null;
  const legacy = specials.some(({ card }) => weeks[card] && matches[card] == null);
  return (
    <div className="booster-group">
      <h3>Season boosters <small>Once each per season</small></h3>
      <p>{!locked && unavailable ? unavailable : 'Choose one card and one match. Only that match earns double points. One season booster per week.'}</p>
      {legacy && <p className="booster-warning">Earlier weekly cards need a match. Choose an upcoming fixture to activate each one.</p>}
      <div className="booster-cards">
        {specials.map(({ card, Icon, effect }) => {
          const assigned = matches[card] != null ? weeks[card] : undefined;
          const otherCard = reserved !== undefined && reserved !== card;
          const active = assigned === week || card === selected;
          const status = assigned ? (assigned < currentWeek ? 'Used' : 'Locked') + ' · Match ' + matches[card]
            : active ? 'Selected · Click to undo' : otherCard || unavailable ? 'Available another week'
            : weeks[card] ? 'Choose a match' : 'Available';
          return (
            <button key={card} type="button" className="booster-choice" aria-pressed={active}
              disabled={otherCard || !!assigned || (!!unavailable && !active)} onClick={() => onSelect(active ? undefined : card)}>
              <span className="booster-symbol"><Icon aria-hidden="true" /></span>
              <span className="booster-description">
                <strong>{boosterNames[card]}</strong>
                <span>{effect} · 2×</span>
                <small>{status}</small>
              </span>
              {active && <CheckCircleIcon className="booster-tick" aria-hidden="true" />}
            </button>
          );
        })}
      </div>
    </div>
  );
}
