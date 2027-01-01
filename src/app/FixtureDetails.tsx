import { ClockIcon, MapPinIcon } from '@heroicons/react/24/outline';
import { getTeamLogoUrl } from '../data/teamLogos';
import type { League } from './leagues';
import { fixtureTeamLabel, type Fixture } from './useFixtures';
import './FixturePanel.css';

const day = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', weekday: 'short' });
const time = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit', hour12: true });

function Franchise({ team, league }: { team: string; league: League }) {
  const logo = getTeamLogoUrl(team, league);
  return (
    <strong className="fixture-team">
      {logo && <img src={logo} alt="" width="40" height="40" loading="lazy" />}
      {fixtureTeamLabel(team)}
    </strong>
  );
}

export function FixtureTeams({ teamOne, teamTwo, league }: { teamOne: string; teamTwo: string; league: League }) {
  return (
    <span className="fixture-teams">
      <Franchise league={league} team={teamOne} />
      <em>vs</em>
      <Franchise league={league} team={teamTwo} />
    </span>
  );
}

export default function FixtureDetails({ match, league }: { match: Fixture; league: League }) {
  const start = new Date(match.startsAt);
  return (
    <>
      <time dateTime={match.startsAt}>
        {day.format(start)}
        <span><ClockIcon aria-hidden="true" />{time.format(start)} IST</span>
      </time>
      <FixtureTeams league={league} teamOne={match.teamOne} teamTwo={match.teamTwo} />
      <span className="fixture-venue">
        <strong>{match.stage === 'League' ? 'Match ' + match.matchNumber : match.stage}</strong>
        <span><MapPinIcon aria-hidden="true" />{match.venue}</span>
      </span>
    </>
  );
}
