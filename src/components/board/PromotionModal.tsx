import React from 'react';
import { Color, PieceSymbol } from 'chess.js';
import { PieceStyle2D } from '../../types/chess';
import { Piece2D } from '../pieces/Piece2D';

interface PromotionModalProps {
  color: Color;
  pieceStyle: PieceStyle2D;
  onSelect: (piece: PieceSymbol) => void;
  onCancel: () => void;
}

const OPTIONS: { type: PieceSymbol; label: string }[] = [
  { type: 'q', label: 'Queen' },
  { type: 'r', label: 'Rook' },
  { type: 'b', label: 'Bishop' },
  { type: 'n', label: 'Knight' },
];

export const PromotionModal: React.FC<PromotionModalProps> = ({ color, pieceStyle, onSelect, onCancel }) => {
  return (
    <div className="modal-backdrop" onClick={onCancel}>
      <div className="glass-panel modal-card" onClick={(e) => e.stopPropagation()}>
        <h3 className="display-title text-accent" style={{ fontSize: '1.35rem' }}>
          Pawn Promotion
        </h3>
        <p className="text-muted" style={{ fontSize: '0.9rem' }}>
          Choose your champion to crown on the final rank
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10 }}>
          {OPTIONS.map((opt) => (
            <button
              key={opt.type}
              className="btn"
              style={{ flexDirection: 'column', padding: '14px 8px', gap: 6 }}
              onClick={() => onSelect(opt.type)}
            >
              <div style={{ width: 50, height: 50 }}>
                <Piece2D type={opt.type} color={color} style={pieceStyle} />
              </div>
              <span style={{ fontSize: '0.78rem' }}>{opt.label}</span>
            </button>
          ))}
        </div>
        <button className="btn btn-ghost btn-sm" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </div>
  );
};
