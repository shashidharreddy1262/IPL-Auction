export type RoomRole = 'AUCTIONEER' | 'PARTICIPANT';

export function roomPath(room: { roomCode: string; status: string }) {
  return (room.status === 'ENDED' ? '/leaderboard/' : '/room/') + room.roomCode;
}

// datetime-local values are wall times in India regardless of the browser's zone.
export function indiaDateTime(timestamp: number) {
  return new Date(timestamp + 330 * 60000).toISOString().slice(0, 16);
}

export type TradingDates = { opensAt: string; closesAt: string };

// Published dates are instants. The calendar edits local IST times to the minute.
export function nextTradeOpening(closesAt?: string) {
  return closesAt ? indiaDateTime(Math.ceil(Date.parse(closesAt) / 60000) * 60000) : '';
}

export function tradeScheduleError(windows: TradingDates[], published: TradingDates[] = [], now = Date.now()) {
  if (!windows.length) return 'Add a trading window.';
  const current = indiaDateTime(now);
  let previousEnd = nextTradeOpening(published.at(-1)?.closesAt);
  for (const [index, { opensAt, closesAt }] of windows.entries()) {
    const label = 'Window ' + (published.length + index + 1);
    if (!opensAt || !closesAt) return label + ' needs both an opening and a closing time.';
    if (opensAt >= closesAt) return label + ' must close after it opens.';
    if (closesAt <= current) return label + ' must close in the future.';
    if (opensAt < previousEnd) return label + ' overlaps the previous window. Choose a later opening time.';
    previousEnd = closesAt;
  }
  return '';
}

export type ResultsPage = 'leaderboard' | 'team-management';
export type ResultsView = 'rules' | 'squad' | 'picks' | 'trades' | 'leaderboard' | 'schedule' | null;

export function legacyResultsPage(view: string | null): ResultsPage {
  return view === 'management' || view === 'picks' || view === 'trades' || view === 'schedule'
    ? 'team-management' : 'leaderboard';
}

export function resultsView(page: ResultsPage, view: string | null, ended: boolean, hasFixtures: boolean): ResultsView {
  if (page === 'leaderboard' && view === 'rules') return 'rules';
  if (page === 'leaderboard') return view === 'squad' || !ended ? 'squad' : 'leaderboard';
  if (view === 'schedule' && hasFixtures) return 'schedule';
  if (!ended) return null;
  if (!view || view === 'management' || view === 'picks') return 'picks';
  return view === 'trades' ? 'trades' : null;
}
