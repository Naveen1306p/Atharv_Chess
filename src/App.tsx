import React, { useEffect, useMemo, useState } from 'react';
import { Chess, Square } from 'chess.js';
import { io, Socket } from 'socket.io-client';
import { ArrowLeft, Crown, Globe, Save, User } from 'lucide-react';
import { MainMenu } from './components/views/MainMenu';
import { GameView } from './components/views/GameView';
import { ChessBoard2D } from './components/board/ChessBoard2D';
import { ACHIEVEMENTS } from './data/achievements';
import { AI_LEVELS } from './data/aiLevels';
import { CHESS_OPENINGS } from './data/openings';
import { TRAINING_LESSONS } from './data/lessons';
import { COACH_TOPICS } from './data/coachTips';
import { CHESS_THEMES } from './data/themes';
import { CHALLENGES } from './data/challenges';
import {
  AppSettings,
  Challenge,
  ChessTheme,
  GameModeType,
  SavedGame,
  ViewId,
} from './types/chess';
import {
  addXpToProfile,
  checkAndUnlockAchievements,
  loadProfile,
  loadSettings,
  recordGameInProfile,
  saveProfile,
  saveSettings,
} from './services/storage';
import { ToastStack } from './components/ui/Toast';

const socketUrl = import.meta.env.VITE_SERVER_URL || 'http://localhost:3001';

