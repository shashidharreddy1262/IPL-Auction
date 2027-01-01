export type RoomRole = 'AUCTIONEER' | 'PARTICIPANT';

export function roomPath(room: { roomCode: string; status: string }) {
  return (room.status === 'ENDED' ? '/leaderboard/' : '/room/') + room.roomCode;
}

// datetime-local values are wall times in India regardless of the browser's zone.
export function indiaDateTime(timestamp: number) {
  return new Date(timestamp + 330 * 60000).toISOString().slice(0, 16);
}

export function tradeDateError(start: string, end: string, secondStart: string, secondEnd: string, now = Date.now()) {
  if (!start || !end || start >= end) return 'The first trade window must close after it opens.';
  if (end <= indiaDateTime(now)) return 'Choose a future closing time for the first trade window.';
  return secondStart || secondEnd ? secondTradeDateError(end, secondStart, secondEnd, now) : '';
}

export function secondTradeDateError(firstEnd: string, start: string, end: string, now = Date.now()) {
  if (!start || !end || start < firstEnd || start >= end) {
    return 'Choose a second trade window after the first, without overlap.';
  }
  return end <= indiaDateTime(now) ? 'Choose a future closing time for the second trade window.' : '';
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
