export const roomSetupSteps = [
  ['Create your room', [
    'Sign in with Google. Enter your name.',
    'Set team count, squad limits and purse.',
    'Click Create Room for a unique code.',
  ]],
  ['Invite your friends', [
    'Share your room link or code.',
    'Friends sign in and enter the code.',
    'Each picks a unique team name.',
  ]],
  ['Start together', [
    'Once everyone joins, the auctioneer',
    'starts the auction. Place your bids',
    'as players come up one at a time.',
  ]],
] as const;

export const playerOptions = {
  IPL: ['Virat Kohli', 'Jasprit Bumrah', 'Vaibhav Suryavanshi'],
  WPL: ['Smriti Mandhana', 'Deepti Sharma', 'Shafali Verma'],
};

const prices = [10, 6, 2];

export function practiceBudget(purse: number, minimum: number, bought: number[]) {
  const remaining = purse - 70 - bought.reduce((spent, index) => spent + prices[index], 0);
  const count = minimum - 2 + bought.length;
  const needed = Math.max(0, minimum - count);
  const options = prices.map((price, index) => {
    if (bought.includes(index)) return { price, status: 'Bought' };
    if (price > remaining) return { price, status: 'Over budget' };
    // The practice squad starts two players short. Reserve the cheapest other
    // player when making the first purchase, just like the room's minimum check.
    const reserve = needed === 2 ? Math.min(...prices.filter((_, i) => i !== index)) : 0;
    return { price, status: remaining - price < reserve ? 'Keep ₹' + reserve + ' Cr' : 'Buy' };
  });
  return { count, remaining, needed, options };
}

export const shots = [
  { label: 'Single', runs: 1, boundaries: 0, wickets: 0 },
  { label: 'Four', runs: 4, boundaries: 1, wickets: 0 },
  { label: 'Six', runs: 6, boundaries: 1, wickets: 0 },
  { label: 'Wicket', runs: 0, boundaries: 0, wickets: 1 },
];

export function matchPoints(stats: { runs: number; boundaries: number; wickets: number }) {
  return stats.runs + stats.boundaries * 2 + stats.wickets * 25;
}

export function matchStandings(points: number) {
  const teams = [
    { team: 'Blue Falcons', score: 32 },
    { team: 'City Kings', score: 12 },
    { team: 'You', score: points },
  ].sort((a, b) => b.score - a.score);
  return teams.map(row => ({ ...row, rank: teams.findIndex(other => other.score === row.score) + 1 }));
}