function App() {
  const [view, setView] = useState<ViewId>('menu');
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [profile, setProfile] = useState(() => loadProfile());
  const [toasts, setToasts] = useState<{ id: number; message: string; tone?: 'success' | 'info' | 'error' }[]>([]);
  const [gameMode, setGameMode] = useState<GameModeType>('ai');

  const theme = useMemo(
    () => CHESS_THEMES.find((t) => t.id === settings.themeId) || CHESS_THEMES[0],
    [settings.themeId]
  );

  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--accent', theme.ui.accent);
    root.style.setProperty('--accent-secondary', theme.ui.accentSecondary);
    root.style.setProperty('--accent-glow', theme.ui.accentGlow);
    root.style.setProperty('--bg-primary', theme.ui.bgPrimary);
    root.style.setProperty('--bg-secondary', theme.ui.bgSecondary);
    root.style.setProperty('--panel-bg', theme.ui.panelBg);
    root.style.setProperty('--panel-border', theme.ui.panelBorder);
    root.style.setProperty('--text-primary', theme.ui.textPrimary);
    root.style.setProperty('--text-muted', theme.ui.textMuted);
  }, [theme]);

  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  useEffect(() => {
    saveProfile(profile);
  }, [profile]);

  const notify = (message: string, tone: 'success' | 'info' | 'error' = 'info') => {
    const id = Date.now() + Math.random();
    setToasts((current) => [...current, { id, message, tone }]);
  };

  const updateSettings = (partial: Partial<AppSettings>) => {
    setSettings((current) => ({ ...current, ...partial }));
  };

  const navigate = (next: ViewId, presetBoardMode?: AppSettings['boardMode']) => {
    if (presetBoardMode) updateSettings({ boardMode: presetBoardMode });
    if (next === 'computer') setGameMode('ai');
    if (next === 'local') setGameMode('local');
    if (next === 'play') setGameMode('local');
    setView(next);
  };

  const handleGameFinished = (
    game: SavedGame,
    aiLevelWon?: number,
    wonByCheckmate?: boolean
  ) => {
    const result = recordGameInProfile(profile, game, aiLevelWon, wonByCheckmate);
    setProfile(result.profile);
    if (result.newlyUnlocked.length > 0) {
      notify(`Achievement unlocked: ${ACHIEVEMENTS.find((a) => result.newlyUnlocked.includes(a.id))?.title}`, 'success');
    } else if (result.leveledUp) {
      notify('Level up! Your Chess Legend rank increased.', 'success');
    }
  };

  const appClasses = [
    'app-root',
    settings.uiMode === 'light' ? 'light-mode' : '',
    settings.highContrast ? 'high-contrast' : '',
    settings.reducedMotion ? 'reduced-motion' : '',
  ].join(' ');

  return (
    <div className={appClasses}>
      {view === 'menu' && (
        <MainMenu
          theme={theme}
          profile={profile}
          boardMode={settings.boardMode}
          onNavigate={navigate}
        />
      )}
      {(view === 'play' || view === 'computer' || view === 'local') && (
        <GameView
          mode={view === 'computer' ? 'ai' : view === 'local' ? 'local' : gameMode}
          theme={theme}
          settings={settings}
          playerName={profile.name}
          playerAvatar={profile.avatar}
          onUpdateSettings={updateSettings}
          onGameFinished={handleGameFinished}
          onBack={() => setView('menu')}
        />
      )}
      {view === 'academy' && (
        <AcademyPage
          theme={theme}
          settings={settings}
          profile={profile}
          onComplete={(id: string) => {
            if (profile.completedLessons.includes(id)) return;
            const updated = addXpToProfile(
              { ...profile, completedLessons: [...profile.completedLessons, id] },
              80
            ).profile;
            const achievement = checkAndUnlockAchievements(updated);
            setProfile(achievement.profile);
            notify('Lesson completed — 80 XP earned!', 'success');
          }}
          onBack={() => setView('menu')}
        />
      )}
      {view === 'challenges' && (
        <ChallengesPage
          theme={theme}
          settings={settings}
          profile={profile}
          onComplete={(challenge: Challenge, stars: number) => {
            if (profile.completedChallenges[challenge.id]?.stars >= stars) return;
            let updated = {
              ...profile,
              completedChallenges: {
                ...profile.completedChallenges,
                [challenge.id]: { stars, completedAt: new Date().toISOString() },
              },
            };
            updated = addXpToProfile(updated, challenge.xpReward).profile;
            const achievement = checkAndUnlockAchievements(updated);
            setProfile(achievement.profile);
            notify(`Challenge solved — ${stars} star${stars > 1 ? 's' : ''} earned!`, 'success');
          }}
          onBack={() => setView('menu')}
        />
      )}
      {view === 'openings' && (
        <OpeningsPage theme={theme} settings={settings} onBack={() => setView('menu')} />
      )}
      {view === 'coach' && (
        <CoachPage theme={theme} settings={settings} onBack={() => setView('menu')} />
      )}
      {view === 'settings' && (
        <SettingsPage
          theme={theme}
          settings={settings}
          profile={profile}
          onUpdate={updateSettings}
          onProfileUpdate={(partial: Partial<typeof profile>) => setProfile((current) => ({ ...current, ...partial }))}
          onBack={() => setView('menu')}
        />
      )}
      {view === 'profile' && (
        <ProfilePage profile={profile} onBack={() => setView('menu')} />
      )}
      {view === 'history' && (
        <HistoryPage profile={profile} onBack={() => setView('menu')} />
      )}
      {view === 'achievements' && (
        <AchievementsPage profile={profile} onBack={() => setView('menu')} />
      )}
      {view === 'leaderboard' && (
        <LeaderboardPage profile={profile} onBack={() => setView('menu')} />
      )}
      {view === 'multiplayer' && (
        <MultiplayerPage
          profile={profile}
          theme={theme}
          settings={settings}
          socketUrl={socketUrl}
          onBack={() => setView('menu')}
          onGameFinished={(game: SavedGame) => handleGameFinished(game)}
        />
      )}
      <ToastStack
        toasts={toasts.map((toast) => ({
          id: String(toast.id),
          title: toast.message,
          subtitle: toast.tone === 'error' ? 'Please try again' : undefined,
          icon: toast.tone === 'success' ? 'achievement' : 'info',
        }))}
        onDismiss={(id: string) => setToasts((current) => current.filter((item) => String(item.id) !== id))}
      />
    </div>
  );
}

