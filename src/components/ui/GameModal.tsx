import React from 'react';
import { Crown, RotateCcw, Home } from 'lucide-react';

interface GameModalProps {
  title: string;
  subtitle: string;
  resultType: 'win' | 'loss' | 'draw';
  xpEarned?: number;
  onRematch: () => void;
  onMenu: () => void;
}

export const GameModal: React.FC<GameModalProps> = ({ title, subtitle, resultType, xpEarned, onRematch, onMenu }) => {
  const accentColor = resultType === 'win' ? '#10b981' : resultType === 'loss' ? '#ef4444' : 'var(--accent)';
  return (
    <div className="modal-backdrop">
      <div className="glass-panel modal-card" style={{ borderColor: accentColor }}>
        <div style={{ fontSize: '3rem', lineHeight: 1 }}>
          {resultType === 'win' ? '👑' : resultType === 'loss' ? '⚔️' : '🤝'}
        </div>
        <h2 className="display-title" style={{ color: accentColor, fontSize: '1.9rem' }}>
          {title}
        </h2>
        <p className="text-muted" style={{ fontSize: '0.98rem' }}>
          {subtitle}
        </p>
        {xpEarned && xpEarned > 0 && (
          <div className="badge" style={{ alignSelf: 'center', fontSize: '0.84rem', padding: '6px 14px' }}>
            <Crown size={14} /> +{xpEarned} XP Earned
          </div>
        )}
        <div style={{ display: 'flex', gap: 10, justifyContent: 'center', marginTop: 8 }}>
          <button className="btn btn-primary" onClick={onRematch}>
            <RotateCcw size={16} /> Play Again
          </button>
          <button className="btn" onClick={onMenu}>
            <Home size={16} /> Main Menu
          </button>
        </div>
      </div>
    </div>
  );
};
