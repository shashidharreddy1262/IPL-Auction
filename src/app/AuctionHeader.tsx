import { Link } from 'react-router-dom';
import { ArrowLeftIcon, ArrowRightIcon, ClockIcon } from '@heroicons/react/24/outline';
import { useGoogleSession } from './googleSession';
import GoogleAccountBar, { GoogleSignIn } from './GoogleAccountBar';
import type { League } from './leagues';
import { roomPath, type ResultsPage } from './roomAccess';
import './AuctionHeader.css';

export default function AuctionHeader({ homeState }: { homeState?: { league?: League; resultsRoomId: string } }) {
  const { profile } = useGoogleSession();
  return (
    <header className="auction-header">
      <Link className="entry-back" to="/" state={homeState}><ArrowLeftIcon aria-hidden="true" />Home</Link>
      {profile?.sessionKey ? <GoogleAccountBar /> : <GoogleSignIn wide />}
    </header>
  );
}

export function MyRooms({ page }: { page?: ResultsPage }) {
  const { profile } = useGoogleSession();
  const rooms = profile?.rooms.filter(room => !page || room.status === 'ENDED');
  if (!rooms?.length) return null;
  return (
    <section className="room-library" aria-label="My rooms">
      <h2><ClockIcon aria-hidden="true" />My rooms</h2>
      <div className="account-rooms">
        {rooms.map(room => {
          const host = room.role === 'AUCTIONEER';
          const ended = room.status === 'ENDED';
          const name = <span>{room.displayName}<small>{room.league} · {room.roomCode.toUpperCase()} · {host ? 'Auctioneer' : 'Participant'}</small></span>;
          if (page) return (
            <Link key={room.roomCode} to={'/' + page + '/' + room.roomCode}>
              {name}
              <span className="room-library-action">Open <ArrowRightIcon aria-hidden="true" /></span>
            </Link>
          );
          if (ended) return (
            <div className="completed-room" key={room.roomCode}>
              {name}
              <div>
                <Link to={roomPath(room)}>Leaderboard</Link>
                <Link to={'/team-management/' + room.roomCode}>Team management</Link>
              </div>
            </div>
          );
          return (
            <Link key={room.roomCode} to={roomPath(room)}>
              {name}
              <span className="room-library-action">
                {host ? 'Resume' : 'Join'}<ArrowRightIcon aria-hidden="true" />
                <small>{room.status.replaceAll('_', ' ').toLowerCase()}</small>
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
