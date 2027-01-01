import { useEffect, useRef, useState } from 'react';
import { ArrowPathIcon, PauseIcon, PlayIcon } from '@heroicons/react/24/solid';
import { formatPriceCr, getNextBid, getNextBidIncrement } from '../utils/auction';
import type { League } from './leagues';
import Jersey from './Jersey';
import { playerOptions } from './practice';

const rivals = ['Blue Falcons', 'Royal Strikers', 'City Kings'];
const basePrice = 0.5;
// Start close to each change so a single practice bid demonstrates the next increment.
const bands = [
  { label: 'Below ₹1 Cr', prices: [0.95, 0.9, 0.85] },
  { label: 'From ₹1 Cr', prices: [4.9, 4.8, 4.7] },
  { label: 'From ₹5 Cr', prices: [9.8, 9.6, 9.4] },
  { label: 'From ₹10 Cr', prices: [10, 9.8, 9.6] },
];

function openingBids(band: typeof bands[number]) {
  return band.prices.map((price, index) => ({ price, team: rivals[index] }));
}

export default function BidPreview({ league }: { league: League }) {
  const preview = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [bids, setBids] = useState(() => openingBids(bands[0]));
  const [paused, setPaused] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const top = bids[0];
  const increment = getNextBidIncrement(top.price);
  const next = Number(getNextBid(top.price, basePrice).toFixed(2));
  const leading = top.team === 'You';
  const sold = bids.length >= 10 || (leading && bids.length >= 7);
  const rival = rivals[(bids.length + 1) % rivals.length];

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    observer.observe(preview.current!);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!visible || paused || sold) return;
    const timer = window.setTimeout(() => {
      setBids([{ team: rival, price: next }, ...bids]);
    }, 3200);
    return () => window.clearTimeout(timer);
  }, [visible, paused, sold, bids, next, rival]);

  function bid() {
    if (sold) {
      setBids(openingBids(bands[0]));
    } else {
      setBids([{ team: leading ? rival : 'You', price: next }, ...bids]);
    }
  }

  return (
    <div className="bid-preview" ref={preview}>
      <div className="demo-title">
        <h3><i />Live bidding demo</h3>
        <span>{sold ? 'Auction complete' : paused ? 'Manual bids' : 'Auto bids'}</span>
        {!sold && <button type="button" aria-label={paused ? 'Play demo' : 'Pause demo'} onClick={() => setPaused(!paused)}>
          {paused ? <PlayIcon /> : <PauseIcon />}
        </button>}
      </div>
      <div className="demo-content">
        <div className="demo-player">
          {league === 'WPL' ? <Jersey label="SHAH" mark="18" color="#7944cd" /> : <Jersey label="KOHLI" mark="18" />}
          <div>
            <strong>{playerOptions[league][0]}</strong>
            <p>Batter · India</p>
            <small>Base price · ₹50 lakh</small>
          </div>
        </div>
        <div className="demo-price">
          <div aria-live="polite" aria-atomic="true">
            <span>{sold ? 'Sold for' : 'Current bid'}</span>
            <strong key={bids.length}>{formatPriceCr(top.price)}</strong>
            <p>{sold ? (leading ? 'You won this bid!' : top.team + ' won') : leading ? 'You’re leading' : top.team + ' lead'}</p>
            {!sold && <small>Next bid +₹{Math.round(increment * 100)} lakh</small>}
          </div>
          <button type="button" onClick={bid} disabled={!sold && leading && !paused}>
            {sold ? <><ArrowPathIcon />Replay demo</> : leading && !paused ? 'Highest bidder'
              : (leading ? 'Rival bids ' : 'Bid ') + formatPriceCr(next)}
          </button>
        </div>
        <div className="demo-history">
          <h4>Latest bids</h4>
          <ol>
            {bids.slice(0, 3).map(({ team, price }) => (
              <li key={price}><span>{team}</span><strong>{formatPriceCr(price)}</strong></li>
            ))}
          </ol>
        </div>
      </div>
      <div className="bid-bands" role="group" aria-label="Try a bid range">
        <p>Pick a range to pause the demo and take turns with a rival.</p>
        {bands.map(band => {
          const step = getNextBidIncrement(band.prices[0]);
          return (
            <button key={band.label} type="button" aria-pressed={increment === step}
              onClick={() => { setPaused(true); setBids(openingBids(band)); }}>
              {band.label}<b>+₹{Math.round(step * 100)} lakh</b>
            </button>
          );
        })}
      </div>
    </div>
  );
}