function PageHeader({ title, subtitle, onBack }: { title: string; subtitle?: string; onBack: () => void }) {
  return (
    <header className="glass-panel page-header">
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <button className="btn btn-sm" onClick={onBack}><ArrowLeft size={16} /> Menu</button>
        <div>
          <div className="display-title" style={{ fontSize: '1.1rem' }}>{title}</div>
          {subtitle && <div className="text-muted" style={{ fontSize: '0.78rem' }}>{subtitle}</div>}
        </div>
      </div>
    </header>
  );
}

function AcademyPage({ theme, settings, profile, onComplete, onBack }: any) {
  const [selected, setSelected] = useState(0);
  const [step, setStep] = useState(0);
  const lesson = TRAINING_LESSONS[selected];
  const lessonStep = lesson.steps[Math.min(step, lesson.steps.length - 1)];
  const [fen, setFen] = useState(lessonStep.fen);
  const [status, setStatus] = useState('');

  useEffect(() => {
    setStep(0);
    setFen(lesson.steps[0].fen);
    setStatus('');
  }, [selected]);

  useEffect(() => {
    setFen(lessonStep.fen);
    setStatus('');
  }, [step, lessonStep.fen]);

  const handleMove = (from: Square, to: Square) => {
    const chess = new Chess(fen);
    const expected = lessonStep.expectedMove;
    if (expected?.from !== from || expected.to !== to) {
      setStatus('Not quite — use the highlighted route and try again.');
      return;
    }
    try {
      chess.move({ from, to, promotion: expected.promotion });
    } catch {
      setStatus('That move is not legal in this position.');
      return;
    }
    setFen(chess.fen());
    setStatus(lessonStep.explanation);
  };

  const next = () => {
    if (step < lesson.steps.length - 1) setStep(step + 1);
    else {
      onComplete(lesson.id);
      setStatus('Lesson complete! Your new skill has been saved.');
    }
  };

  return (
    <div className="page-shell">
      <PageHeader title="Training Academy" subtitle="Interactive chess lessons" onBack={onBack} />
      <div className="two-col-layout">
        <aside className="glass-panel game-side-panel" style={{ maxHeight: '72vh', overflowY: 'auto' }}>
          {TRAINING_LESSONS.map((item, index) => (
            <button
              key={item.id}
              className={`btn ${selected === index ? 'btn-primary' : ''}`}
              style={{ justifyContent: 'flex-start', textAlign: 'left' }}
              onClick={() => setSelected(index)}
            >
              <div>
                <div>{item.title}</div>
                <div style={{ fontSize: '0.7rem', opacity: 0.75 }}>{item.category} · {item.duration}</div>
              </div>
            </button>
          ))}
        </aside>
        <main className="game-board-stage">
          <div className="glass-panel" style={{ width: '100%', maxWidth: 660, padding: 16 }}>
            <div className="badge">{lesson.category} · {lesson.difficulty}</div>
            <h2 style={{ marginTop: 8 }}>{lessonStep.title}</h2>
            <p className="text-muted" style={{ marginTop: 6 }}>{lessonStep.instruction}</p>
          </div>
          <ChessBoard2D
            fen={fen}
            theme={theme}
            pieceStyle={settings.pieceStyle2D}
            showCoordinates={settings.showCoordinates}
            showLegalMoves={settings.showLegalMoves}
            highlightSquares={lessonStep.highlightSquares}
            onMove={handleMove}
          />
          <div style={{ minHeight: 28, color: status.includes('complete') ? '#34d399' : 'var(--accent)' }}>{status}</div>
          <button className="btn btn-primary" onClick={next}>
            {step < lesson.steps.length - 1 ? 'Next Step' : 'Complete Lesson'}
          </button>
        </main>
      </div>
    </div>
  );
}

