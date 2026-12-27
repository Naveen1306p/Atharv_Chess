import React from 'react';
import {
  BookOpen,
  Bot,
  Box,
  Crown,
  Globe,
  GraduationCap,
  Grid,
  History,
  Lightbulb,
  Palette,
  Puzzle,
  Settings,
  Swords,
  Trophy,
  User,
  Users,
} from 'lucide-react';
import { BoardMode, ChessTheme, PlayerProfile, ViewId } from '../../types/chess';
import { MenuBackdrop3D } from '../board/MenuBackdrop3D';
import { xpForNextLevel } from '../../services/storage';

interface MainMenuProps {
  theme: ChessTheme;
  profile: PlayerProfile;
  boardMode: BoardMode;
  onNavigate: (view: ViewId, presetBoardMode?: BoardMode) => void;
}

export const MainMenu: React.FC<MainMenuProps> = ({ theme, profile, boardMode, onNavigate }) => {
  const nextXp = xpForNextLevel(profile.level);
  const xpPct = Math.min(100, Math.round((profile.xp / nextXp) * 100));

  const cards: { label: string; desc: string; icon: React.ReactNode; view: ViewId; mode?: BoardMode }[] = [
    { label: 'Play Chess', desc: 'Instant match with your favorite setup', icon: <Swords size={20} />, view: 'play' },
    { label: 'Play vs Computer', desc: '8 Stockfish AI levels (450–2700)', icon: <Bot size={20} />, view: 'computer' },
    { label: 'Two Player Local', desc: 'Pass-and-play on one device', icon: <Users size={20} />, view: 'local' },
    { label: 'Online Multiplayer', desc: 'Real-time rooms & invites', icon: <Globe size={20} />, view: 'multiplayer' },
    { label: '3D Chess Mode', desc: 'Realistic Three.js pieces & lighting', icon: <Box size={20} />, view: 'play', mode: '3d' },
    { label: '2D Chess Mode', desc: 'Crisp classic tournament view', icon: <Grid size={20} />, view: 'play', mode: '2d' },
    { label: 'Training Academy', desc: 'Interactive beginner-to-pro lessons', icon: <GraduationCap size={20} />, view: 'academy' },
    { label: 'Puzzle Challenges', desc: '105 challenges across 5 academies', icon: <Puzzle size={20} />, view: 'challenges' },
    { label: 'Opening Library', desc: '10 legendary openings explained', icon: <BookOpen size={20} />, view: 'openings' },
    { label: 'Chess Coach', desc: 'Tips, tricks, tactics & patterns', icon: <Lightbulb size={20} />, view: 'coach' },
    { label: 'Game History', desc: 'Replay & inspect saved matches', icon: <History size={20} />, view: 'history' },
    { label: 'Leaderboard', desc: 'Rankings against Chess Legends', icon: <Crown size={20} />, view: 'leaderboard' },
    { label: 'Achievements', desc: 'Badges, streaks & XP rewards', icon: <Trophy size={20} />, view: 'achievements' },
    { label: 'Settings', desc: '12 themes, audio, camera & more', icon: <Settings size={20} />, view: 'settings' },
    { label: 'Player Profile', desc: 'Stats, rating curve & progress', icon: <User size={20} />, view: 'profile' },
  ];

  return (
    <div className="menu-shell">
      <MenuBackdrop3D theme={theme} />
      <div className="menu-scrim" />

      <div className="menu-content">
        <header className="menu-topbar">
          <div className="brand-mark">
            <div className="brand-crest">♔</div>
            <div>
              <div className="brand-title">CHESS LEGENDS</div>
              <div className="text-muted" style={{ fontSize: '0.76rem', letterSpacing: '0.12em', textTransform: 'uppercase' }}>
                Premium 3D & 2D Arena
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <button className="btn btn-sm" onClick={() => onNavigate('settings')}>
              <Palette size={15} /> {theme.name}
            </button>
            <button
              className="glass-panel"
              onClick={() => onNavigate('profile')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '7px 14px',
                cursor: 'pointer',
                color: 'var(--text-primary)',
              }}
            >
              <span style={{ fontSize: '1.35rem' }}>{profile.avatar}</span>
              <div style={{ textAlign: 'left' }}>
                <div style={{ fontWeight: 700, fontSize: '0.86rem' }}>{profile.name}</div>
                <div className="text-muted" style={{ fontSize: '0.72rem' }}>
                  Lv.{profile.level} · {profile.rating} Elo
                </div>
              </div>
            </button>
          </div>
        </header>

        <section className="menu-hero">
          <div>
            <span className="badge" style={{ marginBottom: 14 }}>
              <Crown size={12} /> Stockfish Powered · 12 Luxury Themes
            </span>
            <h1 className="menu-headline">
              Master The <span className="text-accent">Royal Game</span>
            </h1>
            <p className="menu-subtitle">
              Command handcrafted 3D Staunton pieces, challenge 8 intelligent AI personalities, solve 105 tactical challenges, explore 10 legendary openings, or battle friends live online.
            </p>

            <div className="menu-cta-row">
              <button className="btn btn-primary btn-lg" onClick={() => onNavigate('computer', boardMode)}>
                <Swords size={20} /> Play Against Computer
              </button>
              <button className="btn btn-lg" onClick={() => onNavigate('play', '3d')}>
                <Box size={19} /> Enter 3D Arena
              </button>
              <button className="btn btn-lg" onClick={() => onNavigate('multiplayer')}>
                <Globe size={19} /> Online Match
              </button>
            </div>

            <div className="glass-panel" style={{ padding: '14px 18px', maxWidth: 460 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, fontSize: '0.82rem' }}>
                <span>
                  Level <strong>{profile.level}</strong> Progress
                </span>
                <span className="text-accent mono">
                  {profile.xp} / {nextXp} XP
                </span>
              </div>
              <div style={{ height: 7, borderRadius: 99, background: 'rgba(255,255,255,0.08)', overflow: 'hidden' }}>
                <div
                  style={{
                    width: `${xpPct}%`,
                    height: '100%',
                    background: 'linear-gradient(90deg, var(--accent), var(--accent-secondary))',
                    transition: 'width 400ms ease',
                  }}
                />
              </div>
              <div style={{ display: 'flex', gap: 16, marginTop: 10, fontSize: '0.78rem' }} className="text-muted">
                <span>Games: <strong style={{ color: 'var(--text-primary)' }}>{profile.totalGames}</strong></span>
                <span>Wins: <strong style={{ color: '#10b981' }}>{profile.wins}</strong></span>
                <span>Streak: <strong style={{ color: 'var(--accent)' }}>{profile.streak}🔥</strong></span>
                <span>Puzzles: <strong style={{ color: 'var(--text-primary)' }}>{Object.keys(profile.completedChallenges).length}/105</strong></span>
              </div>
            </div>
          </div>

          <div className="menu-grid">
            {cards.map((card) => (
              <button
                key={card.label}
                className="menu-card"
                onClick={() => onNavigate(card.view, card.mode)}
              >
                <div className="menu-card-icon">{card.icon}</div>
                <div className="menu-card-title">{card.label}</div>
                <div className="menu-card-desc">{card.desc}</div>
              </button>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
