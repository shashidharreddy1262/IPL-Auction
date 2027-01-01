import { useEffect, useState } from 'react';
import { buildApiUrl } from '../config/api';

export const leagues = {
  IPL: { name: 'Indian Premier League', label: 'Men’s IPL', minimum: 20, maximum: 25 },
  WPL: { name: 'Women’s Premier League', label: 'Women’s WPL', minimum: 8, maximum: 18 },
} as const;
export type League = keyof typeof leagues;
export const leagueIds = Object.keys(leagues) as League[];

export interface Availability {
  league: League;
  season: number | null;
  playerCount: number;
}

export function useLeagues() {
  const [catalogs, setCatalogs] = useState<Availability[]>([]);
  useEffect(() => {
    const controller = new AbortController();
    fetch(buildApiUrl('/api/players/leagues'), { signal: controller.signal })
      .then(response => response.ok ? response.json() : [])
      .then(data => { if (!controller.signal.aborted && Array.isArray(data)) setCatalogs(data); })
      .catch(() => { /* Room creation checks the catalog again if counts could not load. */ });
    return () => controller.abort();
  }, []);
  return catalogs;
}
