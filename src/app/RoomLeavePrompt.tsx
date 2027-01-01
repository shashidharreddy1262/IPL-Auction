import { useEffect, useRef } from 'react';
import { useBeforeUnload, useBlocker } from 'react-router-dom';
import type { AuctionStatus } from './RoomControls';

function confirmDocumentExit(event: BeforeUnloadEvent) {
  event.preventDefault();
  event.returnValue = true;
}

export default function RoomLeavePrompt({ status, host }: { status: AuctionStatus; host: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const blocker = useBlocker(({ currentLocation, nextLocation, historyAction }) =>
    historyAction !== 'REPLACE' && currentLocation.pathname !== nextLocation.pathname
  );

  // Back to a different document bypasses React Router.
  useBeforeUnload(confirmDocumentExit);

  useEffect(() => {
    if (blocker.state === 'blocked' && !dialog.current?.open) dialog.current?.showModal();
  }, [blocker.state]);

  if (blocker.state !== 'blocked') return null;

  const message = status === 'NOT_STARTED'
    ? 'You’ll leave the lobby. You can rejoin using your room ID.'
    : status === 'PAUSED'
      ? 'Your bids and squads are saved. Leaving this page keeps the auction paused.'
      : host
        ? 'Leaving won’t pause or end the auction. To pause for everyone, stay in the room and choose Pause auction.'
        : 'Bidding can continue while you’re away. Rejoin the room to place another bid.';

  return (
    <dialog ref={dialog} className="auction-end-confirm room-leave" aria-labelledby="leave-room-title"
      aria-describedby="leave-room-message" onCancel={blocker.reset}>
      <h2 id="leave-room-title" className="auction-end-confirm-title">Leave the auction room?</h2>
      <p id="leave-room-message" className="auction-end-confirm-text">{message}</p>
      <div className="auction-end-confirm-actions">
        <button type="button" className="desk-button gold" onClick={blocker.reset}>Stay in room</button>
        <button type="button" className="desk-button" onClick={blocker.proceed}>Leave room</button>
      </div>
    </dialog>
  );
}
