import React, { useMemo } from 'react';
import {
  BiomeArchetype,
  ChapterThemeConfig,
  ObstacleVisualStyle,
} from '../game/types';

/**
 * Layered atmospheric SVG landscape silhouettes matching each chapter's biome archetype.
 * Crafted to provide rich fantasy depth without overwhelming the puzzle grid.
 */
function renderArchetypeSilhouette(archetype: BiomeArchetype, accent: string, glow: string) {
  switch (archetype) {
    case 'forest':
    case 'garden':
      return (
        <g opacity="0.34">
          <path d="M0 780 Q240 690 480 755 T960 725 L1200 760 L1200 900 L0 900 Z" fill={accent} opacity="0.25" />
          <path d="M60 900 L110 730 L160 900 M140 900 L205 680 L270 900 M920 900 L985 690 L1050 900 M1030 900 L1095 735 L1160 900" fill={accent} opacity="0.45" />
          <polygon points="180,0 320,0 540,900 340,900" fill={glow} opacity="0.16" />
          <polygon points="740,0 860,0 1040,900 880,900" fill={glow} opacity="0.12" />
        </g>
      );

    case 'glacier':
    case 'diamond':
      return (
        <g opacity="0.38">
          <path d="M0 150 Q300 60 600 170 T1200 110 L1200 220 Q900 280 600 210 T0 240 Z" fill={glow} opacity="0.24" />
          <polygon points="0,900 170,620 340,900" fill={accent} opacity="0.38" />
          <polygon points="220,900 440,560 660,900" fill={accent} opacity="0.25" />
          <polygon points="620,900 860,590 1090,900" fill={accent} opacity="0.32" />
          <polygon points="880,900 1060,640 1200,900" fill={accent} opacity="0.44" />
        </g>
      );

    case 'volcano':
    case 'dragon':
    case 'foundry':
      return (
        <g opacity="0.4">
          <path d="M0 900 L180 660 L320 680 L480 810 L720 800 L910 640 L1050 665 L1200 900 Z" fill={accent} opacity="0.32" />
          <path d="M190 670 Q240 760 220 900 M920 650 Q880 770 940 900" fill="none" stroke={accent} strokeWidth="5" opacity="0.6" />
          <ellipse cx="600" cy="895" rx="460" ry="65" fill={glow} opacity="0.32" />
        </g>
      );

    case 'ocean':
      return (
        <g opacity="0.36">
          <polygon points="240,0 410,0 590,900 350,900" fill={glow} opacity="0.18" />
          <polygon points="680,0 820,0 960,900 760,900" fill={glow} opacity="0.14" />
          <path d="M0 800 Q260 740 520 810 T1200 785 L1200 900 L0 900 Z" fill={accent} opacity="0.32" />
          <path d="M120 900 Q110 780 155 750 Q165 810 190 770 Q210 830 200 900 Z" fill={accent} opacity="0.48" />
          <path d="M980 900 Q990 770 1040 740 Q1050 815 1085 785 Q1100 845 1090 900 Z" fill={accent} opacity="0.45" />
        </g>
      );

    case 'desert':
      return (
        <g opacity="0.38">
          <polygon points="110,770 280,580 450,770" fill={accent} opacity="0.36" />
          <polygon points="780,780 930,615 1080,780" fill={accent} opacity="0.3" />
          <path d="M0 780 Q320 700 640 785 T1200 760 L1200 900 L0 900 Z" fill={accent} opacity="0.42" />
          <circle cx="930" cy="180" r="78" fill={accent} opacity="0.16" />
        </g>
      );

    case 'temple':
    case 'ruins':
    case 'palace':
      return (
        <g opacity="0.34">
          <rect x="75" y="240" width="44" height="660" rx="4" fill={accent} opacity="0.35" />
          <rect x="65" y="220" width="64" height="26" rx="4" fill={accent} opacity="0.42" />
          <rect x="1080" y="240" width="44" height="660" rx="4" fill={accent} opacity="0.35" />
          <rect x="1070" y="220" width="64" height="26" rx="4" fill={accent} opacity="0.42" />
          <path d="M360 900 L360 540 A240 240 0 0 1 840 540 L840 900 Z" fill="none" stroke={accent} strokeWidth="8" opacity="0.22" />
        </g>
      );

    case 'sky':
    case 'cyber':
      return (
        <g opacity="0.36">
          <path d="M80 650 Q210 615 320 655 L240 740 L145 725 Z" fill={accent} opacity="0.4" />
          <path d="M860 600 Q1000 560 1120 610 L1035 710 L930 690 Z" fill={accent} opacity="0.38" />
          <path d="M0 820 Q200 760 400 810 T850 790 T1200 830 L1200 900 L0 900 Z" fill={glow} opacity="0.25" />
        </g>
      );

    case 'valley':
    case 'cavern':
    case 'shadow':
    case 'obsidian':
      return (
        <g opacity="0.38">
          <polygon points="30,900 85,540 165,900" fill={accent} opacity="0.4" />
          <polygon points="120,900 185,630 260,900" fill={accent} opacity="0.24" />
          <polygon points="940,900 1015,590 1095,900" fill={accent} opacity="0.24" />
          <polygon points="1035,900 1110,510 1185,900" fill={accent} opacity="0.42" />
          <polygon points="180,0 235,140 290,0" fill={accent} opacity="0.28" />
          <polygon points="880,0 945,155 1010,0" fill={accent} opacity="0.28" />
        </g>
      );

    case 'cosmos':
    case 'apex':
    default:
      return (
        <g opacity="0.42">
          <ellipse cx="600" cy="450" rx="520" ry="210" transform="rotate(-14 600 450)" fill="none" stroke={accent} strokeWidth="2.5" opacity="0.28" />
          <ellipse cx="600" cy="450" rx="390" ry="150" transform="rotate(11 600 450)" fill="none" stroke={accent} strokeWidth="2" opacity="0.2" />
          <circle cx="190" cy="210" r="3" fill="#FFFFFF" opacity="0.6" />
          <circle cx="310" cy="140" r="2.2" fill={accent} opacity="0.7" />
          <circle cx="940" cy="175" r="3.2" fill="#FFFFFF" opacity="0.65" />
          <circle cx="1040" cy="280" r="2.5" fill={accent} opacity="0.7" />
          <polyline points="190,210 310,140 430,195" fill="none" stroke={accent} strokeWidth="1" opacity="0.3" />
          <polyline points="940,175 1040,280 975,355" fill="none" stroke={accent} strokeWidth="1" opacity="0.3" />
        </g>
      );
  }
}

