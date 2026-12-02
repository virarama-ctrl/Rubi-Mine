import React, { useId } from 'react';
import { CrystalColor, GemMaterialId, GemShapeId } from '../game/types';

export interface CrystalTheme {
  hex: string;
  glow: string;
  light: string;
  dark: string;
  symbol: string;
  label: string;
}

export const CRYSTAL_THEMES: Record<CrystalColor, CrystalTheme> = {
  ruby: {
    hex: '#E11D48',
    glow: 'rgba(225, 29, 72, 0.55)',
    light: '#FDA4AF',
    dark: '#881337',
    symbol: '◆',
    label: 'Ruby',
  },
  emerald: {
    hex: '#10B981',
    glow: 'rgba(16, 185, 129, 0.55)',
    light: '#6EE7B7',
    dark: '#064E3B',
    symbol: '▲',
    label: 'Emerald',
  },
  amethyst: {
    hex: '#8B5CF6',
    glow: 'rgba(139, 92, 246, 0.55)',
    light: '#C4B5FD',
    dark: '#4C1D95',
    symbol: '●',
    label: 'Amethyst',
  },
  gold: {
    hex: '#F59E0B',
    glow: 'rgba(245, 158, 11, 0.55)',
    light: '#FDE68A',
    dark: '#78350F',
    symbol: '★',
    label: 'Gold',
  },
  sapphire: {
    hex: '#38BDF8',
    glow: 'rgba(56, 189, 248, 0.55)',
    light: '#BAE6FD',
    dark: '#0C4A6E',
    symbol: '■',
    label: 'Sapphire',
  },
  amber: {
    hex: '#FB923C',
    glow: 'rgba(251, 146, 60, 0.55)',
    light: '#FED7AA',
    dark: '#7C2D12',
    symbol: '✦',
    label: 'Amber',
  },
  rose: {
    hex: '#EC4899',
    glow: 'rgba(236, 72, 153, 0.55)',
    light: '#FBCFE8',
    dark: '#831843',
    symbol: '❖',
    label: 'Rose',
  },
  cyan: {
    hex: '#22D3EE',
    glow: 'rgba(34, 211, 238, 0.55)',
    light: '#A5F3FC',
    dark: '#164E63',
    symbol: '◈',
    label: 'Cyan',
  },
};

interface ShapeGeometry {
  outerPath: string;
  innerTable: string;
  topHighlight: string;
  bottomShade: string;
  facets: Array<[number, number, number, number]>;
  symbolY: number;
}

