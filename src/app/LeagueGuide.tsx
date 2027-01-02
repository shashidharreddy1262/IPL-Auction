import { useState } from 'react';
import {
  ArrowsRightLeftIcon, BoltIcon, GlobeAltIcon, ShieldCheckIcon,
  StarIcon, TrophyIcon, UserGroupIcon, UserIcon,
} from '@heroicons/react/24/outline';
import LeagueRules, { type RuleTopic } from '../components/RulesModal/LeagueRules';
import type { League } from './leagues';
import { playerOptions } from './practice';
import { IPL_SEASON } from './useFixtures';
import DemoSequence from './DemoSequence';
import Jersey from './Jersey';
import RoomPreview from './RoomPreview';
import BidPreview from './BidPreview';
import TradePreview from './TradePreview';
import './LeagueGuide.css';

type DemoProps = { league: League };

const weeklyActions = ['Next pick', 'Next pick', 'Next pick'];

function WeeklyDemo({ league }: DemoProps) {
  const [captain, vice] = playerOptions[league];
  const picks = [
    { title: 'Captain', Icon: StarIcon, player: captain, base: 60, factor: 2,
      shirt: league === 'IPL' ? 'KOHLI' : 'MANDHANA', mark: league === 'IPL' ? '18' : 'C', color: '#2464d1' },
    { title: 'Vice-captain', Icon: UserIcon, player: vice, base: 90, factor: 1.5,
      shirt: league === 'IPL' ? 'BUMRAH' : 'SHARMA', mark: league === 'IPL' ? '93' : 'VC', color: '#2876ae' },
    { title: 'Indian Stars', Icon: ShieldCheckIcon, player: 'Indian players', base: 85, factor: 2,
      shirt: 'INDIAN', mark: '2×', color: '#197778' },
    { title: 'Overseas Stars', Icon: GlobeAltIcon, player: 'Overseas players', base: 55, factor: 2,
      shirt: 'OVERSEAS', mark: '2×', color: '#7844b9' },
  ];
  return (
    <DemoSequence className="weekly-demo" title="Weekly picks demo" completeLabel="Complete" actions={weeklyActions}>
      {({ step, selectStep, button }) => {
        const pick = picks[step];
        const total = pick.base * pick.factor;
        return (
          <>
            <div className="demo-player">
              <Jersey label={pick.shirt} mark={pick.mark} color={pick.color} />
              <div>
                <strong>{pick.player}</strong>
                <p>{pick.title}</p>
                <small>{step < 2 ? 'Every match this week' : 'One match per season'}</small>
              </div>
            </div>
            <div className="demo-price">
              <div aria-live="polite" aria-atomic="true">
                <span>{pick.title} · {pick.factor}×</span>
                <strong key={pick.title}>{total} pts</strong>
                <p>{pick.base} base + {total - pick.base} bonus</p>
              </div>
              {button}
            </div>
            <div className="weekly-demo-options" role="group" aria-label="Explore weekly picks">
              {picks.map(({ title, Icon, factor }, index) => (
                <button key={title} type="button" aria-pressed={step === index} onClick={() => selectStep(index)}>
                  <Icon aria-hidden="true" />{title}<b>{factor}×</b>
                </button>
              ))}
            </div>
          </>
        );
      }}
    </DemoSequence>
  );
}

const seasonStandings = [
  { team: 'You', score: 5000 },
  { team: 'Blue Falcons', score: 4800 },
  { team: 'City Kings', score: 4700 },
];
const playerHighlights = {
  IPL: [
    { shirt: 'KOHLI', mark: '18', stat: '973 runs', points: 1800 },
    { shirt: 'BUMRAH', mark: '93', stat: '26 wickets', points: 950 },
    { shirt: 'SURYAVANSHI', mark: '03', stat: '508 runs', points: 810 },
  ],
  WPL: [
    { shirt: 'MANDHANA', mark: '18', stat: '510 runs', points: 940 },
    { shirt: 'SHARMA', mark: 'DS', stat: '17 wickets', points: 780 },
    { shirt: 'VERMA', mark: 'SV', stat: '405 runs', points: 725 },
  ],
};
const formatScore = (points: number) => points.toLocaleString('en-IN');

function PointsDemo({ league }: DemoProps) {
  const total = seasonStandings[0].score;
  return (
    <DemoSequence className="points-demo" title="Leaderboard demo" completeLabel="Top scorer"
      actions={['Next player', 'Next player', 'Top scorer']}>
      {({ step, finished, button }) => {
        const index = finished ? 0 : step;
        const player = playerHighlights[league][index];
        return (
          <>
            <div className="demo-player" aria-live="polite" aria-atomic="true">
              <Jersey label={player.shirt} mark={player.mark} />
              <div>
                <strong>{playerOptions[league][index]}</strong>
                <p>{player.stat} · {formatScore(player.points)} points</p>
                <small>{league} {IPL_SEASON} · {index === 0 ? 'My team’s top performer' : 'My squad'}</small>
              </div>
            </div>
            <div className="demo-price">
              <div>
                <span>Season rank · #1</span>
                <strong>{formatScore(total)} <small>points</small></strong>
                <p>Rest of squad · {formatScore(total - player.points)} points</p>
              </div>
              {button}
            </div>
            <div className="guide-rank">
              <h4>Season leaderboard</h4>
              {seasonStandings.map(({ team, score }, position) => (
                <div key={team} className={team === 'You' ? 'guide-you' : ''}>
                  <span>#{position + 1}</span><strong>{team}</strong><b>{formatScore(score)} <small>points</small></b>
                </div>
              ))}
            </div>
          </>
        );
      }}
    </DemoSequence>
  );
}

const topics = [
  { id: 'room', label: 'Room setup', Icon: UserGroupIcon, Demo: RoomPreview },
  { id: 'bids', label: 'Live bidding', Icon: BoltIcon, Demo: BidPreview },
  { id: 'trade', label: 'Trading window', Icon: ArrowsRightLeftIcon, Demo: TradePreview },
  { id: 'boosters', label: 'Weekly picks', Icon: StarIcon, Demo: WeeklyDemo },
  { id: 'points', label: 'Leaderboard', Icon: TrophyIcon, Demo: PointsDemo },
] as const;

export default function LeagueGuide({ league }: DemoProps) {
  const [topic, setTopic] = useState<RuleTopic>('room');
  const { Demo } = topics.find(item => item.id === topic)!;

  return (
    <section id="how-to-play" className="league-guide" aria-label="Auction guide">
      <div className="guide-panel">
        <div className="guide-topics" role="group" aria-label="Choose a topic">
          {topics.map(({ id, label, Icon }) => (
            <button key={id} type="button" aria-pressed={id === topic} aria-controls="guide-stage" onClick={() => setTopic(id)}>
              <Icon aria-hidden="true" />{label}
            </button>
          ))}
        </div>
        <div className="guide-stage" id="guide-stage" key={league + topic}>
          <Demo league={league} />
          <LeagueRules topic={topic} />
        </div>
      </div>
    </section>
  );
}
