import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeftIcon, ArrowRightIcon, ArrowsRightLeftIcon, IdentificationIcon,
  StarIcon, TrophyIcon, UsersIcon,
} from '@heroicons/react/24/outline';
import AuctionHeader, { MyRooms } from './AuctionHeader';
import { useGoogleSession } from './googleSession';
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
  const features = management ? [
    { Icon: StarIcon, title: 'Booster cards', text: 'Choose Captain Duo every week and plan your three single-use cards.' },
    { Icon: ArrowsRightLeftIcon, title: 'Trading window', text: 'Send offers, review swaps and vote on other teams’ trades.' },
  ] : [
    { Icon: TrophyIcon, title: 'Season standings', text: 'Compare every team’s points and see who leads your room.' },
    { Icon: UsersIcon, title: 'Squads & bids', text: 'Review purchases, remaining purses and players you missed.' },
  ];

  return (
    <main className="entry-page">
      <div className="entry-shell">
        <AuctionHeader homeState={{ league: state?.league, resultsRoomId: code }} />
        <div className="results-entry">
          <section className="entry-intro">
            <span>Fantasy auction</span>
            <h1>{heading}</h1>
            <p>{management
              ? 'Use your room ID and the Google account you used in the auction to manage your team.'
              : 'Enter the room ID shared by your auctioneer. Anyone with the ID can view the standings.'}</p>
            <form onSubmit={event => {
              event.preventDefault();
              const id = code.trim().toLowerCase();
              if (/^[a-z0-9_-]+$/.test(id)) navigate('/' + page + '/' + id);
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
            {!management && (
              <Link className="results-demo-link" to="?preview=1" state={state}>
                <TrophyIcon aria-hidden="true" /> View sample standings <ArrowRightIcon aria-hidden="true" />
              </Link>
            )}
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