const SHAPE_GEOMETRIES: Record<GemShapeId, ShapeGeometry> = {
  // Classic step-cut beveled octagon
  emerald_cut: {
    outerPath: 'M20 5 L44 5 L58 19 L58 45 L44 59 L20 59 L6 45 L6 19 Z',
    innerTable: 'M23 14 L41 14 L49 22 L49 42 L41 50 L23 50 L15 42 L15 22 Z',
    topHighlight: 'M20 5 L44 5 L41 14 L23 14 Z',
    bottomShade: 'M23 50 L41 50 L44 59 L20 59 Z',
    facets: [
      [20, 5, 23, 14],
      [44, 5, 41, 14],
      [58, 19, 49, 22],
      [58, 45, 49, 42],
      [6, 19, 15, 22],
      [6, 45, 15, 42],
    ],
    symbolY: 37,
  },
  // Sharp glacial kite diamond
  ice_diamond: {
    outerPath: 'M32 3 L56 26 L32 61 L8 26 Z',
    innerTable: 'M32 13 L45 27 L32 49 L19 27 Z',
    topHighlight: 'M32 3 L56 26 L45 27 L32 13 Z',
    bottomShade: 'M19 27 L32 49 L32 61 L8 26 Z',
    facets: [
      [32, 3, 32, 13],
      [56, 26, 45, 27],
      [8, 26, 19, 27],
      [32, 49, 32, 61],
    ],
    symbolY: 35,
  },
  // Bold volcanic hexagon with forged ribs
  magma_hex: {
    outerPath: 'M32 4 L55 17 L55 47 L32 60 L9 47 L9 17 Z',
    innerTable: 'M32 14 L45 22 L45 42 L32 50 L19 42 L19 22 Z',
    topHighlight: 'M32 4 L55 17 L45 22 L32 14 L19 22 L9 17 Z',
    bottomShade: 'M19 42 L32 50 L45 42 L55 47 L32 60 L9 47 Z',
    facets: [
      [32, 4, 32, 14],
      [55, 17, 45, 22],
      [55, 47, 45, 42],
      [32, 50, 32, 60],
      [9, 47, 19, 42],
      [9, 17, 19, 22],
    ],
    symbolY: 37,
  },
  // Fluid pear / ocean teardrop gem
  sapphire_drop: {
    outerPath: 'M32 4 C42 18 55 29 55 41 C55 53 45 60 32 60 C19 60 9 53 9 41 C9 29 22 18 32 4 Z',
    innerTable: 'M32 16 C39 25 46 33 46 41 C46 48 40 52 32 52 C24 52 18 48 18 41 C18 33 25 25 32 16 Z',
    topHighlight: 'M32 7 C38 16 44 23 47 30 C41 25 36 22 32 17 C28 22 23 25 17 30 C20 23 26 16 32 7 Z',
    bottomShade: 'M18 44 C22 50 27 52 32 52 C37 52 42 50 46 44 C45 54 39 59 32 59 C25 59 19 54 18 44 Z',
    facets: [
      [32, 4, 32, 16],
      [48, 34, 44, 38],
      [16, 34, 20, 38],
    ],
    symbolY: 42,
  },
  // Sculpted desert sandstone pyramid gem
  desert_pyramid: {
    outerPath: 'M32 5 L58 51 L48 58 L16 58 L6 51 Z',
    innerTable: 'M32 19 L46 46 L18 46 Z',
    topHighlight: 'M32 5 L58 51 L46 46 L32 19 Z',
    bottomShade: 'M18 46 L46 46 L48 58 L16 58 Z',
    facets: [
      [32, 5, 32, 19],
      [58, 51, 46, 46],
      [6, 51, 18, 46],
      [48, 58, 46, 46],
      [16, 58, 18, 46],
    ],
    symbolY: 43,
  },
  // Ancient carved temple shield seal
  temple_carved: {
    outerPath: 'M14 7 L50 7 L56 17 L52 43 L32 60 L12 43 L8 17 Z',
    innerTable: 'M19 15 L45 15 L48 22 L44 39 L32 50 L20 39 L16 22 Z',
    topHighlight: 'M14 7 L50 7 L45 15 L19 15 Z',
    bottomShade: 'M20 39 L32 50 L44 39 L52 43 L32 60 L12 43 Z',
    facets: [
      [14, 7, 19, 15],
      [50, 7, 45, 15],
      [56, 17, 48, 22],
      [8, 17, 16, 22],
      [32, 50, 32, 60],
    ],
    symbolY: 36,
  },
  // Sleek asymmetric obsidian crystal shard
  obsidian_shard: {
    outerPath: 'M36 3 L55 21 L47 56 L28 61 L9 43 L16 14 Z',
    innerTable: 'M35 14 L46 25 L41 47 L29 51 L18 39 L23 21 Z',
    topHighlight: 'M36 3 L55 21 L46 25 L35 14 L23 21 L16 14 Z',
    bottomShade: 'M18 39 L29 51 L41 47 L47 56 L28 61 L9 43 Z',
    facets: [
      [36, 3, 35, 14],
      [55, 21, 46, 25],
      [47, 56, 41, 47],
      [28, 61, 29, 51],
      [9, 43, 18, 39],
      [16, 14, 23, 21],
    ],
    symbolY: 37,
  },
  // Royal palace cushion-crown jewel
  royal_crown: {
    outerPath: 'M12 18 L22 7 L32 14 L42 7 L52 18 L57 42 L44 58 L20 58 L7 42 Z',
    innerTable: 'M18 22 L46 22 L48 40 L39 49 L25 49 L16 40 Z',
    topHighlight: 'M12 18 L22 7 L32 14 L42 7 L52 18 L46 22 L18 22 Z',
    bottomShade: 'M16 40 L25 49 L39 49 L48 40 L57 42 L44 58 L20 58 L7 42 Z',
    facets: [
      [22, 7, 24, 22],
      [42, 7, 40, 22],
      [57, 42, 48, 40],
      [7, 42, 16, 40],
    ],
    symbolY: 40,
  },
  // Celestial 8-point star prism
  star_prism: {
    outerPath: 'M32 3 L41 18 L59 22 L47 35 L51 54 L32 47 L13 54 L17 35 L5 22 L23 18 Z',
    innerTable: 'M32 15 L44 26 L40 43 L24 43 L20 26 Z',
    topHighlight: 'M32 3 L41 18 L32 15 L23 18 Z',
    bottomShade: 'M24 43 L40 43 L51 54 L32 47 L13 54 Z',
    facets: [
      [32, 3, 32, 15],
      [59, 22, 44, 26],
      [5, 22, 20, 26],
      [51, 54, 40, 43],
      [13, 54, 24, 43],
    ],
    symbolY: 37,
  },
  // Organic marquise botanical leaf jewel
  botanical_leaf: {
    outerPath: 'M32 4 C48 12 57 25 57 34 C57 47 45 57 32 60 C19 57 7 47 7 34 C7 25 16 12 32 4 Z',
    innerTable: 'M32 14 C42 20 47 28 47 34 C47 43 40 49 32 51 C24 49 17 43 17 34 C17 28 22 20 32 14 Z',
    topHighlight: 'M32 5 C43 11 51 20 53 28 C46 22 39 18 32 14 C25 18 18 22 11 28 C13 20 21 11 32 5 Z',
    bottomShade: 'M17 38 C20 46 26 50 32 51 C38 50 44 46 47 38 C46 49 39 57 32 60 C25 57 18 49 17 38 Z',
    facets: [
      [32, 4, 32, 14],
      [32, 51, 32, 60],
      [7, 34, 17, 34],
      [57, 34, 47, 34],
    ],
    symbolY: 37,
  },
};