function ChallengesPage({ theme, settings, profile, onComplete, onBack }: any) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [hintLevel, setHintLevel] = useState(0);
  const challenge = CHALLENGES[selectedIndex];
  const [fen, setFen] = useState(challenge.fen);
  const [status, setStatus] = useState('');

  useEffect(() => {
    setFen(challenge.fen);
    setHintLevel(0);
    setStatus('');
  }, [selectedIndex]);

  const handleMove = (from: Square, to: Square) => {
    const chess = new Chess(fen);
    let move;
    try {
      move = chess.move({ from, to, promotion: 'q' });
    } catch {
      setStatus('Illegal move — choose a legal chess move.');
      return;
    }
    if (!move) return;

    const expected = challenge.solution[0];
    if (move.san !== expected && move.lan !== expected) {
      setStatus(`No — ${expected ? 'look for a stronger continuation.' : 'try again.'}`);
      setFen(challenge.fen);
      return;
    }

    if (challenge.solution.length > 1) {
      const opponent = challenge.solution[1];
      const reply = chess.move(opponent);
      if (reply) chess.move(challenge.solution[2] || '');
    }
    setFen(challenge.fen);
    onComplete(challenge, challenge.difficulty >= 4 ? 3 : 3);
    setStatus(`Solved: ${challenge.solution.join('  ')}`);
  };

  return (
    <div className="page-shell">
      <PageHeader title="Puzzle Challenges" subtitle={`${CHALLENGES.length} playable tactical positions`} onBack={onBack} />
      <div className="two-col-layout">
        <aside className="glass-panel game-side-panel" style={{ maxHeight: '72vh', overflowY: 'auto' }}>
          {(['Beginner', 'Intermediate', 'Advanced', 'Expert', 'Master'] as Challenge['academy'][]).map((academy) => (
            <div key={academy}>
              <div className="badge" style={{ margin: '8px 0' }}>{academy} Academy</div>
              {CHALLENGES.map((item, index) => item.academy === academy && (
                <button
                  key={item.id}
                  className={`btn ${selectedIndex === index ? 'btn-primary' : ''}`}
                  style={{ width: '100%', justifyContent: 'space-between', marginBottom: 5 }}
                  onClick={() => setSelectedIndex(index)}
                >
                  <span>#{item.number} {item.title}</span>
                  {profile.completedChallenges[item.id] && <span>★{profile.completedChallenges[item.id].stars}</span>}
                </button>
              ))}
            </div>
          ))}
        </aside>
        <main className="game-board-stage">
          <div className="glass-panel" style={{ width: '100%', maxWidth: 660, padding: 16 }}>
            <span className="badge">{challenge.type} · Difficulty {challenge.difficulty}/5</span>
            <h2 style={{ marginTop: 8 }}>{challenge.title}</h2>
            <p className="text-muted" style={{ marginTop: 6 }}>{challenge.instruction}</p>
          </div>
          <ChessBoard2D
            fen={fen}
            theme={theme}
            pieceStyle={settings.pieceStyle2D}
            showCoordinates={settings.showCoordinates}
            showLegalMoves={settings.showLegalMoves}
            onMove={handleMove}
          />
          <button className="btn" onClick={() => setHintLevel((n) => Math.min(3, n + 1))}>
            Progressive Hint ({hintLevel}/3)
          </button>
          {hintLevel > 0 && <div className="glass-panel" style={{ padding: 12, width: '100%', maxWidth: 660 }}>{challenge.hints.slice(0, hintLevel).join(' ')}</div>}
          <div style={{ color: status.startsWith('Solved') ? '#34d399' : 'var(--accent)' }}>{status}</div>
          <button className="btn" onClick={() => setSelectedIndex((i) => Math.min(CHALLENGES.length - 1, i + 1))}>Next Challenge</button>
        </main>
      </div>
    </div>
  );
}

