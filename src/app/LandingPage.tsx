import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowUpRightIcon, BoltIcon, ChartBarIcon, AdjustmentsHorizontalIcon, TrophyIcon, UsersIcon, StarIcon, ArrowsRightLeftIcon } from '@heroicons/react/24/outline';
import './LandingPage.css';
import { headerTeamLogosLeft, headerTeamLogosRight } from '../data/headerFooterLogos';
import { IPL_SEASON } from './useFixtures';
import LeagueShowcase from './LeagueShowcase';
import { useLeagues, type League } from './leagues';
import LeagueGuide from './LeagueGuide';

const showLeagueShowcase = false;

const LandingPage = () => {
  const { state } = useLocation();
  const endedRoomId: string = state?.endedRoomId ?? '';
  const [league, setLeague] = useState<League>(state?.league === 'WPL' ? 'WPL' : 'IPL');
  const catalogs = useLeagues();
  const catalog = catalogs.find(row => row.league === league);
  const resultsRoomId = state?.resultsRoomId ?? endedRoomId;
  const actions = [
    { path: '/leaderboard', style: 'leaderboard', title: 'Leaderboard', subtitle: 'Standings & squads', Icon: ChartBarIcon },
    { path: league === 'IPL' ? '/auction' : '/auction?league=WPL', style: 'enter', title: 'Enter the auction room', subtitle: 'Create or join a room', Icon: BoltIcon },
    { path: '/team-management', style: 'team-management', title: 'Team management', subtitle: 'Boosters & trades', Icon: AdjustmentsHorizontalIcon },
  ] as const;

  return (
    <div className="app-root auction-home">
      <header className="app-header">
        <div className="app-header-inner">
          <div className="app-header-logos-row">
            <div className="app-header-teams app-header-teams--left">
              {league === 'IPL' && headerTeamLogosLeft.map((src, i) => (
                <img key={i} src={src} alt="" className="app-header-team-logo" />
              ))}
            </div>
            <h1 className="landing-title">
              <TrophyIcon aria-hidden="true" />
              <span>{league} {catalog?.season ?? IPL_SEASON}</span>
              <em>Fantasy Auction</em>
            </h1>
            <div className="app-header-teams app-header-teams--right">
              {league === 'IPL' && headerTeamLogosRight.map((src, i) => (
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
          <p>Keep your squad all season. Trade with friends and climb the leaderboard.</p>
          {endedRoomId && <p className="auction-ended" role="status">Auction ended · Room {endedRoomId.toUpperCase()}</p>}
          <div className="landing-actions">
            {actions.map(({ path, style, title, subtitle, Icon }) => (
              <Link className={'landing-' + style + '-btn'} key={style} to={path}
                state={style === 'enter' ? undefined : { league, resultsRoomId }}>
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
          <p>Only one team can own each player. Keep your squad from match to match and trade with friends when the window opens.</p>
        </section>
        <LeagueGuide league={league} />
        <section className="season-preview" aria-labelledby="after-auction-title">
          <h2 id="after-auction-title">After the auction</h2>
          <div>
            <article>
              <UsersIcon aria-hidden="true" /><h3>Review your squad</h3>
              <p>See your winning bids, remaining purse and the players you missed by one bid.</p>
            </article>
            <article>
              <StarIcon aria-hidden="true" /><h3>Pick your booster cards</h3>
              <p>Play Captain Duo every week and save your three special cards for key matches.</p>
            </article>
            <article>
              <ArrowsRightLeftIcon aria-hidden="true" /><h3>Trade players</h3>
              <p>Propose a swap during a trading window and vote on other teams’ deals.</p>
            </article>
            <article>
              <TrophyIcon aria-hidden="true" /><h3>Follow the leaderboard</h3>
              <p>See how your players’ match points affect your rank among friends.</p>
            </article>
          </div>
        </section>
      </main>

      <footer className="app-footer">
        <p className="app-footer-copyright">
          © 2026 {league}. All rights reserved.
        </p>
      </footer>
    </div>
  );
};

export default LandingPage;