/**
 * Full-screen chapter environment backdrop + subtle ambient floating particles.
 */
export const ChapterEnvironmentBackdrop: React.FC<{
  theme: ChapterThemeConfig;
}> = ({ theme }) => {
  const particles = useMemo(() => {
    const count = 14;
    const list: Array<{
      id: number;
      left: string;
      top: string;
      size: number;
      delay: string;
      duration: string;
      color: string;
    }> = [];
    for (let i = 0; i < count; i++) {
      const seed = (theme.chapterId * 37 + i * 73) % 100;
      const leftPct = 4 + ((seed * 13 + i * 29) % 92);
      const topPct = 6 + ((seed * 19 + i * 17) % 86);
      const size = 3 + ((i + theme.chapterId) % 5);
      const dur = 6 + ((i * 3 + theme.chapterId) % 7);
      const delay = -((i * 1.3) % dur);
      const color = theme.palette.particleColors[i % theme.palette.particleColors.length];
      list.push({
        id: i,
        left: `${leftPct}%`,
        top: `${topPct}%`,
        size,
        delay: `${delay.toFixed(1)}s`,
        duration: `${dur}s`,
        color,
      });
    }
    return list;
  }, [theme.chapterId, theme.palette.particleColors]);

  const fallDown =
    theme.particleStyle === 'snow' ||
    theme.particleStyle === 'petals' ||
    theme.particleStyle === 'dust';

  return (
    <div
      className="fixed inset-0 pointer-events-none overflow-hidden z-0"
      aria-hidden="true"
      style={{
        background: `linear-gradient(168deg, ${theme.palette.bgDeep} 0%, ${theme.palette.bgMid} 52%, ${theme.palette.bgHorizon} 100%)`,
      }}
    >
      {/* Subtle radial world lighting */}
      <div
        className="absolute inset-0"
        style={{
          background: `radial-gradient(circle at 50% 18%, ${theme.palette.ambientGlow} 0%, transparent 56%), radial-gradient(circle at 18% 82%, ${theme.palette.accent}22 0%, transparent 48%)`,
        }}
      />

      {/* World scenic SVG silhouette */}
      <svg
        viewBox="0 0 1200 900"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 w-full h-full"
      >
        {renderArchetypeSilhouette(
          theme.archetype,
          theme.palette.accent,
          theme.palette.ambientGlow
        )}
      </svg>

      {/* Lightweight GPU-only ambient atmosphere particles */}
      {particles.map((p) => (
        <span
          key={p.id}
          className={fallDown ? 'chapter-particle-fall' : 'chapter-particle-rise'}
          style={{
            position: 'absolute',
            left: p.left,
            top: p.top,
            width: `${p.size}px`,
            height: `${p.size}px`,
            borderRadius: theme.particleStyle === 'runes' || theme.particleStyle === 'sparks' ? '2px' : '9999px',
            backgroundColor: p.color,
            opacity: 0.45,
            boxShadow: `0 0 ${p.size * 2}px ${p.color}`,
            animationDuration: p.duration,
            animationDelay: p.delay,
          }}
        />
      ))}
    </div>
  );
};

