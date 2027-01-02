import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  AdjustmentsHorizontalIcon, ArrowLeftIcon, ArrowRightIcon, ArrowsRightLeftIcon, CalendarDaysIcon, IdentificationIcon,
  StarIcon, TrophyIcon, UsersIcon, WrenchScrewdriverIcon,
} from '@heroicons/react/24/outline';
import AuctionHeader, { MyRooms } from './AuctionHeader';
import { useGoogleSession } from './googleSession';
import { IPL_SEASON } from './useFixtures';
import type { ResultsPage } from './roomAccess';
import Leaderboard from './Leaderboard';
import './RoomResultsPage.css';
import './RoomEntryPage.css';
import './ResultsEntryPage.css';

export default function ResultsEntryPage({ page }: { page: ResultsPage }) {
  const { state, search } = useLocation();
  const [code, setCode] = useState<string>(state?.resultsRoomId ?? '');
  const { profile } = useGoogleSession();
  const navigate = useNavigate();
  const management = page === 'team-management';
  if (!management && new URLSearchParams(search).get('preview') === '1') {
    return (
      <main className="results-main">
        <header className="results-heading">
          <Link to="/leaderboard" state={state}><ArrowLeftIcon aria-hidden="true" />Back</Link>
          <div><h1>Leaderboard</h1><span>Demo</span></div>
        </header>
        <Leaderboard teams={[]} />
      </main>
    );
  }

  const heading = management ? 'Team management' : 'Leaderboard';
  const roomId = code.trim().toLowerCase();
  const membership = management && profile?.sessionKey
    ? profile.rooms.find(room => room.roomCode.toLowerCase() === roomId)
    : undefined;
  const host = membership?.role === 'AUCTIONEER';
  const league = membership?.league ?? (state?.league === 'WPL' ? 'WPL' : 'IPL');
  const scheduleTitle = `${league} ${IPL_SEASON} schedule`;
  const features = management ? [
    host
      ? { Icon: WrenchScrewdriverIcon, title: 'Manage players', text: 'Replace injured players in a squad, even if the replacement is new to the auction pool.' }
      : { Icon: StarIcon, title: 'Weekly picks', text: 'Choose your captain and vice-captain each week. Use special cards once per season to boost your points.' },
    {
      Icon: ArrowsRightLeftIcon, title: 'Trading window',
      text: host ? 'Set the opening and closing dates for each trading window.' : 'Trade players with other teams, respond to trade offers, and vote on proposed trades.',
    },
    {
      Icon: CalendarDaysIcon, title: scheduleTitle,
      text: host ? 'Set match weeks, add matches and update fixtures.' : `Stay up to date with the ${scheduleTitle}, including match dates, timings, and venues.`,
    },
  ] : [
    { Icon: TrophyIcon, title: 'Season standings', text: 'Compare every team’s points and see who leads your room.' },
    { Icon: UsersIcon, title: 'Squads & bids', text: 'Review purchases, remaining purses and players you missed.' },
    { Icon: AdjustmentsHorizontalIcon, title: 'Fantasy rules', text: 'See how your room awards points for runs, wickets, catches and more.' },
  ];

  return (
    <main className="entry-page">
      <div className="entry-shell">
        <AuctionHeader homeState={{ league: state?.league, resultsRoomId: code }} />
        <div className="results-entry">
          <section className="entry-intro">
            <span>Fantasy auction</span>
            <h1>{heading}</h1>
            <p>
              Enter the same room ID you used to join the auction.{' '}
              {!management ? 'Anyone with the ID can view the standings.'
                : host ? 'You’re signed in as this room’s auctioneer.'
                : 'Use the same Google account to manage your team.'}
            </p>
            <form onSubmit={event => {
              event.preventDefault();
              if (/^[a-z0-9_-]+$/.test(roomId)) navigate('/' + page + '/' + roomId);
            }}>
              <label htmlFor="results-room">Room ID</label>
              <div className="results-code">
                <IdentificationIcon aria-hidden="true" />
                <input id="results-room" value={code} required pattern="[A-Za-z0-9_\-]+"
                  placeholder="Enter room ID" autoComplete="off" spellCheck={false}
                  title="Use letters, numbers, underscores or hyphens"
                  onChange={event => setCode(event.target.value.trim())} />
                <button type="submit" className="entry-submit">
                  {management ? 'Manage team' : 'View leaderboard'} <ArrowRightIcon aria-hidden="true" />
                </button>
              </div>
            </form>
          </section>
          <aside aria-label={'Inside ' + heading}>
            {features.map(({ Icon, title, text }) => (
              <div key={title}>
                <Icon aria-hidden="true" />
                <div><h2>{title}</h2><p>{text}</p></div>
              </div>
            ))}
          </aside>
        </div>
        {profile?.sessionKey && <MyRooms page={page} />}
      </div>
    </main>
  );
}
