import { useEffect, useState } from 'react';
import { CheckIcon, PauseIcon, PlayIcon } from '@heroicons/react/24/solid';
import { leagueIds, leagues, type League } from './leagues';
import Jersey from './Jersey';
import './LeagueShowcase.css';

const featuredPlayers = {
  IPL: ['Virat Kohli', 'Vaibhav Suryavanshi'],
  WPL: ['Smriti Mandhana', 'Ellyse Perry'],
} as const;

interface Props {
  league: League;
  onChange: (league: League) => void;
}

export default function LeagueShowcase({ league, onChange }: Props) {
  const [paused, setPaused] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  const [highlight, setHighlight] = useState(0);

  useEffect(() => {
    if (paused) return;
    const timer = window.setInterval(() => setHighlight(current => 1 - current), 4000);
    return () => window.clearInterval(timer);
  }, [paused]);

  return (
    <section className="league-showcase" aria-labelledby="league-title">
      <div className="demo-title">
        <h3 id="league-title"><i />Available leagues</h3>
        <span>Pick a league for your auction</span>
        <button type="button" aria-label={paused ? 'Play player highlights' : 'Pause player highlights'}
          onClick={() => setPaused(!paused)}>
          {paused ? <PlayIcon /> : <PauseIcon />}
        </button>
      </div>
      <div className="league-options">
        {leagueIds.map(id => {
          const players = featuredPlayers[id];
          const initials = players[highlight].split(' ').map(part => part[0]).join('');
          return (
            <button key={id} type="button" className={'league-option league-' + id}
              aria-pressed={league === id} onClick={() => onChange(id)}>
              <span className="league-shirts">
                <Jersey key={initials} label={id} mark={initials} color={id === 'WPL' ? '#7944cd' : '#2668cb'} />
              </span>
              <span className="league-lineup">
                <strong>{leagues[id].label}</strong>
                {players.map((name, index) => (
                  <span key={name} className={index === highlight ? 'highlighted' : ''}>{name}</span>
                ))}
              </span>
              <span className="league-check" aria-hidden="true">{league === id && <CheckIcon />}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
