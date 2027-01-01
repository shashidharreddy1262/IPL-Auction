import React, { useEffect } from 'react';
import { CheckBadgeIcon, MinusCircleIcon } from '@heroicons/react/24/outline';
import './Toast.css';
import { formatPriceCr } from '../../utils/auction';

export type ToastType = 'sold' | 'unsold';

export interface ToastData {
  type: ToastType;
  playerName: string;
  teamName?: string;
  priceCr?: number;
}

interface ToastProps {
  data: ToastData;
  onDismiss: () => void;
  duration?: number;
}

const Toast: React.FC<ToastProps> = ({
  data,
  onDismiss,
  duration = 2000,
}) => {
  useEffect(() => {
    const t = setTimeout(onDismiss, duration);
    return () => clearTimeout(t);
  }, [onDismiss, duration]);

  const sold = data.type === 'sold';
  const Icon = sold ? CheckBadgeIcon : MinusCircleIcon;
  return (
    <div className={'auction-result auction-result--' + data.type} role="alert" aria-atomic="true">
      <span className="result-icon"><Icon aria-hidden="true" /></span>
      <div className="result-player">
        <span className="result-label">{sold ? 'Sold' : 'Unsold'}</span>
        <strong>{data.playerName}</strong>
        <span className="result-detail">
          {sold ? (data.teamName && <>Sold to <b>{data.teamName}</b></>) : 'No bids received'}
        </span>
      </div>
      {sold && data.priceCr != null && (
        <div className="result-amount">
          <span className="result-label">Winning bid</span>
          <strong>{formatPriceCr(data.priceCr)}</strong>
        </div>
      )}
    </div>
  );
};

export default Toast;
