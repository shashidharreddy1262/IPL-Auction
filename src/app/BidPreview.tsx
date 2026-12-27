import { useEffect, useState } from 'react';
import { ArrowPathIcon, PauseIcon, PlayIcon } from '@heroicons/react/24/solid';
import { formatPriceCr, getNextBid } from '../utils/auction';

const rivals = ['Blue Falcons', 'Royal Strikers', 'City Kings'];
const initialBids = [
  { team: rivals[0], price: 8.4 },
  { team: rivals[1], price: 8.2 },
  { team: rivals[2], price: 8 },
];

function Jersey() {
  return (
    <svg className="demo-jersey" viewBox="0 0 160 162" aria-hidden="true">
      <defs>
        <linearGradient id="jersey" x1="0" y1="0" x2=".9" y2="1">
          <stop stopColor="#64b4ff" /><stop offset=".38" stopColor="#2464d1" /><stop offset="1" stopColor="#152f86" />
        </linearGradient>
        <pattern id="stripes" width="12" height="12" patternUnits="userSpaceOnUse">
          <path d="M0 12 12 0" stroke="#fff" strokeOpacity=".09" strokeWidth="2" />
        </pattern>
      </defs>
      <path d="M55 12Q80 19 105 12L95 42H65Z" fill="#091e56" />
      <path id="shirt" d="M55 11 27 19 3 55 29 71 39 58 34 146Q80 155 126 146L121 58 131 71 157 55 133 19 105 11Q80 44 55 11Z" fill="url(#jersey)" stroke="#6caaff" />
      <use href="#shirt" fill="url(#stripes)" />
      <path d="M40 57 30 35 37 67 34 146 45 147ZM120 57 130 35 123 67 126 146 115 147Z" fill="#0d286f" opacity=".7" />
      <path d="M6 51 31 66M154 51 129 66M54 12Q80 47 106 12" fill="none" stroke="#ffbc58" strokeWidth="5" />
      <path d="m31 21 19-5m79 5-19-5" stroke="#c2deff" strokeWidth="3" />
      <text x="80" y="62" textAnchor="middle" fill="white" fontSize="12" fontWeight="750" letterSpacing="2">MEHTA</text>
      <text x="80" y="114" textAnchor="middle" fill="white" fontSize="54" fontWeight="850" letterSpacing="-3">18</text>
    </svg>
  );
}

export default function BidPreview() {
  const [bids, setBids] = useState(initialBids);
  const [paused, setPaused] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const top = bids[0];
  const next = getNextBid(top.price, 2);
  const leading = top.team === 'You';
  const sold = bids.length >= 10 || (leading && bids.length >= 7);

  useEffect(() => {
    if (paused || sold) return;
    const timer = window.setTimeout(() => {
      const team = rivals[(bids.length + 1) % rivals.length];
      setBids([{ team, price: next }, ...bids]);
    }, 3200);
    return () => window.clearTimeout(timer);
  }, [paused, sold, bids, next]);

  function bid() {
    if (sold) {
      setBids(initialBids);
    } else if (!leading) {
      setBids([{ team: 'You', price: next }, ...bids]);
      setPaused(false);
    }
  }

  return (
    <section className="bid-preview" aria-label="Live auction demo">
      <div className="demo-title">
        <h3><i />Live bidding demo</h3>
        <span>Practice bids only</span>
        {!sold && <button type="button" aria-label={paused ? 'Play demo' : 'Pause demo'} onClick={() => setPaused(!paused)}>
          {paused ? <PlayIcon /> : <PauseIcon />}
        </button>}
      </div>
      <div className="demo-content">
        <div className="demo-player">
          <Jersey />
          <div>
            <strong>Aarav Mehta</strong>
            <p>Batter · India</p>
            <small>Base price · ₹2 Cr</small>
          </div>
        </div>
        <div className="demo-price">
          <div aria-live="polite">
            <span>{sold ? 'Sold for' : 'Current bid'}</span>
            <strong key={bids.length}>{formatPriceCr(top.price)}</strong>
            <p>{sold ? (leading ? 'You won this bid!' : top.team + ' won') : leading ? 'You’re leading' : top.team + ' lead'}</p>
          </div>
          <button type="button" onClick={bid} disabled={!sold && leading}>
            {sold ? <><ArrowPathIcon />Replay demo</> : leading ? 'Highest bidder' : 'Bid ' + formatPriceCr(next)}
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
    </section>
  );
}
