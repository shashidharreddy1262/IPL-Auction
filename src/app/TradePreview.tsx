import { ArrowsRightLeftIcon, CheckCircleIcon } from '@heroicons/react/24/outline';
import DemoSequence from './DemoSequence';
import Jersey from './Jersey';
import type { League } from './leagues';
import { playerOptions } from './practice';

const actions = ['Send offer', 'View response', 'See outcome'];
const stages = [
  ['Window open', 'Blue Falcons propose a trade.'],
  ['Offer sent', 'City Kings review the offer.'],
  ['Owners agree', 'The other teams vote.'],
  ['Trade complete', 'The vote passed. Both purses stay the same.'],
];

export default function TradePreview({ league }: { league: League }) {
  const [first, , second] = playerOptions[league];
  const firstJersey = league === 'IPL' ? <Jersey label="KOHLI" mark="18" /> : null;
  const secondJersey = league === 'IPL' ? <Jersey label="SURYAVANSHI" mark="03" color="#8444be" /> : null;
  return (
    <DemoSequence className="guide-trade-demo" title="Trading window demo" completeLabel="Complete" actions={actions}>
      {({ step, finished, button }) => (
        <>
          <div className="demo-player">
            {(finished ? secondJersey : firstJersey) ?? <Jersey label="FALCONS" mark="BF" />}
            <div>
              <strong>Blue Falcons</strong>
              <p>{finished ? 'Received' : 'Offering'}</p>
              <b key={String(finished)}>{finished ? second : first}</b>
            </div>
          </div>
          <div className="demo-price">
            <div aria-live="polite" aria-atomic="true">
              {finished ? <CheckCircleIcon aria-hidden="true" /> : <ArrowsRightLeftIcon aria-hidden="true" />}
              <strong key={step}>{stages[step][0]}</strong>
              <p>{stages[step][1]}</p>
            </div>
            {button}
          </div>
          <div className="demo-player">
            {(finished ? firstJersey : secondJersey) ?? <Jersey label="KINGS" mark="CK" color="#8444be" />}
            <div>
              <strong>City Kings</strong>
              <p>{finished ? 'Received' : 'Offering'}</p>
              <b key={String(finished)}>{finished ? first : second}</b>
            </div>
          </div>
        </>
      )}
    </DemoSequence>
  );
}