/**
 * Chapter-themed solid obstacle tile replacing uniform gray blocks across all 100 chapters.
 */
export const ThemedObstacleTile: React.FC<{
  styleId: ObstacleVisualStyle;
  primaryColor: string;
  edgeColor: string;
}> = ({ styleId, primaryColor, edgeColor }) => {
  switch (styleId) {
    case 'glacier_block':
      return (
        <svg viewBox="0 0 40 40" className="w-[84%] h-[84%]" aria-hidden="true">
          <polygon points="5,9 18,4 35,8 37,26 30,36 10,35 4,24" fill={primaryColor} stroke={edgeColor} strokeWidth="1.6" />
          <polygon points="8,11 19,7 31,10 24,20 12,18" fill="#BAE6FD" fillOpacity="0.34" />
          <path d="M12 24 L20 20 L29 27" stroke="#E0F2FE" strokeWidth="1.2" fill="none" opacity="0.7" />
        </svg>
      );
    case 'basalt_crag':
      return (
        <svg viewBox="0 0 40 40" className="w-[84%] h-[84%]" aria-hidden="true">
          <polygon points="6,12 16,5 32,7 36,22 29,35 11,35 4,23" fill={primaryColor} stroke={edgeColor} strokeWidth="1.6" />
          <path d="M12 14 L20 21 L29 16 M20 21 L18 31" stroke="#F97316" strokeWidth="1.6" fill="none" strokeLinecap="round" opacity="0.82" />
        </svg>
      );
    case 'coral_reef':
      return (
        <svg viewBox="0 0 40 40" className="w-[84%] h-[84%]" aria-hidden="true">
          <rect x="5" y="5" width="30" height="30" rx="8" fill={primaryColor} stroke={edgeColor} strokeWidth="1.4" />
          <path d="M12 31 Q13 18 18 14 Q19 22 23 15 Q26 22 29 18 Q30 27 27 31 Z" fill="#0EA5E9" fillOpacity="0.48" stroke="#7DD3FC" strokeWidth="1.1" />
        </svg>
      );
    case 'sandstone_pillar':
      return (
        <svg viewBox="0 0 40 40" className="w-[84%] h-[84%]" aria-hidden="true">
          <rect x="5" y="5" width="30" height="30" rx="5" fill={primaryColor} stroke={edgeColor} strokeWidth="1.5" />
          <rect x="10" y="10" width="20" height="20" rx="2" fill="none" stroke="#FCD34D" strokeOpacity="0.55" strokeWidth="1.1" />
          <polygon points="20,13 26,25 14,25" fill="#F59E0B" fillOpacity="0.42" />
        </svg>
      );
    case 'carved_monolith':
      return (
        <svg viewBox="0 0 40 40" className="w-[84%] h-[84%]" aria-hidden="true">
          <rect x="6" y="5" width="28" height="30" rx="4" fill={primaryColor} stroke={edgeColor} strokeWidth="1.4" />
          <line x1="13" y1="9" x2="13" y2="31" stroke="#E7D5B8" strokeOpacity="0.4" strokeWidth="1.6" />
          <line x1="20" y1="9" x2="20" y2="31" stroke="#E7D5B8" strokeOpacity="0.4" strokeWidth="1.6" />
          <line x1="27" y1="9" x2="27" y2="31" stroke="#E7D5B8" strokeOpacity="0.4" strokeWidth="1.6" />
        </svg>
      );
    case 'gilded_marble':
      return (
        <svg viewBox="0 0 40 40" className="w-[84%] h-[84%]" aria-hidden="true">
          <rect x="5" y="5" width="30" height="30" rx="6" fill={primaryColor} stroke={edgeColor} strokeWidth="1.5" />
          <polygon points="20,10 29,20 20,30 11,20" fill="none" stroke="#FDE68A" strokeWidth="1.3" opacity="0.7" />
        </svg>
      );
    case 'void_crystal':
      return (
        <svg viewBox="0 0 40 40" className="w-[84%] h-[84%]" aria-hidden="true">
          <polygon points="20,4 35,14 31,34 9,34 5,14" fill={primaryColor} stroke={edgeColor} strokeWidth="1.5" />
          <circle cx="15" cy="18" r="1.4" fill="#E0E7FF" />
          <circle cx="25" cy="23" r="1.1" fill="#C4B5FD" />
          <circle cx="22" cy="14" r="1" fill="#FFFFFF" />
        </svg>
      );
    case 'obsidian_spike':
      return (
        <svg viewBox="0 0 40 40" className="w-[84%] h-[84%]" aria-hidden="true">
          <polygon points="20,4 34,12 31,35 9,35 6,12" fill={primaryColor} stroke={edgeColor} strokeWidth="1.5" />
          <polygon points="20,4 34,12 20,21 6,12" fill="#FFFFFF" fillOpacity="0.1" />
        </svg>
      );
    case 'circuit_core':
      return (
        <svg viewBox="0 0 40 40" className="w-[84%] h-[84%]" aria-hidden="true">
          <rect x="5" y="5" width="30" height="30" rx="6" fill={primaryColor} stroke={edgeColor} strokeWidth="1.4" />
          <path d="M11 20 H16 L19 14 L22 26 L25 20 H29" stroke={edgeColor} strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'moss_stone':
    default:
      return (
        <svg viewBox="0 0 40 40" className="w-[84%] h-[84%]" aria-hidden="true">
          <polygon points="7,12 19,5 33,10 35,28 24,35 9,33 5,22" fill={primaryColor} stroke={edgeColor} strokeWidth="1.5" />
          <path d="M9 14 Q18 8 28 12 Q22 17 12 17 Z" fill="#34D399" fillOpacity="0.4" />
        </svg>
      );
  }
};

/**
 * Non-blocking scenic chapter entrance banner shown briefly when entering a chapter.
 */
export const ChapterEntranceBanner: React.FC<{
  theme: ChapterThemeConfig;
  chapterName: string;
  chapterLabel: string;
  visible: boolean;
}> = ({ theme, chapterName, chapterLabel, visible }) => {
  if (!visible) return null;

  return (
    <div
      className="fixed top-16 left-1/2 -translate-x-1/2 z-40 pointer-events-none chapter-entrance-banner"
      role="status"
      aria-live="polite"
    >
      <div
        className="px-5 py-2.5 rounded-2xl border shadow-2xl backdrop-blur-md text-center"
        style={{
          background: `linear-gradient(135deg, ${theme.palette.boardSurface}F2, ${theme.palette.bgMid}EB)`,
          borderColor: `${theme.palette.frameTrim}99`,
          boxShadow: `0 12px 32px rgba(0,0,0,0.55), 0 0 24px ${theme.palette.ambientGlow}`,
        }}
      >
        <p
          className="text-[10px] font-extrabold uppercase tracking-[0.24em]"
          style={{ color: theme.palette.accentSoft }}
        >
          {chapterLabel} {theme.chapterId}
        </p>
        <p className="text-base font-black text-white tracking-wide mt-0.5">
          {chapterName}
        </p>
      </div>
    </div>
  );
};
