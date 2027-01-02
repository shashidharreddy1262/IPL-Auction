import {
  ArrowsRightLeftIcon, BoltIcon, StarIcon, TrophyIcon, UserGroupIcon, UsersIcon,
} from '@heroicons/react/24/outline';

export const auctionContactEmail = 'xyz@iplfantasyauction.com';

type FaqTopic = {
  title: string;
  Icon: typeof UsersIcon;
  questions: readonly [question: string, answer: string, email?: string][];
};

export const faqTopics: readonly FaqTopic[] = [
  {
    title: 'Auctioneer & Participants',
    Icon: UserGroupIcon,
    questions: [
      ['If all ten of us want to play, who runs the auction?', 'One of you can do both. On one laptop, create the room as auctioneer. Set the participant count to ten because only teams count. On a second laptop, sign in with a different Google account and join as one of the ten team owners.'],
      ['Can you host a live auction for our group?', 'Email us with your preferred date and the number of teams in your group.', auctionContactEmail],
      ['What can only the auctioneer do?', 'Only the auctioneer can start, pause, resume or end the auction and mark players sold or unsold. After the auction, they can set match weeks, edit fixtures, open trading windows, replace squad players and change the scoring rules.'],
      ['What can I do as a participant?', 'You manage one team. You can bid for players, make weekly picks, propose trades and vote on trades between other teams.'],
    ],
  },
  {
    title: 'Joining & bidding',
    Icon: BoltIcon,
    questions: [
      ['Can I join after the auction starts?', 'New teams can only join before the auction starts. If you already have a team, you can rejoin an ongoing auction with the same Google account, even on another device.'],
      ['Can we bid on an unsold player again?', 'Yes. The auctioneer can bring an unsold player back for another round of bidding.'],
    ],
  },
  {
    title: 'My squad',
    Icon: UsersIcon,
    questions: [
      ['Can I compare my squad with a friend’s?', 'Yes. Open My squad in Leaderboard and switch between teams. Use the role filter to compare how many batters, bowlers, all-rounders or keepers each team has.'],
      ['What does the (T) beside a player mean?', 'The team acquired that player through a trade. If the player returns to the team that originally bought them, the marker disappears.'],
      ['What does “Missed by one bid” mean?', 'You placed the bid immediately before the winning one. Under Auction bids, you can compare your highest offer with the price the player sold for.'],
      ['What if a player I bought gets injured?', 'If the player’s franchise announces a replacement, ask your auctioneer to update your squad. Only the auctioneer can do this after the auction, under Team Management → Manage Players. They can add the replacement even if the player wasn’t in the auction pool. Your original winning bid stays the same.'],
    ],
  },
  {
    title: 'Weekly picks',
    Icon: StarIcon,
    questions: [
      ['Can I make my picks in advance?', 'Yes. After the auction, you can save picks for any scheduled week, even before the season starts. Captain and vice-captain picks close one hour before the first match of the week by default. Each special card has its own deadline, normally one hour before your chosen match. The auctioneer can adjust both deadlines. Check Weekly picks for the exact times in IST.'],
      ['Which players does each special card cover?', 'Double Power covers everyone in your squad playing in the selected match. Indian Stars covers your Indian players and Overseas Stars covers your overseas players.'],
      ['Can I move a special card to another match?', 'No. Once saved, the card stays with that match. You can save it separately from your captain and vice-captain, even after their deadline, as long as the match is still open for cards.'],
    ],
  },
  {
    title: 'Trading window',
    Icon: ArrowsRightLeftIcon,
    questions: [
      ['Can I trade one player for two?', 'Yes, as long as both teams stay within the room’s minimum and maximum squad sizes after the trade.'],
      ['How many votes does a trade need in a ten-team room?', 'The two owners agree first. At least five of the other eight teams must approve. In a two-team room, the owners’ agreement is enough.'],
    ],
  },
  {
    title: 'Leaderboard',
    Icon: TrophyIcon,
    questions: [
      ['How can I check a player’s points?', 'Select a team, then a week and a match. Open a player’s base points to see the scoring breakdown. Captain, vice-captain and special card bonuses are shown separately.'],
      ['Where can I see our room’s scoring rules?', 'Open Fantasy rules in Leaderboard to see the points for each action, including any changes your auctioneer has made.'],
    ],
  },
];