function OpeningsPage({ theme, settings, onBack }: any) {
  const [selected, setSelected] = useState(0);
  const [step, setStep] = useState(0);
  const opening = CHESS_OPENINGS[selected];
  const chess = useMemo(() => {
    const c = new Chess();
    opening.moves.slice(0, step).forEach((move) => c.move(move.san));
    return c;
  }, [opening, step]);

  return (
    <div className="page-shell">
      <PageHeader title="Opening Library" subtitle="Interactive theory from first principles" onBack={onBack} />
      <div className="two-col-layout">
        <aside className="glass-panel game-side-panel" style={{ maxHeight: '72vh', overflowY: 'auto' }}>
          {CHESS_OPENINGS.map((item, index) => (
            <button
              key={item.id}
              className={`btn ${selected === index ? 'btn-primary' : ''}`}
              style={{ justifyContent: 'space-between' }}
              onClick={() => { setSelected(index); setStep(0); }}
            >
              <span>{item.name}</span><span className="mono">{item.eco}</span>
            </button>
          ))}
        </aside>
        <main className="game-board-stage">
          <div className="glass-panel" style={{ width: '100%', maxWidth: 660, padding: 16 }}>
            <span className="badge">{opening.eco} · {opening.category}</span>
            <h2 style={{ marginTop: 8 }}>{opening.name}</h2>
            <p className="text-muted" style={{ marginTop: 6 }}>{opening.description}</p>
          </div>
          <ChessBoard2D
            fen={chess.fen()}
            theme={theme}
            pieceStyle={settings.pieceStyle2D}
            interactive={false}
            showCoordinates={settings.showCoordinates}
            showLegalMoves={false}
            onMove={() => {}}
          />
          <div className="glass-panel" style={{ width: '100%', maxWidth: 660, padding: 14 }}>
            <strong>{step > 0 ? `${step}. ${opening.moves[step - 1].san}` : 'Starting position'}</strong>
            <p className="text-muted" style={{ marginTop: 5 }}>
              {step > 0 ? opening.moves[step - 1].comment : 'Move through the opening line one move at a time.'}
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn" onClick={() => setStep((n) => Math.max(0, n - 1))}>Previous</button>
            <button className="btn btn-primary" onClick={() => setStep((n) => Math.min(opening.moves.length, n + 1))}>Next Move</button>
          </div>
        </main>
      </div>
    </div>
  );
}

function CoachPage({ theme, settings, onBack }: any) {
  const [selected, setSelected] = useState(0);
  const topic = COACH_TOPICS[selected];
  const chess = useMemo(() => new Chess(topic.exampleFen), [topic]);

  return (
    <div className="page-shell">
      <PageHeader title="Chess Coach" subtitle="Tactical and strategic improvement" onBack={onBack} />
      <div className="two-col-layout">
        <aside className="glass-panel game-side-panel" style={{ maxHeight: '72vh', overflowY: 'auto' }}>
          {COACH_TOPICS.map((item, index) => (
            <button
              key={item.id}
              className={`btn ${selected === index ? 'btn-primary' : ''}`}
              style={{ justifyContent: 'space-between' }}
              onClick={() => setSelected(index)}
            >
              <span>{item.title}</span><span className="badge">{item.category}</span>
            </button>
          ))}
        </aside>
        <main className="game-board-stage">
          <div className="glass-panel" style={{ width: '100%', maxWidth: 660, padding: 16 }}>
            <span className="badge">{topic.category}</span>
            <h2 style={{ marginTop: 8 }}>{topic.title}</h2>
            <p className="text-muted" style={{ marginTop: 6 }}>{topic.summary}</p>
          </div>
          <ChessBoard2D
            fen={chess.fen()}
            theme={theme}
            pieceStyle={settings.pieceStyle2D}
            interactive={false}
            showCoordinates={settings.showCoordinates}
            showLegalMoves={false}
            onMove={() => {}}
          />
          <div className="glass-panel" style={{ width: '100%', maxWidth: 660, padding: 16, display: 'grid', gap: 8 }}>
            {topic.tips.map((tip) => <div key={tip}>• {tip}</div>)}
            <div style={{ color: 'var(--accent)', marginTop: 6 }}><strong>Example:</strong> {topic.exampleNote}</div>
          </div>
        </main>
      </div>
    </div>
  );
}

