import {
  ArrowsRightLeftIcon, ArrowTrendingUpIcon, BookOpenIcon, CalendarDaysIcon, ChevronDownIcon, HomeModernIcon,
  ChartBarIcon, ClipboardDocumentCheckIcon, BoltIcon, PlayIcon, SparklesIcon, StarIcon, TagIcon, TrophyIcon, UserGroupIcon, UsersIcon,
} from '@heroicons/react/24/outline';
import { roomSetupSteps } from '../../app/practice';
import './LeagueRules.css';

const steps = [
  {
    id: 'room',
    title: 'Room setup',
    rules: roomSetupSteps,
  },
  {
    id: 'bids',
    title: 'Live bidding',
    rules: [
      ['Introduce the player', [
        'The auctioneer puts up one player',
        'at a time. Bidding for each player',
        'starts at their base price.',
      ]],
      ['Place your bid', [
        'Click Bid to increase your offer.',
        'Each bid adds ₹5 lakh to ₹25 lakh,',
        'depending on the current price.',
      ]],
      ['Secure your player', [
        'The highest bidder wins the player',
        'when the auctioneer calls “Sold!”',
        'Unsold players can return later.',
      ]],
    ],
  },
  {
    id: 'trade',
    title: 'Trading window',
    rules: [
      ['Check the dates', [
        'After the auction, the auctioneer',
        'decides when and how often to open',
        'trading. Check Team Management.',
      ]],
      ['Make an offer', [
        'Choose a team and the players you',
        'want to trade. Both owners must',
        'agree before the window closes.',
      ]],
      ['Let the room vote', [
        'Over 50% of the other teams must',
        'approve. Ties fail. Missing votes',
        'count as yes at the deadline.',
      ]],
    ],
  },
  {
    id: 'boosters',
    title: 'Weekly picks',
    rules: [
      ['Pick two players', [
        'Choose two players each week.',
        'Your captain earns 2× points and',
        'your vice-captain earns 1.5×.',
      ]],
      ['Choose one match', [
        'Play a special card for one match.',
        'Use each card once per season,',
        'with at most one card per week.',
      ]],
      ['See how points multiply', [
        'A card doubles points for the players',
        'it covers. That’s 4× for your captain',
        'and 3× for your vice-captain.',
      ]],
    ],
  },
  {
    id: 'points',
    title: 'Leaderboard',
    rules: [
      ['Earn fantasy points', [
        'Your team earns points when',
        'your players score runs,',
        'take wickets or take catches.',
      ]],
      ['Check your rank', [
        'The leaderboard updates after',
        'every match. Compare your score',
        'and rank with your friends.',
      ]],
      ['Win your league', [
        'The highest season total wins.',
        'Final standings will be available',
        'after the IPL 2027 final.',
      ]],
    ],
  },
] as const;

const raises = [
  ['Below ₹1 crore', '+₹5 lakh'],
  ['₹1 crore to under ₹5 crore', '+₹10 lakh'],
  ['₹5 crore to under ₹10 crore', '+₹20 lakh'],
  ['₹10 crore and above', '+₹25 lakh'],
];

export type RuleTopic = typeof steps[number]['id'];

const ruleIcons: Partial<Record<RuleTopic, (typeof TagIcon)[]>> = {
  room: [HomeModernIcon, UserGroupIcon, PlayIcon],
  bids: [TagIcon, ArrowTrendingUpIcon, TrophyIcon],
  trade: [CalendarDaysIcon, ArrowsRightLeftIcon, ClipboardDocumentCheckIcon],
  boosters: [UsersIcon, SparklesIcon, BoltIcon],
  points: [StarIcon, ChartBarIcon, TrophyIcon],
};

export default function LeagueRules({ topic }: { topic?: RuleTopic }) {
  const visible = topic ? steps.filter(step => step.id === topic) : steps;
  return (
    <div className="league-rules">
      {visible.map(({ id, title, rules }, index) => (
        <details key={id} open={!topic && index === 0}>
          <summary>
            <BookOpenIcon aria-hidden="true" />
            {title}
            {topic && <span className="rules-prompt"><b>How it works</b><b>Hide details</b></span>}
            <ChevronDownIcon className="rules-chevron" aria-hidden="true" />
          </summary>
          <div>
            <ol data-topic={id}>
              {rules.map(([label, text], n) => {
                const Icon = ruleIcons[id]?.[n];
                return (
                  <li key={label}>
                    {Icon ? <span className="rule-icon"><Icon aria-hidden="true" /></span>
                      : <span aria-hidden="true">0{n + 1}</span>}
                    <h4>{label}</h4>
                    <p>{typeof text === 'string' ? text : text.map(line => <span key={line}>{line} </span>)}</p>
                  </li>
                );
              })}
            </ol>
            {id === 'bids' && (
              <dl aria-label="Bid increments">
                {raises.map(([band, raise]) => <div key={band}><dt>{band}</dt><dd>{raise}</dd></div>)}
              </dl>
            )}
          </div>
        </details>
      ))}
    </div>
  );
}
