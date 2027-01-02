import { useEffect, useRef, useState } from 'react';
import { ArrowPathIcon, PauseIcon, PlayIcon } from '@heroicons/react/24/solid';
import { formatPriceCr, getNextBid } from '../utils/auction';
import type { League } from './leagues';
import Jersey from './Jersey';
import { playerOptions } from './practice';

const rivals = ['Blue Falcons', 'Royal Strikers', 'City Kings'];
const openingBids = [
  { team: rivals[0], price: 18 },
  { team: rivals[1], price: 17.75 },
  { team: rivals[2], price: 17.5 },
];

export default function BidPreview({ league }: { league: League }) {
  const basePrice = league === 'IPL' ? 2 : 0.5;
  const preview = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [bids, setBids] = useState(openingBids);
  const [paused, setPaused] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const top = bids[0];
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
      setBids(openingBids);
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
          {league === 'WPL' ? <Jersey label="MANDHANA" mark="18" color="#7944cd" /> : <Jersey label="KOHLI" mark="18" />}
          <div>
            <strong>{playerOptions[league][0]}</strong>
            <p>Batter · India</p>
            <small>Base price · ₹{basePrice >= 1 ? basePrice + ' crore' : basePrice * 100 + ' lakh'}</small>
          </div>
        </div>
        <div className="demo-price">
          <div aria-live="polite" aria-atomic="true">
            <span>{sold ? 'Sold for' : 'Current bid'}</span>
            <strong key={bids.length}>{formatPriceCr(top.price)}</strong>
            <p>{sold ? (leading ? 'You won this bid!' : top.team + ' won') : leading ? 'You’re leading' : top.team + ' lead'}</p>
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
    </div>
  );
}