function getMaterialSpec(material: GemMaterialId) {
  switch (material) {
    case 'frosted_ice':
      return {
        rimStroke: '#E0F2FE',
        highlightOpacity: 0.48,
        facetOpacity: 0.62,
        innerFill: 'rgba(224, 242, 254, 0.22)',
        sheen: '#FFFFFF',
      };
    case 'molten_core':
      return {
        rimStroke: '#FDBA74',
        highlightOpacity: 0.34,
        facetOpacity: 0.5,
        innerFill: 'rgba(251, 146, 60, 0.24)',
        sheen: '#FEF08A',
      };
    case 'liquid_glass':
      return {
        rimStroke: '#BAE6FD',
        highlightOpacity: 0.52,
        facetOpacity: 0.4,
        innerFill: 'rgba(255, 255, 255, 0.16)',
        sheen: '#FFFFFF',
      };
    case 'burnished_amber':
      return {
        rimStroke: '#FDE68A',
        highlightOpacity: 0.38,
        facetOpacity: 0.46,
        innerFill: 'rgba(251, 191, 36, 0.18)',
        sheen: '#FEF3C7',
      };
    case 'carved_relic':
      return {
        rimStroke: '#E7D5B8',
        highlightOpacity: 0.26,
        facetOpacity: 0.55,
        innerFill: 'rgba(15, 23, 42, 0.16)',
        sheen: '#FDE68A',
      };
    case 'obsidian_sheen':
      return {
        rimStroke: '#DDD6FE',
        highlightOpacity: 0.3,
        facetOpacity: 0.48,
        innerFill: 'rgba(15, 23, 42, 0.28)',
        sheen: '#E9D5FF',
      };
    case 'royal_foil':
      return {
        rimStroke: '#FDE047',
        highlightOpacity: 0.44,
        facetOpacity: 0.58,
        innerFill: 'rgba(254, 240, 138, 0.18)',
        sheen: '#FFFFFF',
      };
    case 'crystalline':
    default:
      return {
        rimStroke: '#FFFFFF',
        highlightOpacity: 0.36,
        facetOpacity: 0.46,
        innerFill: 'rgba(255, 255, 255, 0.12)',
        sheen: '#FFFFFF',
      };
  }
}

