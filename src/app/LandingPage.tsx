import { useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  AdjustmentsHorizontalIcon, ArrowUpRightIcon, ArrowsRightLeftIcon,
  BoltIcon, ChartBarIcon, EnvelopeIcon, StarIcon, TrophyIcon, UsersIcon, XMarkIcon,
} from '@heroicons/react/24/outline';
import './LandingPage.css';
import { headerTeamLogosLeft, headerTeamLogosRight } from '../data/headerFooterLogos';
import { IPL_SEASON } from './useFixtures';
import LeagueShowcase from './LeagueShowcase';
import type { League } from './leagues';
import LeagueGuide from './LeagueGuide';
import LandingFaq from './LandingFaq';
import { auctionContactEmail } from '../data/auctionFaqs';

const showLeagueShowcase = false;

function AboutUs() {
  const dialog = useRef<HTMLDialogElement>(null);

  return (
    <>
      <button type="button" className="footer-about" aria-haspopup="dialog" onClick={() => dialog.current?.showModal()}>
        About us <ArrowUpRightIcon aria-hidden="true" />
      </button>
      <dialog className="auction-story" ref={dialog} aria-labelledby="story-title"
        onClick={event => { if (event.target === event.currentTarget) event.currentTarget.close(); }}>
        <form method="dialog">
          <h2 id="story-title" className="story-intro">Hey, I'm <em>Shashi.</em></h2>
          <button type="submit" aria-label="Close About us"><XMarkIcon aria-hidden="true" /></button>
        </form>
        <div className="story-copy">
          <p>A year ago, my friend Harsh and I were talking about how much we missed the close contests between bat and ball in the IPL.</p>
          <p>We felt the game was becoming increasingly batter-dominated, and some of our favourite players had retired too. We wanted a reason to look forward to every match again.</p>
          <p>Then Harsh asked,</p>
          <p className="story-idea">"What if we held our own player auction with friends before the IPL started?"</p>
          <p>Imagine being an RCB fan but owning Mumbai's Jasprit Bumrah in your squad. Every wicket he takes earns you fantasy points.</p>
          <p>Now imagine him bowling the last over against your friend's batter. Suddenly, both of you have a reason to watch every ball!</p>
          <p>That's why I built <strong>IPL Fantasy Auction</strong> — to bring friends together and make every match, every player, and every moment of the IPL season more exciting.</p>
        </div>
      </dialog>
    </>
  );
}

const LandingPage = () => {
  const { state } = useLocation();
  const endedRoomId: string = state?.endedRoomId ?? '';
  const [league, setLeague] = useState<League>(state?.league === 'WPL' ? 'WPL' : 'IPL');
  const resultsRoomId = state?.resultsRoomId ?? endedRoomId;
  const roomState = { league, resultsRoomId };
  const actions = [
    { path: '/leaderboard', style: 'leaderboard', title: 'Leaderboard', subtitle: 'Standings & squads', Icon: ChartBarIcon },
    { path: league === 'IPL' ? '/auction' : '/auction?league=WPL', style: 'enter', title: 'Enter the auction room', subtitle: 'Create or join a room', Icon: BoltIcon },
    { path: '/team-management', style: 'team-management', title: 'Team management', subtitle: 'Weekly picks & trades', Icon: AdjustmentsHorizontalIcon },
  ] as const;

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
            <h1 className="landing-title">
              <TrophyIcon aria-hidden="true" />
              <span>IPL {IPL_SEASON}</span>
              <em>Fantasy Auction</em>
            </h1>
            <div className="app-header-teams app-header-teams--right">
              {headerTeamLogosRight.map((src, i) => (
                <img key={i} src={src} alt="" className="app-header-team-logo" />
              ))}
            </div>
          </div>
        </div>
      </header>

      <main className="landing-main">
        <section className="landing-hero">
          <h2>Bid live with friends.<br />Build your <em>dream squad.<svg viewBox="0 0 300 16" preserveAspectRatio="none" aria-hidden="true">
            <path d="M2 13 Q106 -4 298 8 Q144 5 2 16Z" />
          </svg></em></h2>
          <p className="landing-tagline">Build your dream IPL squad by bidding on real IPL players in an exciting virtual auction.</p>
          {endedRoomId && <p className="auction-ended" role="status">Auction ended · Room {endedRoomId.toUpperCase()}</p>}
          <div className="landing-actions">
            {actions.map(({ path, style, title, subtitle, Icon }) => (
              <Link className={'landing-' + style + '-btn'} key={style} to={path}
                state={style === 'enter' ? undefined : roomState}>
                <span className="action-symbol"><Icon /></span>
                <span>{title}<small>{subtitle}</small></span>
                <ArrowUpRightIcon />
              </Link>
            ))}
          </div>
        </section>
        {showLeagueShowcase && <LeagueShowcase league={league} onChange={setLeague} />}
        <section className="season-intro" aria-labelledby="season-title">
          <h2 id="season-title">One auction. <em>A whole season together.</em></h2>
          <p>Track player performances, earn fantasy points, compete with friends to make every moment of the IPL season more exciting.</p>
        </section>
        <LeagueGuide league={showLeagueShowcase ? league : 'IPL'} />
        <section className="season-preview" aria-labelledby="after-auction-title">
          <h2 id="after-auction-title">After the <em>auction</em></h2>
          <div>
            <article>
              <UsersIcon aria-hidden="true" /><h3>Review your squad</h3>
              <p>See your winning bids, remaining purse and the players you missed out on.</p>
            </article>
            <article>
              <ArrowsRightLeftIcon aria-hidden="true" /><h3>Trade players</h3>
              <p>Trade during the window set by your auctioneer and vote on other teams’ deals.</p>
            </article>
            <article>
              <StarIcon aria-hidden="true" /><h3>Make your weekly picks</h3>
              <p>Choose a captain and vice-captain each week. Save special cards for key matches.</p>
            </article>
            <article>
              <TrophyIcon aria-hidden="true" /><h3>Follow the leaderboard</h3>
              <p>The leaderboard updates after every match. Final standings will be available after the IPL final.</p>
            </article>
          </div>
        </section>
        <LandingFaq />
      </main>

      <footer id="footer" className="app-footer landing-footer">
        <div className="footer-columns">
          <div className="footer-brand">
            <div><TrophyIcon aria-hidden="true" /><span>IPL {IPL_SEASON} <em>Fantasy Auction</em></span></div>
            <AboutUs />
          </div>
          <nav aria-labelledby="footer-play">
            <h2 id="footer-play">Play</h2>
            {actions.map(({ path, style, title }) => (
              <Link key={style} to={path} state={style === 'enter' ? undefined : roomState}>
                {style === 'enter' ? 'Auction room' : title}
              </Link>
            ))}
          </nav>
          <nav aria-labelledby="footer-guide">
            <h2 id="footer-guide">Guide</h2>
            <a href="#how-to-play">How to play</a>
            <a href="#after-auction-title">After the auction</a>
            <a href="#faq">FAQs</a>
          </nav>
          <section aria-labelledby="footer-contact">
            <h2 id="footer-contact">Contact us</h2>
            <p>Want us to host a live auction for your group?</p>
            <a className="footer-email" href={`mailto:${auctionContactEmail}`}>
              <EnvelopeIcon aria-hidden="true" />{auctionContactEmail}
            </a>
          </section>
        </div>
        <p className="app-footer-copyright">© {new Date().getFullYear()} IPL Fantasy Auction</p>
      </footer>
    </div>
  );
};

export default LandingPage;

