import React from 'react';
import './RulesModal.css';
import LeagueRules from './LeagueRules';

interface RulesModalProps {
  isOpen: boolean;
  onClose: () => void;
  iplMainLogoUrl?: string;
}

const RulesModal: React.FC<RulesModalProps> = ({ isOpen, onClose, iplMainLogoUrl }) => {
  if (!isOpen) return null;

  return (
    <div className="rules-modal-overlay" onClick={onClose} role="dialog" aria-modal="true">
      <div className="rules-modal" onClick={(e) => e.stopPropagation()}>
        <div className="rules-modal-header">
          {iplMainLogoUrl && (
            <img src={iplMainLogoUrl} alt="IPL" className="rules-modal-ipl-logo" />
          )}
          <div className="rules-modal-header-row">
            <h2>🏏 Fantasy Auction – Official Rules & Instructions</h2>
            <button type="button" className="rules-modal-close" onClick={onClose} aria-label="Close">
              ×
            </button>
          </div>
        </div>
        <div className="rules-modal-body">
          <LeagueRules />
          <p>Play fairly and respect the other managers. The auctioneer resolves disputes.</p>
        </div>
      </div>
    </div>
  );
};

export default RulesModal;