export const CrystalGemSvg: React.FC<{
  color: CrystalColor;
  connected?: boolean;
  sequenceOrder?: number;
  sizeClass?: string;
  shape?: GemShapeId;
  material?: GemMaterialId;
  lockState?: 'spiral_frozen' | 'chain_locked' | 'crystal_caged' | null;
  cageSealsRemaining?: number;
}> = ({
  color,
  connected = false,
  sequenceOrder,
  sizeClass = 'w-4/5 h-4/5',
  shape = 'emerald_cut',
  material = 'crystalline',
  lockState = null,
  cageSealsRemaining = 0,
}) => {
  const uid = useId().replace(/:/g, '');
  const theme = CRYSTAL_THEMES[color];
  const geom = SHAPE_GEOMETRIES[shape] ?? SHAPE_GEOMETRIES.emerald_cut;
  const mat = getMaterialSpec(material);

  const gradId = `gem-grad-${uid}`;
  const coreId = `gem-core-${uid}`;
  const iceId = `gem-ice-${uid}`;

  return (
    <div className={`relative flex items-center justify-center ${sizeClass} pointer-events-none select-none`}>
      <svg
        viewBox="0 0 64 64"
        className="w-full h-full transition-transform duration-150"
        style={{
          filter:
            lockState === 'spiral_frozen'
              ? 'drop-shadow(0 0 8px rgba(125, 211, 252, 0.65))'
              : lockState === 'chain_locked'
              ? 'drop-shadow(0 2px 5px rgba(15, 23, 42, 0.8))'
              : connected
              ? `drop-shadow(0 0 9px ${theme.glow})`
              : `drop-shadow(0 2px 4px ${theme.glow})`,
          transform: connected ? 'scale(1.06)' : 'scale(1)',
        }}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={theme.light} />
            <stop offset="46%" stopColor={theme.hex} />
            <stop offset="100%" stopColor={theme.dark} />
          </linearGradient>
          <radialGradient id={coreId} cx="35%" cy="30%" r="65%">
            <stop offset="0%" stopColor={mat.sheen} stopOpacity="0.45" />
            <stop offset="55%" stopColor={theme.hex} stopOpacity="0.1" />
            <stop offset="100%" stopColor={theme.dark} stopOpacity="0.35" />
          </radialGradient>
          <linearGradient id={iceId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#E0F2FE" stopOpacity="0.46" />
            <stop offset="50%" stopColor="#7DD3FC" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#0284C7" stopOpacity="0.38" />
          </linearGradient>
        </defs>

        {/* Grounded 3D drop bevel */}
        <path d={geom.outerPath} transform="translate(0 1.8)" fill="rgba(0,0,0,0.42)" />

        {/* Primary faceted gem body */}
        <path
          d={geom.outerPath}
          fill={`url(#${gradId})`}
          stroke={connected ? '#FFFFFF' : mat.rimStroke}
          strokeWidth={connected ? '2.4' : material === 'royal_foil' ? '2.1' : '1.5'}
          strokeLinejoin="round"
        />

        {/* Material luminous core sheen */}
        <path d={geom.outerPath} fill={`url(#${coreId})`} />

        {/* Bottom 3D depth shadow */}
        <path d={geom.bottomShade} fill="rgba(0,0,0,0.34)" />

        {/* Top beveled specular highlight */}
        <path d={geom.topHighlight} fill={mat.sheen} fillOpacity={mat.highlightOpacity} />

        {/* Inner crown table */}
        <path
          d={geom.innerTable}
          fill={mat.innerFill}
          stroke="rgba(255,255,255,0.48)"
          strokeWidth="1.1"
          strokeLinejoin="round"
        />

        {/* Facet ridge lines */}
        {geom.facets.map(([x1, y1, x2, y2], idx) => (
          <line
            key={idx}
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            stroke="rgba(255,255,255,0.65)"
            strokeOpacity={mat.facetOpacity}
            strokeWidth="1.05"
          />
        ))}

        {/* Material-specific micro accent */}
        {material === 'molten_core' && (
          <path
            d="M24 44 L31 35 L39 43"
            fill="none"
            stroke="#FEF08A"
            strokeOpacity="0.55"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
        )}
        {material === 'frosted_ice' && (
          <path
            d="M21 20 L26 24 M43 20 L38 24"
            stroke="#FFFFFF"
            strokeOpacity="0.7"
            strokeWidth="1.1"
            strokeLinecap="round"
          />
        )}
        {material === 'liquid_glass' && (
          <ellipse cx="26" cy="22" rx="5.5" ry="2.6" transform="rotate(-24 26 22)" fill="#FFFFFF" fillOpacity="0.5" />
        )}

        {/* Accessibility symbol or sequence order */}
        <text
          x="32"
          y={geom.symbolY}
          textAnchor="middle"
          fill="#FFFFFF"
          fontSize={sequenceOrder ? '18' : '13'}
          fontWeight="800"
          style={{ textShadow: '0 1px 3px rgba(0,0,0,0.85)' }}
        >
          {sequenceOrder ? sequenceOrder : theme.symbol}
        </text>

        {/* SPIRAL FROZEN GEM ICE ENCASEMENT OVERLAY */}
        {lockState === 'spiral_frozen' && (
          <g>
            <polygon
              points="7,12 24,4 54,8 60,26 55,55 34,61 9,54 4,29"
              fill={`url(#${iceId})`}
              stroke="#E0F2FE"
              strokeWidth="2.1"
              strokeLinejoin="round"
            />
            {/* Ice fracture lines */}
            <path
              d="M12 16 L24 26 L18 42 M52 14 L41 25 L48 44 M24 26 L41 25"
              fill="none"
              stroke="#FFFFFF"
              strokeOpacity="0.85"
              strokeWidth="1.4"
              strokeLinecap="round"
            />
            {/* Glacial corner shards */}
            <polygon points="10,13 21,9 15,21" fill="#FFFFFF" fillOpacity="0.5" />
            <polygon points="52,48 43,54 50,39" fill="#BAE6FD" fillOpacity="0.55" />
          </g>
        )}

        {/* CHAIN LOCK METALLIC CHAINS OVERLAY */}
        {lockState === 'chain_locked' && (
          <g>
            {/* Diagonal crossed forged steel chains */}
            <g stroke="#1E293B" strokeWidth="6.2" strokeLinecap="round">
              <line x1="7" y1="11" x2="57" y2="53" />
              <line x1="57" y1="11" x2="7" y2="53" />
            </g>
            <g
              stroke="#CBD5E1"
              strokeWidth="3.4"
              strokeDasharray="6 4"
              strokeLinecap="round"
            >
              <line x1="7" y1="11" x2="57" y2="53" />
              <line x1="57" y1="11" x2="7" y2="53" />
            </g>
            <g
              stroke="#F8FAFC"
              strokeWidth="1.1"
              strokeDasharray="4 6"
              strokeLinecap="round"
            >
              <line x1="7" y1="10" x2="57" y2="52" />
              <line x1="57" y1="10" x2="7" y2="52" />
            </g>
            {/* Central riveted lock clasp */}
            <rect
              x="23"
              y="24"
              width="18"
              height="16"
              rx="4"
              fill="#334155"
              stroke="#E2E8F0"
              strokeWidth="1.8"
            />
            <circle cx="32" cy="31" r="2.6" fill="#F59E0B" />
            <rect x="30.8" y="32.5" width="2.4" height="4.2" rx="1" fill="#F59E0B" />
          </g>
        )}

        {/* CRYSTAL CAGE MULTI-SEAL OVERLAY */}
        {lockState === 'crystal_caged' && (
          <g>
            <rect
              x="6"
              y="6"
              width="52"
              height="52"
              rx="10"
              fill="rgba(167, 139, 250, 0.18)"
              stroke="#DDD6FE"
              strokeWidth="2.2"
            />
            <line x1="20" y1="7" x2="20" y2="57" stroke="#E9D5FF" strokeWidth="2.4" strokeOpacity="0.82" />
            <line x1="44" y1="7" x2="44" y2="57" stroke="#E9D5FF" strokeWidth="2.4" strokeOpacity="0.82" />
            <line x1="7" y1="22" x2="57" y2="22" stroke="#C4B5FD" strokeWidth="1.8" strokeOpacity="0.7" />
            <line x1="7" y1="42" x2="57" y2="42" stroke="#C4B5FD" strokeWidth="1.8" strokeOpacity="0.7" />
            {cageSealsRemaining > 0 && (
              <g>
                <circle cx="49" cy="15" r="9" fill="#4C1D95" stroke="#FDE047" strokeWidth="1.8" />
                <text
                  x="49"
                  y="19"
                  textAnchor="middle"
                  fill="#FEF08A"
                  fontSize="11"
                  fontWeight="900"
                >
                  {cageSealsRemaining}
                </text>
              </g>
            )}
          </g>
        )}
      </svg>
    </div>
  );
};
