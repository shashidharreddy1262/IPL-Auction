import { useState } from 'react';
import {
  ArrowPathIcon, ArrowsRightLeftIcon, BoltIcon, CheckIcon, ClockIcon, RectangleStackIcon,
  StarIcon, TrophyIcon, UserGroupIcon, WalletIcon, XMarkIcon,
} from '@heroicons/react/24/outline';
import LeagueRules, { type RuleTopic } from '../components/RulesModal/LeagueRules';
import { leagues, type League } from './leagues';
import { playerOptions, practiceBudget, matchPoints, matchStandings, shots } from './practice';
import BidPreview from './BidPreview';
import './LeagueGuide.css';

type DemoProps = { league: League };

function DemoTitle({ title, reset }: { title: string; reset?: () => void }) {
  return (
    <div className="demo-title">
      <h3><i />{title}</h3>
      {reset && <button type="button" aria-label="Reset example" onClick={reset}><ArrowPathIcon /></button>}
    </div>
  );
}

const roomSteps = [
  ['Choose your league and sign in with Google. As auctioneer, create a room to get an invite ID.', 'Create practice room'],
  ['Share the ID with your friends. Try joining with the ID and a unique team name.', 'Join as Blue Falcons'],
  ['Both teams are ready. As auctioneer, start the auction to lock the list of teams.', 'Start auction'],
  ['Only these teams can return. Use the same Google account to reclaim your seat on another device.', 'Try again'],
];

function RoomDemo({ league }: DemoProps) {
  const [step, setStep] = useState(0);
  const [instructions, action] = roomSteps[step];
  return (
    <>
      <DemoTitle title="Create a room or join friends" />
      <div className="guide-example">
        <div>
          <h4>{['Auctioneer', 'Team owner', 'Auctioneer', 'Auction in progress'][step]}</h4>
          <p>{instructions}</p>
          <button className="guide-action" type="button" onClick={() => setStep((step + 1) % roomSteps.length)}>
            {action}
          </button>
        </div>
        <div className="guide-ticket" aria-live="polite">
          <h4>{league} · Example room ID</h4>
          <strong>{step ? '7FAB20D1' : '––––––––'}</strong>
          <p>{['Waiting for host', 'Open for teams', 'Two teams ready', 'Teams locked'][step]}</p>
          <div>
            <span>{step ? 'City Kings' : 'Open seat'}</span>
            <span>{step > 1 ? 'Blue Falcons' : 'Open seat'}</span>
          </div>
        </div>
      </div>
    </>
  );
}

