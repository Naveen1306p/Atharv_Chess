import React from 'react';
import { Color, PieceSymbol } from 'chess.js';
import { PieceStyle2D } from '../../types/chess';

interface Piece2DProps {
  type: PieceSymbol;
  color: Color;
  style?: PieceStyle2D;
}

export const Piece2D: React.FC<Piece2DProps> = ({ type, color, style = 'classic' }) => {
  const isWhite = color === 'w';

  const palettes: Record<PieceStyle2D, { fill: string; stroke: string; accent: string; shadow: string }> = {
    classic: isWhite
      ? { fill: '#fbf4e6', stroke: '#2c1e12', accent: '#e0c597', shadow: 'rgba(0,0,0,0.32)' }
      : { fill: '#2a1d15', stroke: '#0c0805', accent: '#c9a063', shadow: 'rgba(0,0,0,0.45)' },
    royal: isWhite
      ? { fill: '#fff8e7', stroke: '#8c6918', accent: '#f3c65f', shadow: 'rgba(0,0,0,0.35)' }
      : { fill: '#3d1020', stroke: '#d4af37', accent: '#f0b8c5', shadow: 'rgba(0,0,0,0.45)' },
    modern: isWhite
      ? { fill: '#f8fafc', stroke: '#334155', accent: '#cbd5e1', shadow: 'rgba(0,0,0,0.28)' }
      : { fill: '#1e293b', stroke: '#0f172a', accent: '#64748b', shadow: 'rgba(0,0,0,0.42)' },
    neo: isWhite
      ? { fill: '#cffafe', stroke: '#0891b2', accent: '#22d3ee', shadow: 'rgba(34,211,238,0.45)' }
      : { fill: '#3b0764', stroke: '#e879f9', accent: '#c084fc', shadow: 'rgba(232,121,249,0.45)' },
  };

  const p = palettes[style];

  const renderGlyph = () => {
    switch (type) {
      case 'p':
        return (
          <g>
            <circle cx="50" cy="30" r="12" fill={p.fill} stroke={p.stroke} strokeWidth="3.2" />
            <path d="M36 52 C36 42, 64 42, 64 52 L60 66 L40 66 Z" fill={p.fill} stroke={p.stroke} strokeWidth="3.2" strokeLinejoin="round" />
            <path d="M26 82 C26 70, 74 70, 74 82 L76 86 L24 86 Z" fill={p.fill} stroke={p.stroke} strokeWidth="3.2" strokeLinejoin="round" />
            <line x1="36" y1="67" x2="64" y2="67" stroke={p.accent} strokeWidth="3" strokeLinecap="round" />
          </g>
        );
      case 'r':
        return (
          <g>
            <path
              d="M27 20 L37 20 L37 29 L45 29 L45 20 L55 20 L55 29 L63 29 L63 20 L73 20 L73 36 L66 42 L68 70 L76 80 L76 86 L24 86 L24 80 L32 70 L34 42 L27 36 Z"
              fill={p.fill}
              stroke={p.stroke}
              strokeWidth="3.2"
              strokeLinejoin="round"
            />
            <line x1="34" y1="42" x2="66" y2="42" stroke={p.accent} strokeWidth="3" />
            <line x1="32" y1="70" x2="68" y2="70" stroke={p.accent} strokeWidth="3" />
          </g>
        );
      case 'n':
        return (
          <g>
            <path
              d="M26 86 L26 79 C32 68, 34 56, 30 46 C26 37, 29 25, 42 20 L48 14 L54 22 C66 24, 74 34, 72 48 C70 57, 62 63, 56 64 C54 68, 57 74, 74 79 L74 86 Z"
              fill={p.fill}
              stroke={p.stroke}
              strokeWidth="3.2"
              strokeLinejoin="round"
            />
            <path d="M40 36 C44 33, 50 32, 54 36" fill="none" stroke={p.stroke} strokeWidth="2.8" strokeLinecap="round" />
            <circle cx="43" cy="34" r="2.6" fill={p.stroke} />
            <path d="M46 18 C57 25, 62 39, 59 54" fill="none" stroke={p.accent} strokeWidth="2.8" strokeLinecap="round" />
          </g>
        );
      case 'b':
        return (
          <g>
            <circle cx="50" cy="18" r="5.5" fill={p.fill} stroke={p.stroke} strokeWidth="3" />
            <path
              d="M50 24 C66 34, 70 52, 60 66 L68 76 L76 81 L76 86 L24 86 L24 81 L32 76 L40 66 C30 52, 34 34, 50 24 Z"
              fill={p.fill}
              stroke={p.stroke}
              strokeWidth="3.2"
              strokeLinejoin="round"
            />
            <line x1="41" y1="53" x2="59" y2="53" stroke={p.accent} strokeWidth="3.2" strokeLinecap="round" />
            <line x1="50" y1="44" x2="50" y2="62" stroke={p.accent} strokeWidth="3.2" strokeLinecap="round" />
            <line x1="36" y1="71" x2="64" y2="71" stroke={p.stroke} strokeWidth="2.6" />
          </g>
        );
      case 'q':
        return (
          <g>
            <path
              d="M22 30 L33 56 L38 24 L50 52 L62 24 L67 56 L78 30 L70 71 L76 81 L76 86 L24 86 L24 81 L30 71 Z"
              fill={p.fill}
              stroke={p.stroke}
              strokeWidth="3.2"
              strokeLinejoin="round"
            />
            <circle cx="20" cy="27" r="4.8" fill={p.accent} stroke={p.stroke} strokeWidth="2.6" />
            <circle cx="38" cy="20" r="4.8" fill={p.accent} stroke={p.stroke} strokeWidth="2.6" />
            <circle cx="62" cy="20" r="4.8" fill={p.accent} stroke={p.stroke} strokeWidth="2.6" />
            <circle cx="80" cy="27" r="4.8" fill={p.accent} stroke={p.stroke} strokeWidth="2.6" />
            <circle cx="50" cy="18" r="5" fill={p.accent} stroke={p.stroke} strokeWidth="2.6" />
            <line x1="30" y1="71" x2="70" y2="71" stroke={p.accent} strokeWidth="3.2" />
          </g>
        );
      case 'k':
        return (
          <g>
            <line x1="50" y1="10" x2="50" y2="28" stroke={p.stroke} strokeWidth="5.2" strokeLinecap="round" />
            <line x1="41" y1="18" x2="59" y2="18" stroke={p.stroke} strokeWidth="5.2" strokeLinecap="round" />
            <path
              d="M50 30 C32 25, 22 40, 29 58 L32 70 L24 81 L24 86 L76 86 L76 81 L68 70 L71 58 C78 40, 68 25, 50 30 Z"
              fill={p.fill}
              stroke={p.stroke}
              strokeWidth="3.2"
              strokeLinejoin="round"
            />
            <line x1="50" y1="30" x2="50" y2="69" stroke={p.accent} strokeWidth="3" />
            <line x1="31" y1="70" x2="69" y2="70" stroke={p.accent} strokeWidth="3.2" />
          </g>
        );
    }
  };

  return (
    <svg
      viewBox="0 0 100 100"
      width="100%"
      height="100%"
      style={{ filter: `drop-shadow(0 4px 5px ${p.shadow})`, pointerEvents: 'none' }}
      aria-label={`${color === 'w' ? 'White' : 'Black'} ${type}`}
    >
      {renderGlyph()}
    </svg>
  );
};
