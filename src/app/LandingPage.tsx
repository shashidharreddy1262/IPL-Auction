import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRightIcon, ChartBarIcon, TrophyIcon, UsersIcon, StarIcon, ArrowsRightLeftIcon } from '@heroicons/react/24/outline';
import './LandingPage.css';
import { headerTeamLogosLeft, headerTeamLogosRight, headerFooterAssets } from '../data/headerFooterLogos';
import { IPL_SEASON } from './useFixtures';
import BidPreview from './BidPreview';
import RulesModal from '../components/RulesModal/RulesModal';

const LandingPage = () => {
  const navigate = useNavigate();
  const endedRoomId: string = useLocation().state?.endedRoomId ?? '';
  const [showResults, setShowResults] = useState(Boolean(endedRoomId));
  const [resultsRoomId, setResultsRoomId] = useState(endedRoomId);
  const [showRules, setShowRules] = useState(false);
  const [showWhyLeague, setShowWhyLeague] = useState(false);

  return (
    <div className="app-root auction-home">
      <header className="app-header">
        <div className="app-header-inner">
          <div className="app-header-logos-row">
            <div className="app-header-teams app-header-teams--left">
              {headerTeamLogosLeft.map((src, i) => (
                <img key={i} src={src} alt="" className="app-header-team-logo" />
              ))}
            </div>
            <div className="app-header-brand">
              <h1 className="app-title-main">
                <span className="app-title-main-base">IPL {IPL_SEASON}</span>
                <span className="app-title-main-gradient">FANTASY</span>
                <span className="app-title-main-gradient">AUCTION</span>
                <span className="app-title-main-icon" aria-hidden="true">
                  <TrophyIcon className="app-title-main-icon-svg" />
                </span>
              </h1>
            </div>
            <div className="app-header-teams app-header-teams--right">
              {headerTeamLogosRight.map((src, i) => (
                <img key={i} src={src} alt="" className="app-header-team-logo" />
              ))}
            </div>
          </div>
          <p className="app-subtitle">
           Build your squad in the mega auction. 1 auctioneer · 5–10 teams · 249 players · ₹120 Cr per team.
          </p>
          <div className="landing-header-btns">
            <button
              type="button"
              className="app-rules-btn landing-rules-btn-header"
              onClick={() => setShowWhyLeague(true)}
            >
              Why This League?
            </button>
            <button
              type="button"
              className="app-rules-btn landing-rules-btn-header"
              onClick={() => setShowRules(true)}
            >
              How to Play / Rules
            </button>
          </div>
        </div>
      </header>

      <main className="landing-main">
        <section className="landing-hero">
          <h2>Bid live with friends.<br />Build your <em>dream squad.<svg viewBox="0 0 300 16" preserveAspectRatio="none" aria-hidden="true">
            <path d="M2 13 Q106 -4 298 8 Q144 5 2 16Z" />
          </svg></em></h2>
          <p>Run a private IPL auction, outbid your friends for players and follow your squad’s fantasy points all season.</p>
          <div className="landing-actions">
            <Link className="landing-enter-btn" to="/auction">Enter the auction room <ArrowRightIcon /></Link>
            <button className="landing-past-btn" type="button" aria-expanded={showResults}
              aria-controls="past-auctions" onClick={() => setShowResults(!showResults)}>
              <ChartBarIcon />Leaderboard
            </button>
          </div>
        </section>
        {showResults && (
          <section className="past-auctions" id="past-auctions" aria-label="Past auctions">
            <div>
              <h3>{endedRoomId ? 'Auction ended' : 'Past auctions'}</h3>
              <p>Find your room’s rankings, squads and team settings.</p>
            </div>
            <form onSubmit={event => {
              event.preventDefault();
              const id = resultsRoomId.trim().toLowerCase();
              if (!/^[a-z0-9_-]+$/.test(id)) return;
              const submitter = (event.nativeEvent as SubmitEvent).submitter;
              const view = submitter?.getAttribute('value') === 'management' ? 'management' : 'leaderboard';
              navigate('/results/' + id + '?view=' + view);
            }}>
              <input aria-label="Room ID" placeholder="Room ID" value={resultsRoomId}
                required pattern="[A-Za-z0-9_\-]+" title="Enter a valid room ID"
                onChange={event => setResultsRoomId(event.target.value.trim())} />
              <button value="leaderboard">View leaderboard</button>
              <button value="management">Team management</button>
            </form>
          </section>
        )}
        <BidPreview />
        <section className="season-preview">
          <h2>After the auction</h2>
          <div>
            <article><UsersIcon /><h3>Review your squad</h3><p>See your winning bids, remaining purse and the players you missed by one bid.</p></article>
            <article><StarIcon /><h3>Pick your captains</h3><p>Every week, choose a captain for 2× points and a vice-captain for 1.5×.</p></article>
            <article><ArrowsRightLeftIcon /><h3>Trade players</h3><p>Propose a swap during a trading window and vote on other teams’ deals.</p></article>
            <article><TrophyIcon /><h3>Follow the leaderboard</h3><p>Check the IPL schedule and see how your players’ match points affect your rank.</p></article>
          </div>
        </section>
      </main>

      <RulesModal
        isOpen={showRules}
        onClose={() => setShowRules(false)}
        iplMainLogoUrl={headerFooterAssets.iplMainLogo}
      />

      {showWhyLeague && (
        <div className="rules-modal-overlay" onClick={() => setShowWhyLeague(false)}>
          <div className="rules-modal" onClick={(e) => e.stopPropagation()}>
            <div className="rules-modal-header">
              {headerFooterAssets.iplMainLogo && (
                <img src={headerFooterAssets.iplMainLogo} alt="IPL" className="rules-modal-ipl-logo" />
              )}
              <div className="rules-modal-header-row">
                <h2>Why This League?</h2>
                <button
                  type="button"
                  className="rules-modal-close"
                  onClick={() => setShowWhyLeague(false)}
                  aria-label="Close"
                >
                  ×
                </button>
              </div>
            </div>
            <div className="rules-modal-body">
              <h3 className="why-league-heading">🚀 Why This League Is Better Than Regular Fantasy Apps</h3>
              <p>
                Most fantasy apps require daily participation. Before every match, managers must create a new team
                after the toss by picking players from the 22 players playing that match.
              </p>
              <p>
                Since the IPL has 70+ matches, this means managers must log in almost every day, analyze teams, and
                create a new lineup. For many people, this becomes difficult due to busy schedules.
              </p>
              <p><strong>Our IPL Fantasy Auction League solves this problem.</strong></p>

              <h3 className="why-league-heading">🏏 One Auction. One Squad. Full Season.</h3>
              <p>Instead of building a new team every match:</p>
              <ul className="why-league-list">
                <li>Managers participate in one mega auction before the tournament begins</li>
                <li>The auctioneer sets squad sizes before starting. The default is 20–25 players.</li>
                <li>Your squad earns points automatically throughout the entire IPL season</li>
                <li>No need to pick teams daily</li>
                <li>Just watch the matches and track your players' performances</li>
              </ul>

              <h3 className="why-league-heading">🎯 Why It's More Fun</h3>
              <ul className="why-league-list">
                <li>💰 Realistic IPL-style auction experience</li>
                <li>🧠 Strategy matters – budget management and smart player selection</li>
                <li>⏳ No daily time commitment</li>
                <li>📊 Season-long competition</li>
                <li>🏆 Best squad across the entire IPL wins</li>
              </ul>

              <p className="why-league-footer">
                Think of it as owning your own IPL franchise for the whole season, rather than selecting a team every match.
              </p>
            </div>
          </div>
        </div>
      )}

      <footer className="app-footer">
        <p className="app-footer-copyright">
          © 2026 IPL. All rights reserved.
        </p>
      </footer>
    </div>
  );
};

export default LandingPage;

