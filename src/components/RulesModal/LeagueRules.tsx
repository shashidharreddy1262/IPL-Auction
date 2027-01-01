import { ChevronDownIcon } from '@heroicons/react/24/outline';
import { leagues } from '../../app/leagues';
import './LeagueRules.css';

const steps = [
  {
    id: 'room',
    title: 'Create a room or join friends',
    body: <>
      <p>Pick IPL or WPL, enter the auction room and sign in with Google. The auctioneer creates a room and shares its ID. Each participant joins with that ID and a unique team name.</p>
      <p>Get everyone in before the first bid. Starting the auction locks the teams. Use the same Google account to come back on any device. Only the auctioneer can pause and resume.</p>
    </>,
  },
  {
    id: 'budget',
    title: 'Set your budget and build a squad',
    body: <>
      <p>The auctioneer sets a purse and squad limits for every team. The default purse is ₹120 Cr. IPL defaults to {leagues.IPL.minimum}–{leagues.IPL.maximum} players and WPL to {leagues.WPL.minimum}–{leagues.WPL.maximum}.</p>
      <p>There’s no franchise or overseas cap. Keep enough money to reach your minimum. Every team must meet its limits before the auction ends. The auctioneer can replace a withdrawn player.</p>
    </>,
  },
  {
    id: 'bids',
    title: 'Place a live bid',
    body: <>
      <p>The auctioneer nominates one player at a time. The first bid is the base price. The bid button shows the next amount.</p>
      <table aria-label="Bid increments">
        <thead><tr><th>Current bid</th><th>Increase</th></tr></thead>
        <tbody>
          <tr><td>Below ₹1 Cr</td><td>₹5 lakh</td></tr>
          <tr><td>₹1 to under ₹5 Cr</td><td>₹10 lakh</td></tr>
          <tr><td>₹5 to under ₹10 Cr</td><td>₹20 lakh</td></tr>
          <tr><td>₹10 Cr and above</td><td>₹25 lakh</td></tr>
        </tbody>
      </table>
      <p>When the auctioneer sells, the winning team pays the final bid. Purchases are final. Unsold players can return for another round.</p>
    </>,
  },
  {
    id: 'boosters',
    title: 'Pick your booster cards',
    body: <>
      <p>In Team management → Booster cards, choose two different players each week. Captain Duo gives your captain 2× points and your vice-captain 1.5×.</p>
      <p>Choose one upcoming match for each special card. Each card can be played once per season, with at most one per week. Double Power doubles your whole squad, Indian Warrior doubles Indian players and Overseas Stars doubles overseas players. Both bonuses apply, so eligible captains earn 4× and vice-captains earn 3×. Only the selected match gets the special bonus. Saving locks the card to that match.</p>
      <p>Weeks run Monday through Sunday in India. Save before the match starts. Changes apply to upcoming matches. Check your picks again after a trade or replacement.</p>
    </>,
  },
  {
    id: 'trade',
    title: 'Propose a trade and vote',
    body: <>
      <p>After the auction, the auctioneer can publish both windows together or add the second later. Published dates are final. Both owners must agree before closing. Swap one or more players on each side as often as you like. Each squad must stay within its limits. Purses and original prices stay unchanged.</p>
      <p>Only the other teams vote. A strict majority must approve. A tie blocks the swap. Missing votes count as approvals after six hours, even if the window has closed. With two teams, agreement completes the trade immediately.</p>
    </>,
  },
  {
    id: 'points',
    title: 'Score points and follow the leaderboard',
    body: <>
      <p>Default scoring gives 1 point per run, 2 extra per four or six and 25 per wicket. A batter scoring 50 runs with five boundaries earns 60 points before captain bonuses.</p>
      <p>Open Leaderboard with your room ID for match rankings. In My squad, review your winning bids, remaining purse and players you missed by one bid. Opt into email when creating or joining a room to receive match updates.</p>
    </>,
  },
] as const;

export type RuleTopic = typeof steps[number]['id'];

export default function LeagueRules({ topic }: { topic?: RuleTopic }) {
  const visible = topic ? steps.filter(step => step.id === topic) : steps;
  return (
    <div className="league-rules">
      {visible.map(({ id, title, body }, index) => (
        <details key={id} open={!topic && index === 0}>
          <summary>
            {topic ? 'View rules' : <><span>0{index + 1}</span>{title}</>}
            <ChevronDownIcon aria-hidden="true" />
          </summary>
          <div>{body}</div>
        </details>
      ))}
    </div>
  );
}