function SettingsPage({ theme, settings, profile, onUpdate, onProfileUpdate, onBack }: any) {
  return (
    <div className="page-shell">
      <PageHeader title="Settings" subtitle="Personalize your Chess Legends experience" onBack={onBack} />
      <div className="two-col-layout">
        <div className="glass-panel game-side-panel">
          <h3 className="display-title">Player</h3>
          <label className="text-muted">Display name</label>
          <input
            className="form-input"
            value={profile.name}
            onChange={(e) => onProfileUpdate({ name: e.target.value })}
          />
          <label className="text-muted">Avatar</label>
          <input
            className="form-input"
            value={profile.avatar}
            maxLength={2}
            onChange={(e) => onProfileUpdate({ avatar: e.target.value })}
          />
          <h3 className="display-title" style={{ marginTop: 12 }}>Interface</h3>
          {[
            ['High contrast', 'highContrast'],
            ['Reduced motion', 'reducedMotion'],
            ['Coordinates', 'showCoordinates'],
            ['Legal move dots', 'showLegalMoves'],
            ['Auto-flip local board', 'autoFlipLocal'],
          ].map(([label, key]) => (
            <label key={key} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>{label}</span>
              <input
                type="checkbox"
                checked={Boolean(settings[key as keyof AppSettings])}
                onChange={(e) => onUpdate({ [key]: e.target.checked })}
              />
            </label>
          ))}
          <label className="text-muted">Interface theme</label>
          <select
            className="form-select"
            value={settings.uiMode}
            onChange={(e) => onUpdate({ uiMode: e.target.value })}
          >
            <option value="dark">Dark</option>
            <option value="light">Light</option>
          </select>
        </div>
        <div className="glass-panel" style={{ padding: 16 }}>
          <h3 className="display-title" style={{ marginBottom: 12 }}>Board Themes</h3>
          <div className="theme-swatch-grid">
            {CHESS_THEMES.map((item) => (
              <button
                key={item.id}
                className={`theme-card ${settings.themeId === item.id ? 'selected' : ''}`}
                onClick={() => onUpdate({ themeId: item.id })}
                style={{ color: 'var(--text-primary)' }}
              >
                <div className="theme-preview-squares">
                  {[0, 1, 2, 3, 4, 5, 6, 7].map((n) => (
                    <div key={n} style={{ background: n % 2 ? item.board2D.light : item.board2D.dark }} />
                  ))}
                </div>
                <strong>{item.name}</strong>
                <span className="text-muted" style={{ fontSize: '0.72rem' }}>{item.tagline}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function ProfilePage({ profile, onBack }: any) {
  const winRate = profile.totalGames ? Math.round((profile.wins / profile.totalGames) * 100) : 0;
  return (
    <div className="page-shell">
      <PageHeader title="Player Profile" subtitle="Your permanent chess journey" onBack={onBack} />
      <div className="glass-panel" style={{ padding: 18, display: 'flex', gap: 18, alignItems: 'center' }}>
        <div style={{ fontSize: '3.6rem' }}>{profile.avatar}</div>
        <div>
          <h1>{profile.name}</h1>
          <p className="text-muted">Level {profile.level} · {profile.rating} Elo · {profile.xp} XP</p>
        </div>
      </div>
      <div className="stats-grid">
        {[
          ['Games', profile.totalGames],
          ['Wins', profile.wins],
          ['Losses', profile.losses],
          ['Draws', profile.draws],
          ['Win Rate', `${winRate}%`],
          ['Best Streak', profile.bestStreak],
        ].map(([label, value]) => (
          <div className="stat-tile" key={String(label)}><span className="text-muted">{label}</span><strong className="stat-value">{value}</strong></div>
        ))}
      </div>
    </div>
  );
}

function HistoryPage({ profile, onBack }: any) {
  return (
    <div className="page-shell">
      <PageHeader title="Game History" subtitle="Your latest saved matches" onBack={onBack} />
      <div className="glass-panel" style={{ padding: 16, display: 'grid', gap: 10 }}>
        {profile.gameHistory.length === 0 ? (
          <p className="text-muted">Complete a match and it will appear here.</p>
        ) : profile.gameHistory.map((game: SavedGame) => (
          <div key={game.id} className="clock-card">
            <div>
              <strong>{game.opponentName}</strong>
              <div className="text-muted" style={{ fontSize: '0.78rem' }}>{game.date} · {game.timeControlLabel} · {game.moves.length} moves</div>
              <div className="text-muted" style={{ fontSize: '0.78rem' }}>{game.reason}</div>
            </div>
            <span className="badge">{game.result}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function AchievementsPage({ profile, onBack }: any) {
  return (
    <div className="page-shell">
      <PageHeader title="Achievements" subtitle="Badges, mastery and prestige" onBack={onBack} />
      <div className="stats-grid">
        {ACHIEVEMENTS.map((achievement) => {
          const unlocked = profile.unlockedAchievements.includes(achievement.id);
          return (
            <div className="stat-tile" key={achievement.id} style={{ opacity: unlocked ? 1 : 0.55 }}>
              <div style={{ fontSize: '2rem' }}>{achievement.icon}</div>
              <strong>{achievement.title}</strong>
              <span className="text-muted" style={{ fontSize: '0.78rem' }}>{achievement.description}</span>
              <span className="badge">{unlocked ? `Unlocked · +${achievement.xpReward} XP` : 'Locked'}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function LeaderboardPage({ profile, onBack }: any) {
  const leaders = [
    { name: 'Magnus', rating: 2852, avatar: '♛' },
    { name: 'Kronos AI', rating: 2700, avatar: '♚' },
    { name: 'Athena AI', rating: 2410, avatar: '♛' },
    { name: profile.name, rating: profile.rating, avatar: profile.avatar },
  ].sort((a, b) => b.rating - a.rating);
  return (
    <div className="page-shell">
      <PageHeader title="Leaderboard" subtitle="Current local arena rankings" onBack={onBack} />
      <div className="glass-panel" style={{ padding: 16, display: 'grid', gap: 8 }}>
        {leaders.map((leader, index) => (
          <div className="clock-card" key={leader.name}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <strong className="text-accent">#{index + 1}</strong>
              <span style={{ fontSize: '1.5rem' }}>{leader.avatar}</span>
              <strong>{leader.name}</strong>
            </div>
            <strong className="mono">{leader.rating} Elo</strong>
          </div>
        ))}
      </div>
    </div>
  );
}

function MultiplayerPage({ profile, theme, settings, socketUrl, onBack, onGameFinished }: any) {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [roomId, setRoomId] = useState('');
  const [joinId, setJoinId] = useState('');
  const [room, setRoom] = useState<any>(null);
  const [color, setColor] = useState<'w' | 'b' | null>(null);
  const [status, setStatus] = useState('Create a private room or join a friend.');

  useEffect(() => {
    const connection = io(socketUrl, { transports: ['websocket', 'polling'] });
    setSocket(connection);
    connection.on('connect_error', () => setStatus('Server unavailable. Start it with npm run server.'));
    connection.on('room:update', (next: any) => setRoom(next));
    return () => {
      connection.disconnect();
    };
  }, [socketUrl]);

  useEffect(() => {
    if (room?.status === 'ended' && roomId) {
      const won = room.winner !== 'draw' && room.winner === color;
      onGameFinished({
        id: `online-${roomId}-${Date.now()}`,
        date: new Date().toLocaleString(),
        mode: 'online',
        opponentName: 'Online Opponent',
        playerColor: color || 'w',
        result: room.winner === 'draw' ? 'draw' : won ? 'win' : 'loss',
        reason: room.endReason || 'Match ended',
        moves: room.moves,
        pgn: '',
        timeControlLabel: `${Math.floor(room.timeControlSeconds / 60)} min`,
        themeId: settings.themeId,
      });
    }
  }, [room?.status]);

  const createRoom = () => {
    if (!socket) return;
    socket.emit('room:create', {
      name: profile.name,
      avatar: profile.avatar,
      timeControlSeconds: 600,
      incrementSeconds: 0,
    }, (result: any) => {
      if (!result.ok) return setStatus(result.error);
      setRoom(result.room);
      setRoomId(result.room.roomId);
      setColor(result.color);
      setStatus(`Room ${result.room.roomId} created. Share this code with your opponent.`);
    });
  };

  const joinRoom = () => {
    if (!socket) return;
    socket.emit('room:join', { roomId: joinId, name: profile.name, avatar: profile.avatar }, (result: any) => {
      if (!result.ok) return setStatus(result.error);
      setRoom(result.room);
      setRoomId(result.room.roomId);
      setColor(result.color);
      setStatus(`Joined room ${result.room.roomId}.`);
    });
  };

  const sendMove = (from: Square, to: Square) => {
    if (!socket || !roomId) return;
    socket.emit('room:move', { roomId, from, to, promotion: 'q' }, (result: any) => {
      if (!result.ok) setStatus(result.error);
    });
  };

  return (
    <div className="page-shell">
      <PageHeader title="Online Multiplayer" subtitle="Server-validated real-time rooms" onBack={onBack} />
      {!room ? (
        <div className="glass-panel" style={{ padding: 20, maxWidth: 620, display: 'grid', gap: 12 }}>
          <div className="badge"><Globe size={12} /> Multiplayer Arena</div>
          <button className="btn btn-primary" onClick={createRoom}>Create Private Room</button>
          <div style={{ display: 'flex', gap: 8 }}>
            <input className="form-input" value={joinId} onChange={(e) => setJoinId(e.target.value.toUpperCase())} placeholder="Enter room code" />
            <button className="btn" onClick={joinRoom}>Join Room</button>
          </div>
          <p className="text-muted">{status}</p>
        </div>
      ) : (
        <div className="game-board-stage">
          <div className="glass-panel" style={{ width: '100%', maxWidth: 660, padding: 12, display: 'flex', justifyContent: 'space-between' }}>
            <strong>Room: <span className="mono text-accent">{roomId}</span></strong>
            <span className="badge">{room.status} · You are {color === 'w' ? 'White' : 'Black'}</span>
          </div>
          {room.status === 'waiting' ? (
            <div className="glass-panel" style={{ width: '100%', maxWidth: 660, padding: 24, textAlign: 'center' }}>
              Waiting for an opponent to join <strong className="text-accent">{roomId}</strong>
            </div>
          ) : (
            <ChessBoard2D
              fen={room.fen}
              theme={theme}
              pieceStyle={settings.pieceStyle2D}
              orientation={color || 'w'}
              interactive={room.status === 'playing' && room.turn === color}
              showCoordinates={settings.showCoordinates}
              showLegalMoves={settings.showLegalMoves}
              onMove={sendMove}
            />
          )}
          <p className="text-muted">{status}</p>
          {room.status === 'playing' && (
            <div style={{ display: 'flex', gap: 8 }}>
              <button className="btn" onClick={() => socket?.emit('room:draw', { roomId })}>Offer Draw</button>
              <button className="btn btn-danger" onClick={() => socket?.emit('room:resign', { roomId })}>Resign</button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default App;