function BudgetDemo({ league }: DemoProps) {
  const [purse, setPurse] = useState(120);
  const [bought, setBought] = useState<number[]>([]);
  const { minimum, maximum } = leagues[league];
  const { count, remaining, needed, options } = practiceBudget(purse, minimum, bought);
  return (
    <>
      <DemoTitle title="Set your budget and build a squad" reset={() => { setPurse(120); setBought([]); }} />
      <div className="guide-example">
        <div>
          <h4>Purse per team · {league}</h4>
          <div className="guide-options" role="group" aria-label="Practice purse">
            {[80, 100, 120].map(value => (
              <button type="button" key={value} aria-pressed={purse === value}
                onClick={() => { if (value !== purse) { setPurse(value); setBought([]); } }}>
                ₹{value} Cr
              </button>
            ))}
          </div>
          <div className="guide-balance" aria-live="polite">
            <strong>₹{remaining} Cr left</strong><span>{count} / {maximum} players</span>
            <progress max={maximum} value={count} aria-label="Squad size" />
            <p>{needed ? 'Buy ' + needed + ' more to reach the minimum of ' + minimum + '.' : 'Minimum reached. Your squad is ready.'}</p>
          </div>
        </div>
        <div>
          <p>Your first {minimum - 2} players cost ₹70 Cr. Buy two more without running out of money.</p>
          <div className="guide-market">
            {options.map(({ price, status }, index) => (
              <button type="button" key={price} disabled={status !== 'Buy'}
                onClick={() => setBought([...bought, index])}>
                <strong>{playerOptions[league][index]}</strong>
                <span>₹{price} Cr</span><b>{status}</b>
              </button>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}

function BoosterDemo({ league }: DemoProps) {
  const [swapped, setSwapped] = useState(false);
  const [batter, bowler] = playerOptions[league];
  const picks = [
    { name: batter, points: 60, captain: !swapped },
    { name: bowler, points: 90, captain: swapped },
  ];
  const total = picks.reduce((sum, player) => sum + player.points * (player.captain ? 2 : 1.5), 0);
  return (
    <>
      <DemoTitle title="Pick your booster cards" />
      <div className="guide-example">
        <div className="guide-booster">
          <h4><StarIcon /> Captain Duo</h4>
          <p>Try this week’s card. Swap the roles to see which pairing earns more points.</p>
          <div aria-live="polite">
            <strong key={total}>{total} pts</strong>
            <span>150 base + {total - 150} bonus</span>
          </div>
        </div>
        <div>
          <div className="guide-players">
            {picks.map(player => (
              <div key={player.name}>
                <span className={'guide-role' + (player.captain ? ' captain' : '')}
                  aria-label={player.captain ? 'Captain' : 'Vice-captain'}>{player.captain ? 'C' : 'VC'}</span>
                <strong>{player.name}</strong>
                <span>{player.points} × {player.captain ? 2 : 1.5}</span>
                <b>{player.points * (player.captain ? 2 : 1.5)}</b>
              </div>
            ))}
          </div>
          <button className="guide-action" type="button" onClick={() => setSwapped(!swapped)}>
            <ArrowsRightLeftIcon />Swap captain roles
          </button>
        </div>
      </div>
    </>
  );
}

function VoteDemo() {
  const [vote, setVote] = useState<'approve' | 'reject' | 'timeout' | null>(null);
  const yes = vote === 'approve' || vote === 'timeout' ? 5 : 4;
  const no = vote === 'reject' ? 4 : 3;
  return (
    <>
      <DemoTitle title="Take part in the trading window" />
      <div className="guide-example">
        <div>
          <h4>Two teams agree to a swap</h4>
          <div className="guide-swap">
            <strong>Blue Falcons<small>Give a batter</small></strong>
            <ArrowsRightLeftIcon aria-hidden="true" />
            <strong>City Kings<small>Give a bowler</small></strong>
          </div>
          <p>Five of the other eight teams must approve. You have the last vote.</p>
        </div>
        <div>
          <div className="guide-votes" aria-live="polite" aria-atomic="true">
            <strong>{yes} approve · {no} reject</strong>
            <div className="vote-meter" aria-hidden="true">
              {Array.from({ length: 8 }, (_, i) => (
                <i key={i} className={i < yes ? 'yes' : i < yes + no ? 'no' : ''} />
              ))}
            </div>
            {vote === 'reject' && <p><b>Trade blocked.</b> The vote tied 4–4. Both teams keep their players.</p>}
            {vote === 'approve' && <p><b>Trade approved.</b> Your fifth approval completes the swap. Purses stay the same.</p>}
            {vote === 'timeout' && <p><b>Trade approved.</b> After six hours your missing vote counts as approval, making it 5–3.</p>}
          </div>
          {vote ? <button className="guide-action" type="button" onClick={() => setVote(null)}><ArrowPathIcon />Try another vote</button>
            : <div className="guide-options">
              <button className="guide-action" type="button" onClick={() => setVote('approve')}><CheckIcon />Approve</button>
              <button type="button" onClick={() => setVote('reject')}><XMarkIcon />Reject</button>
              <button className="guide-timeout" type="button" onClick={() => setVote('timeout')}><ClockIcon />Skip ahead six hours without voting</button>
            </div>}
        </div>
      </div>
    </>
  );
}

const emptyStats = { runs: 0, boundaries: 0, wickets: 0 };

function PointsDemo() {
  const [stats, setStats] = useState(emptyStats);
  const standings = matchStandings(matchPoints(stats));
  return (
    <>
      <DemoTitle title="Score points and follow the leaderboard" reset={() => setStats(emptyStats)} />
      <div className="guide-example">
        <div>
          <p>Add a play for your squad. Each four or six earns two extra points on top of the runs.</p>
          <div className="guide-options guide-shots" role="group" aria-label="Add a play">
            {shots.map(play => (
              <button type="button" key={play.label} onClick={() => setStats({
                runs: stats.runs + play.runs,
                boundaries: stats.boundaries + play.boundaries,
                wickets: stats.wickets + play.wickets,
              })}>
                {play.label}<b>+{matchPoints(play)}</b>
              </button>
            ))}
          </div>
          <p>
            {stats.runs} {stats.runs === 1 ? 'run' : 'runs'} · {stats.boundaries} {stats.boundaries === 1 ? 'boundary' : 'boundaries'} · {stats.wickets} {stats.wickets === 1 ? 'wicket' : 'wickets'}
          </p>
        </div>
        <div className="guide-rank" aria-live="polite" aria-atomic="true">
          <h4>Match leaderboard</h4>
          {standings.map(({ team, score, rank }) => (
            <div key={team} className={team === 'You' ? 'guide-you' : ''}>
              <span>#{rank}</span><strong>{team}</strong><b key={score}>{score} pts</b>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

const topics = [
  { id: 'room', label: 'Room setup', Icon: UserGroupIcon, Demo: RoomDemo },
  { id: 'budget', label: 'Squad budget', Icon: WalletIcon, Demo: BudgetDemo },
  { id: 'bids', label: 'Live bidding', Icon: BoltIcon, Demo: BidPreview },
  { id: 'boosters', label: 'Booster cards', Icon: RectangleStackIcon, Demo: BoosterDemo },
  { id: 'trade', label: 'Trading window', Icon: ArrowsRightLeftIcon, Demo: VoteDemo },
  { id: 'points', label: 'Leaderboard', Icon: TrophyIcon, Demo: PointsDemo },
] as const;

export default function LeagueGuide({ league }: DemoProps) {
  const [topic, setTopic] = useState<RuleTopic>('bids');
  const { Demo } = topics.find(item => item.id === topic)!;

  return (
    <section className="league-guide" aria-label="Auction practice demos">
      <div className="guide-panel">
        <div className="guide-topics" role="group" aria-label="Choose a practice demo">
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
