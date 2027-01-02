import { CheckCircleIcon } from '@heroicons/react/24/solid';
import DemoSequence from './DemoSequence';
import Jersey from './Jersey';
import type { League } from './leagues';
import { IPL_SEASON } from './useFixtures';

const actions = ['Create room', 'Share invite', 'Start auction'];
const statuses = ['Ready to create', 'Room created', 'Invite shared'];

export default function RoomPreview({ league }: { league: League }) {
  return (
    <DemoSequence className="room-preview" title="Room setup demo" completeLabel="Auction live" actions={actions}>
      {({ step, finished, button }) => (
        <>
          <div className="demo-player">
            <Jersey label="HOST" mark="01" color="#254b92" />
            <div>
              <strong>Auctioneer</strong>
              <p>Host your league</p>
              <small>Invite friends by code</small>
            </div>
          </div>
          <div className="demo-price">
            <div aria-live="polite" aria-atomic="true">
              <span>{step === 0 ? 'Your league' : 'Demo room code'}</span>
              <strong key={step}>{step === 0 ? league + ' ' + IPL_SEASON : '7A2F84D1'}</strong>
              <p>{finished ? 'Bidding is live' : statuses[step]}</p>
            </div>
            {button}
          </div>
          <div className="demo-history">
            <h4>Room setup</h4>
            <ol>
              {actions.map((action, index) => (
                <li key={action} aria-current={index === step ? 'step' : undefined}>
                  {action}
                  {index < step && <CheckCircleIcon aria-label="Complete" role="img" aria-hidden="false" />}
                </li>
              ))}
            </ol>
          </div>
        </>
      )}
    </DemoSequence>
  );
}
