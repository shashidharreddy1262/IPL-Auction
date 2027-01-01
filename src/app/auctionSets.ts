import type { PlayerFromApi } from '../types';

// Older catalog rows may have a set ID but no numeric order.
export function setNumberOf(p: PlayerFromApi) {
  const number = p.set_number ?? p.setNumber;
  if (number != null && Number.isFinite(number)) return number;
  if (p.setId === 'batsmen') return 2;
  return Number(p.setId?.match(/^set_?(\d+)$/)?.[1] ?? 1);
}

export interface AuctionSet {
  number: number;
  title: string;
  players: PlayerFromApi[];
}

export function auctionSetsFor(players: PlayerFromApi[]): AuctionSet[] {
  const groups = new Map<number, PlayerFromApi[]>();
  for (const player of players) {
    if (!player.name?.trim() || player.setId === 'reauction') continue;
    const number = setNumberOf(player);
    const members = groups.get(number) ?? [];
    members.push(player);
    groups.set(number, members);
  }

  return [...groups.entries()].sort(([a], [b]) => a - b).map(([number, members]) => {
    // A reassigned player may still carry the old set label. Use the group's most common label.
    const labels = new Map<string, number>();
    for (const player of members) {
      const label = (player.setContains ?? player.set_contains)?.trim();
      if (label) labels.set(label, (labels.get(label) ?? 0) + 1);
    }
    const title = [...labels].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'Players';
    return { number, title, players: members };
  });
}
