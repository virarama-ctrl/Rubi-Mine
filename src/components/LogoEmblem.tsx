import React, { useState } from 'react';
import LAUNCHER_ICON_SRC from '../assets/images/rubi_mine_icon_1794602770146.jpg';

export const RubiCoinIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="rubi-coin-gold" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#FDE68A" />
        <stop offset="50%" stopColor="#F59E0B" />
        <stop offset="100%" stopColor="#B45309" />
      </linearGradient>
    </defs>
    <circle cx="16" cy="16" r="14" fill="url(#rubi-coin-gold)" stroke="#FEF3C7" strokeWidth="1.5" />
    <circle cx="16" cy="16" r="10.5" fill="none" stroke="rgba(120,53,15,0.5)" strokeWidth="1.2" />
    <polygon points="16,8 22,16 16,24 10,16" fill="#E11D48" stroke="#FDE68A" strokeWidth="1.2" />
  </svg>
);

export const LauncherIconArtwork: React.FC<{ className?: string }> = ({ className = 'w-20 h-20' }) => {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`${className} rounded-2xl bg-gradient-to-br from-slate-800 via-slate-900 to-black border border-amber-400/50 flex items-center justify-center shadow-lg`}
      >
        <svg viewBox="0 0 64 64" className="w-3/4 h-3/4" aria-hidden="true">
          <polygon
            points="32,6 54,18 54,46 32,58 10,46 10,18"
            fill="#141728"
            stroke="#F59E0B"
            strokeWidth="3"
          />
          <polygon points="32,12 46,24 32,50 18,24" fill="#E11D48" stroke="#FDA4AF" strokeWidth="1.5" />
          <polygon points="12,38 22,28 24,46" fill="#10B981" />
          <polygon points="52,38 42,28 40,46" fill="#10B981" />
        </svg>
      </div>
    );
  }

  return (
    <img
      src={LAUNCHER_ICON_SRC}
      alt="RUBI MINE crystal emblem icon"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${className} rounded-2xl object-cover border border-amber-400/45 shadow-xl`}
    />
  );
};

export const RubiLogoLockup: React.FC<{ compact?: boolean }> = ({ compact = false }) => (
  <div className={`inline-flex items-center select-none shrink-0 ${compact ? 'gap-2 sm:gap-3' : 'gap-3'}`}>
    <svg
      viewBox="0 0 56 56"
      className={compact ? 'w-8 h-8 sm:w-9 sm:h-9 shrink-0' : 'w-12 h-12 shrink-0'}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="rubi-emblem-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#1E1B3A" />
          <stop offset="100%" stopColor="#0B0D18" />
        </linearGradient>
        <linearGradient id="rubi-emblem-gem" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FB7185" />
          <stop offset="50%" stopColor="#E11D48" />
          <stop offset="100%" stopColor="#881337" />
        </linearGradient>
        <linearGradient id="rubi-emblem-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FDE68A" />
          <stop offset="50%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
      </defs>
      <polygon
        points="28,2 50,15 50,41 28,54 6,41 6,15"
        fill="url(#rubi-emblem-bg)"
        stroke="url(#rubi-emblem-gold)"
        strokeWidth="2.4"
      />
      <polygon
        points="28,9 41,22 28,46 15,22"
        fill="url(#rubi-emblem-gem)"
        stroke="#FDA4AF"
        strokeWidth="1.2"
      />
      <polygon points="10,36 18,27 21,41" fill="#10B981" stroke="#6EE7B7" strokeWidth="0.8" />
      <polygon points="46,36 38,27 35,41" fill="#10B981" stroke="#6EE7B7" strokeWidth="0.8" />
      <polygon points="28,13 35,22 28,29 21,22" fill="rgba(255,255,255,0.34)" />
    </svg>
    <div className="flex flex-col leading-none text-left">
      <span
        className={`font-display font-extrabold tracking-tight text-white whitespace-nowrap ${
          compact ? 'text-[15px] sm:text-xl' : 'text-2xl sm:text-3xl'
        }`}
      >
        <span className="text-rose-400">RUBI</span>{' '}
        <span className="text-amber-300">MINE</span>
      </span>
      {!compact && (
        <span className="text-[11px] font-semibold tracking-[0.22em] text-emerald-400/95 mt-1">
          RUBI TECH PARK
        </span>
      )}
    </div>
  </div>
);
