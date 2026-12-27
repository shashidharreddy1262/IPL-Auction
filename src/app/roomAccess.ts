export type RoomRole = 'AUCTIONEER' | 'PARTICIPANT';

export function roomPath(room: { roomCode: string; status: string }) {
  return (room.status === 'ENDED' ? '/results/' : '/room/') + room.roomCode;
}

// datetime-local values are wall times in India regardless of the browser's zone.
export function indiaDateTime(timestamp: number) {
  return new Date(timestamp + 330 * 60000).toISOString().slice(0, 16);
}

export function tradeDateError(start: string, end: string, secondStart: string, secondEnd: string, now = Date.now()) {
  if (!start || !end || start >= end) return 'The first trade window must close after it opens.';
  if (end <= indiaDateTime(now)) return 'Choose a future closing time for the first trade window.';
  if ((secondStart || secondEnd) && (!secondStart || !secondEnd || secondStart < end || secondStart >= secondEnd)) {
    return 'Choose a second trade window after the first, without overlap.';
  }
  return '';
}
