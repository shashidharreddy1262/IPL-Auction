// Map team shortName (lowercase) to logo URL for use in TeamCard etc.
import type { League } from '../app/leagues';
import wplDc from '../wpl logos/image.png';
import wplGg from '../wpl logos/image copy.png';
import wplMi from '../wpl logos/image copy 2.png';
import wplRcb from '../wpl logos/image copy 3.png';
import wplUpw from '../wpl logos/image copy 4.png';
import mi from '../ipl logos/mi.avif';
import csk from '../ipl logos/csk.avif';
import rcb from '../ipl logos/rcb.avif';
import kkr from '../ipl logos/kkr.avif';
import rr from '../ipl logos/rr.avif';
import srh from '../ipl logos/srh.avif';
import dc from '../ipl logos/dc.avif';
import pbks from '../ipl logos/pbks.avif';
import gt from '../ipl logos/gt.avif';
import lsg from '../ipl logos/lsg.avif';

export const teamLogoMap: Record<string, string> = {
  mi,
  csk,
  rcb,
  kkr,
  rr,
  srh,
  dc,
  pbks,
  gt,
  lsg,
};

export const wplTeamLogos: Record<string, string> = {
  DC: wplDc, GG: wplGg, MI: wplMi, RCB: wplRcb, UPW: wplUpw,
};

export function getTeamLogoUrl(shortName?: string | null, league: League = 'IPL'): string | undefined {
  if (!shortName) return undefined;
  const key = shortName.trim();
  return league === 'WPL' ? wplTeamLogos[key.toUpperCase()] : teamLogoMap[key.toLowerCase()];
}
