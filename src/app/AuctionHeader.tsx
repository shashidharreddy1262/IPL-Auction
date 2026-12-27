import { Link } from 'react-router-dom';
import { ArrowLeftIcon, ArrowRightIcon, ClockIcon } from '@heroicons/react/24/outline';
import { useGoogleSession } from './googleSession';
import GoogleAccountBar, { GoogleSignIn } from './GoogleAccountBar';
import { roomPath } from './roomAccess';
import './AuctionHeader.css';

export default function AuctionHeader() {
  const { profile } = useGoogleSession();
  return (
    <header className="auction-header">
      <Link className="entry-back" to="/"><ArrowLeftIcon aria-hidden="true" />Home</Link>
      {profile?.sessionKey ? <GoogleAccountBar /> : <GoogleSignIn wide />}
    </header>
  );
}

export function MyRooms() {
  const { profile } = useGoogleSession();
  if (!profile?.rooms.length) return null;
  return (
    <section className="room-library" aria-label="My rooms">
      <h2><ClockIcon aria-hidden="true" />My rooms</h2>
      <div className="account-rooms">
        {profile.rooms.map(room => {
          const host = room.role === 'AUCTIONEER';
          const ended = room.status === 'ENDED';
          return (
            <Link key={room.roomCode} to={roomPath(room)}>
              <span>{room.displayName}<small>{room.roomCode.toUpperCase()} · {host ? 'Auctioneer' : 'Participant'}</small></span>
              <span className="room-library-action">
                {ended ? 'Results' : host ? 'Resume' : 'Join'}<ArrowRightIcon aria-hidden="true" />
                <small>{room.status.replaceAll('_', ' ').toLowerCase()}</small>
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
