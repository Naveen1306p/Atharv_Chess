import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Chess, Color, PieceSymbol, Square } from 'chess.js';
import {
  ArrowLeft,
  Bot,
  Box,
  Clock,
  Flag,
  FlipVertical2,
  Grid,
  Handshake,
  Lightbulb,
  Palette,
  RotateCcw,
  Undo2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  AILevel,
  AppSettings,
  BoardMode,
  ChessTheme,
  CoachHint,
  GameModeType,
  SavedGame,
  TimeControl,
} from '../../types/chess';
import { AI_LEVELS, TIME_CONTROLS } from '../../data/aiLevels';
import { CHESS_THEMES } from '../../data/themes';
import { ChessBoard2D } from '../board/ChessBoard2D';
import { ChessBoard3D } from '../board/ChessBoard3D';
import { PromotionModal } from '../board/PromotionModal';
import { GameModal } from '../ui/GameModal';
import { stockfishService } from '../../services/stockfish';
import { soundEngine } from '../../services/audio';

interface GameViewProps {
  mode: GameModeType;
  theme: ChessTheme;
  settings: AppSettings;
  playerName: string;
  playerAvatar: string;
  onUpdateSettings: (partial: Partial<AppSettings>) => void;
  onGameFinished: (game: SavedGame, aiLevelWon?: number, wonByCheckmate?: boolean) => void;
  onBack: () => void;
}

function formatClock(seconds: number): string {
  if (seconds <= 0) return '0:00';
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export const GameView: React.FC<GameViewProps> = ({
  mode,
  theme,
  settings,
  playerName,
  playerAvatar,
  onUpdateSettings,
  onGameFinished,
  onBack,
}) => {
  const chessRef = useRef<Chess>(new Chess());
  const [fen, setFen] = useState(chessRef.current.fen());
  const [moves, setMoves] = useState<string[]>([]);
  const [lastMove, setLastMove] = useState<{ from: Square; to: Square } | null>(null);
  const [orientation, setOrientation] = useState<Color>('w');
  const [selectedLevel, setSelectedLevel] = useState<AILevel>(AI_LEVELS[2]);
  const [timeControl, setTimeControl] = useState<TimeControl>(TIME_CONTROLS[3]); // 10 min Rapid
  const [customMinutes, setCustomMinutes] = useState(7);
  const [playerColor, setPlayerColor] = useState<Color>('w');

  const [clocks, setClocks] = useState<{ w: number; b: number }>({
    w: TIME_CONTROLS[3].initialSeconds,
    b: TIME_CONTROLS[3].initialSeconds,
  });
  const [isAiThinking, setIsAiThinking] = useState(false);
  const [hintLoading, setHintLoading] = useState(false);
  const [hint, setHint] = useState<CoachHint | null>(null);
  const [promotionPending, setPromotionPending] = useState<{ from: Square; to: Square; color: Color } | null>(null);
  const [gameOver, setGameOver] = useState<{
    title: string;
    subtitle: string;
    result: 'win' | 'loss' | 'draw';
    xp?: number;
  } | null>(null);
  const recordedRef = useRef(false);

  const chess = useMemo(() => new Chess(fen), [fen]);

  // Captured pieces calculation
  const captured = useMemo(() => {
    const startCounts: Record<PieceSymbol, number> = { p: 8, n: 2, b: 2, r: 2, q: 1, k: 1 };
    const wCounts: Record<PieceSymbol, number> = { p: 0, n: 0, b: 0, r: 0, q: 0, k: 0 };
    const bCounts: Record<PieceSymbol, number> = { p: 0, n: 0, b: 0, r: 0, q: 0, k: 0 };
    const board = chess.board();
    for (const row of board) {
      for (const p of row) {
        if (!p) continue;
        if (p.color === 'w') wCounts[p.type]++;
        else bCounts[p.type]++;
      }
    }
    const lostByWhite: PieceSymbol[] = [];
    const lostByBlack: PieceSymbol[] = [];
    (['q', 'r', 'b', 'n', 'p'] as PieceSymbol[]).forEach((t) => {
      for (let i = 0; i < Math.max(0, startCounts[t] - wCounts[t]); i++) lostByWhite.push(t);
      for (let i = 0; i < Math.max(0, startCounts[t] - bCounts[t]); i++) lostByBlack.push(t);
    });
    return { lostByWhite, lostByBlack };
  }, [chess]);

  const finishGame = (result: 'win' | 'loss' | 'draw', title: string, subtitle: string, byMate = false) => {
    if (recordedRef.current) return;
    recordedRef.current = true;
    const xp = result === 'win' ? 95 : result === 'draw' ? 50 : 25;
    setGameOver({ title, subtitle, result, xp });
    if (result === 'win') soundEngine.victory();
    else if (result === 'loss') soundEngine.defeat();

    const saved: SavedGame = {
      id: `gm-${Date.now()}`,
      date: new Date().toLocaleString(),
      mode,
      opponentName: mode === 'ai' ? `${selectedLevel.name} (${selectedLevel.title})` : 'Local Challenger',
      opponentElo: mode === 'ai' ? selectedLevel.elo : undefined,
      playerColor,
      result,
      reason: subtitle,
      moves: chessRef.current.history(),
      pgn: chessRef.current.pgn(),
      timeControlLabel: timeControl.label,
      themeId: theme.id,
    };
    onGameFinished(saved, mode === 'ai' && result === 'win' ? selectedLevel.level : undefined, byMate && result === 'win');
  };

  // Clock ticker
  useEffect(() => {
    if (timeControl.initialSeconds === 0 || gameOver || moves.length === 0) return;
    const timer = window.setInterval(() => {
      const turn = chessRef.current.turn();
      setClocks((prev) => {
        const next = Math.max(0, prev[turn] - 1);
        if (next === 0) {
          const winnerColor = turn === 'w' ? 'b' : 'w';
          const result: 'win' | 'loss' =
            mode === 'local' ? 'win' : winnerColor === playerColor ? 'win' : 'loss';
          finishGame(
            result,
            result === 'win' ? 'Victory on Time!' : 'Time Expired',
            `${turn === 'w' ? 'White' : 'Black'} ran out of time.`
          );
        }
        return { ...prev, [turn]: next };
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [timeControl, gameOver, moves.length, mode, playerColor]);

  // Execute a validated move
  const executeMove = (from: Square, to: Square, promotion?: PieceSymbol) => {
    const c = chessRef.current;
    try {
      const m = c.move({ from, to, promotion });
      if (!m) return false;

      if (timeControl.incrementSeconds > 0 && moves.length > 0) {
        setClocks((prev) => ({
          ...prev,
          [m.color]: prev[m.color] + timeControl.incrementSeconds,
        }));
      }

      setFen(c.fen());
      setMoves(c.history());
      setLastMove({ from: m.from, to: m.to });
      setHint(null);

      if (m.flags.includes('k') || m.flags.includes('q')) soundEngine.castle();
      else if (m.promotion) soundEngine.promote();
      else if (m.captured) soundEngine.capture();
      else soundEngine.move();

      if (c.inCheck() && !c.isCheckmate()) {
        soundEngine.check();
      }

      if (mode === 'local' && settings.autoFlipLocal && !c.isGameOver()) {
        setOrientation(c.turn());
      }

      if (c.isCheckmate()) {
        const winner = c.turn() === 'w' ? 'b' : 'w';
        const res: 'win' | 'loss' = mode === 'local' ? 'win' : winner === playerColor ? 'win' : 'loss';
        finishGame(
          res,
          mode === 'local' ? `${winner === 'w' ? 'White' : 'Black'} Wins!` : res === 'win' ? 'Checkmate!' : 'Checkmated',
          `${winner === 'w' ? 'White' : 'Black'} delivered checkmate.`,
          true
        );
      } else if (c.isStalemate()) {
        finishGame('draw', 'Stalemate', 'No legal moves available — the game is drawn.');
      } else if (c.isThreefoldRepetition()) {
        finishGame('draw', 'Draw by Repetition', 'The same position occurred three times.');
      } else if (c.isInsufficientMaterial()) {
        finishGame('draw', 'Insufficient Material', 'Neither side has enough pieces to force checkmate.');
      } else if (c.isDraw()) {
        finishGame('draw', 'Draw Game', 'Fifty-move rule or draw condition reached.');
      }
      return true;
    } catch {
      return false;
    }
  };

  // Handle user move attempt (check promotion first)
  const handleUserMove = (from: Square, to: Square) => {
    if (gameOver || isAiThinking) return;
    const c = chessRef.current;
    if (mode === 'ai' && c.turn() !== playerColor) return;

    const piece = c.get(from);
    if (!piece) return;
    const isPromotion =
      piece.type === 'p' && ((piece.color === 'w' && to[1] === '8') || (piece.color === 'b' && to[1] === '1'));

    if (isPromotion) {
      const legal = c.moves({ square: from, verbose: true });
      if (legal.some((m) => m.to === to)) {
        setPromotionPending({ from, to, color: piece.color });
        return;
      }
    }
    executeMove(from, to);
  };

  // Trigger AI move
  useEffect(() => {
    if (mode !== 'ai' || gameOver) return;
    const c = chessRef.current;
    if (c.isGameOver() || c.turn() === playerColor) return;

    let cancelled = false;
    setIsAiThinking(true);

    const think = async () => {
      await new Promise((r) => setTimeout(r, 240));
      const best = await stockfishService.getBestMove(c.fen(), selectedLevel);
      if (cancelled || !best) {
        setIsAiThinking(false);
        return;
      }
      setIsAiThinking(false);
      executeMove(best.from, best.to, best.promotion);
    };

    think();
    return () => {
      cancelled = true;
    };
  }, [fen, mode, playerColor, selectedLevel, gameOver]);

  const restartGame = (newColor?: Color, newTc?: TimeControl) => {
    const tc = newTc || timeControl;
    const col = newColor || playerColor;
    chessRef.current = new Chess();
    recordedRef.current = false;
    setFen(chessRef.current.fen());
    setMoves([]);
    setLastMove(null);
    setHint(null);
    setGameOver(null);
    setIsAiThinking(false);
    setPlayerColor(col);
    setOrientation(col);
    setClocks({ w: tc.initialSeconds, b: tc.initialSeconds });
    soundEngine.click();
  };

  const handleUndo = () => {
    if (gameOver || isAiThinking || moves.length === 0) return;
    const c = chessRef.current;
    if (mode === 'ai') {
      c.undo();
      if (c.turn() !== playerColor) c.undo();
    } else {
      c.undo();
    }
    setFen(c.fen());
    setMoves(c.history());
    setLastMove(null);
    setHint(null);
    soundEngine.click();
  };

  const handleAskHint = async () => {
    if (gameOver || hintLoading) return;
    setHintLoading(true);
    const res = await stockfishService.getCoachHint(chessRef.current.fen());
    setHint(res);
    setHintLoading(false);
    soundEngine.click();
  };

  const pieceGlyph = (p: PieceSymbol) => ({ p: '♟', n: '♞', b: '♝', r: '♜', q: '♛', k: '♚' }[p]);

  // Pair move history rows
  const movePairs: { num: number; white: string; black?: string }[] = [];
  for (let i = 0; i < moves.length; i += 2) {
    movePairs.push({ num: i / 2 + 1, white: moves[i], black: moves[i + 1] });
  }

  return (
    <div className="page-shell">
      <header className="glass-panel page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button className="btn btn-sm" onClick={onBack}>
            <ArrowLeft size={16} /> Menu
          </button>
          <div>
            <div className="display-title" style={{ fontSize: '1.1rem', fontWeight: 700 }}>
              {mode === 'ai' ? `vs ${selectedLevel.name} · ${selectedLevel.title}` : 'Two Player Local'}
            </div>
            <div className="text-muted" style={{ fontSize: '0.76rem' }}>
              {chess.inCheck()
                ? '⚠️ CHECK!'
                : isAiThinking
                ? `${selectedLevel.name} is thinking…`
                : `${chess.turn() === 'w' ? 'White' : 'Black'} to move`}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <button
            className={`btn btn-sm ${settings.boardMode === '3d' ? 'btn-primary' : ''}`}
            onClick={() => onUpdateSettings({ boardMode: '3d' as BoardMode })}
          >
            <Box size={15} /> 3D
          </button>
          <button
            className={`btn btn-sm ${settings.boardMode === '2d' ? 'btn-primary' : ''}`}
            onClick={() => onUpdateSettings({ boardMode: '2d' as BoardMode })}
          >
            <Grid size={15} /> 2D
          </button>
          <button
            className="btn btn-sm"
            onClick={() => setOrientation((o) => (o === 'w' ? 'b' : 'w'))}
            title="Flip Board"
          >
            <FlipVertical2 size={15} />
          </button>
          <button
            className="btn btn-sm"
            onClick={() => onUpdateSettings({ soundEnabled: !settings.soundEnabled })}
            title="Toggle Sound"
          >
            {settings.soundEnabled ? <Volume2 size={15} /> : <VolumeX size={15} />}
          </button>
        </div>
      </header>

      <div className="game-layout">
        {/* LEFT PANEL: Setup & Clocks */}
        <aside className="glass-panel game-side-panel">
          <div className={`clock-card ${chess.turn() === (orientation === 'w' ? 'b' : 'w') && !gameOver ? 'active' : ''} ${timeControl.initialSeconds > 0 && clocks[orientation === 'w' ? 'b' : 'w'] <= 20 ? 'low-time' : ''}`}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ fontSize: '1.5rem' }}>{mode === 'ai' ? selectedLevel.avatar : '♛'}</span>
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>
                  {mode === 'ai' ? selectedLevel.name : orientation === 'w' ? 'Black Player' : 'White Player'}
                </div>
                <div className="text-muted" style={{ fontSize: '0.72rem' }}>
                  {mode === 'ai' ? `Lv.${selectedLevel.level} · ${selectedLevel.elo} Elo` : 'Local'}
                </div>
              </div>
            </div>
            {timeControl.initialSeconds > 0 && (
              <div className="clock-time">{formatClock(clocks[orientation === 'w' ? 'b' : 'w'])}</div>
            )}
          </div>

          <div style={{ minHeight: 22, fontSize: '1rem', color: 'var(--text-muted)', letterSpacing: 2 }}>
            {(orientation === 'w' ? captured.lostByWhite : captured.lostByBlack).map((p, i) => (
              <span key={i}>{pieceGlyph(p)}</span>
            ))}
          </div>

          <div className={`clock-card ${chess.turn() === orientation && !gameOver ? 'active' : ''} ${timeControl.initialSeconds > 0 && clocks[orientation] <= 20 ? 'low-time' : ''}`}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ fontSize: '1.5rem' }}>{playerAvatar}</span>
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>{playerName}</div>
                <div className="text-muted" style={{ fontSize: '0.72rem' }}>
                  {orientation === 'w' ? 'White' : 'Black'}
                </div>
              </div>
            </div>
            {timeControl.initialSeconds > 0 && (
              <div className="clock-time">{formatClock(clocks[orientation])}</div>
            )}
          </div>

          <div style={{ minHeight: 22, fontSize: '1rem', color: 'var(--text-muted)', letterSpacing: 2 }}>
            {(orientation === 'w' ? captured.lostByBlack : captured.lostByWhite).map((p, i) => (
              <span key={i}>{pieceGlyph(p)}</span>
            ))}
          </div>

          {mode === 'ai' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <label className="text-muted" style={{ fontSize: '0.76rem', display: 'flex', alignItems: 'center', gap: 5 }}>
                <Bot size={13} /> AI Difficulty (Level {selectedLevel.level})
              </label>
              <select
                className="form-select"
                value={selectedLevel.level}
                onChange={(e) => {
                  const lv = AI_LEVELS.find((l) => l.level === Number(e.target.value)) || AI_LEVELS[2];
                  setSelectedLevel(lv);
                }}
              >
                {AI_LEVELS.map((lv) => (
                  <option key={lv.level} value={lv.level}>
                    Lv.{lv.level} {lv.title} — {lv.name} ({lv.elo})
                  </option>
                ))}
              </select>
              <div style={{ display: 'flex', gap: 6 }}>
                <button
                  className={`btn btn-sm ${playerColor === 'w' ? 'btn-primary' : ''}`}
                  style={{ flex: 1 }}
                  onClick={() => restartGame('w')}
                >
                  Play White
                </button>
                <button
                  className={`btn btn-sm ${playerColor === 'b' ? 'btn-primary' : ''}`}
                  style={{ flex: 1 }}
                  onClick={() => restartGame('b')}
                >
                  Play Black
                </button>
              </div>
            </div>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <label className="text-muted" style={{ fontSize: '0.76rem', display: 'flex', alignItems: 'center', gap: 5 }}>
              <Clock size={13} /> Time Control
            </label>
            <select
              className="form-select"
              value={timeControl.id}
              onChange={(e) => {
                if (e.target.value === 'custom') {
                  const cTc: TimeControl = {
                    id: 'custom',
                    label: `${customMinutes} min`,
                    category: 'Custom',
                    initialSeconds: customMinutes * 60,
                    incrementSeconds: 0,
                  };
                  setTimeControl(cTc);
                  restartGame(playerColor, cTc);
                } else {
                  const tc = TIME_CONTROLS.find((t) => t.id === e.target.value) || TIME_CONTROLS[3];
                  setTimeControl(tc);
                  restartGame(playerColor, tc);
                }
              }}
            >
              {TIME_CONTROLS.map((tc) => (
                <option key={tc.id} value={tc.id}>
                  {tc.category}: {tc.label}
                </option>
              ))}
              <option value="custom">Custom ({customMinutes} min)</option>
            </select>
            {timeControl.id === 'custom' && (
              <input
                type="number"
                className="form-input"
                min={1}
                max={120}
                value={customMinutes}
                onChange={(e) => {
                  const val = Math.max(1, Math.min(120, Number(e.target.value) || 5));
                  setCustomMinutes(val);
                }}
              />
            )}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <label className="text-muted" style={{ fontSize: '0.76rem', display: 'flex', alignItems: 'center', gap: 5 }}>
              <Palette size={13} /> Quick Theme
            </label>
            <select
              className="form-select"
              value={settings.themeId}
              onChange={(e) => onUpdateSettings({ themeId: e.target.value as AppSettings['themeId'] })}
            >
              {CHESS_THEMES.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>
        </aside>

        {/* CENTER STAGE: 3D or 2D Board */}
        <main className="game-board-stage">
          {settings.boardMode === '3d' ? (
            <ChessBoard3D
              fen={fen}
              theme={theme}
              orientation={orientation}
              interactive={!gameOver && !isAiThinking}
              cameraAngle={settings.cameraAngle}
              showLegalMoves={settings.showLegalMoves}
              animationsEnabled={settings.animationsEnabled}
              lastMove={lastMove}
              hintMove={hint ? { from: hint.recommendedFrom, to: hint.recommendedTo } : null}
              onMove={handleUserMove}
            />
          ) : (
            <ChessBoard2D
              fen={fen}
              theme={theme}
              pieceStyle={settings.pieceStyle2D}
              orientation={orientation}
              interactive={!gameOver && !isAiThinking}
              showCoordinates={settings.showCoordinates}
              showLegalMoves={settings.showLegalMoves}
              lastMove={lastMove}
              hintMove={hint ? { from: hint.recommendedFrom, to: hint.recommendedTo } : null}
              onMove={handleUserMove}
            />
          )}

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
            <button className="btn btn-primary" onClick={handleAskHint} disabled={hintLoading || Boolean(gameOver)}>
              <Lightbulb size={16} /> {hintLoading ? 'Analyzing…' : 'Coach Hint'}
            </button>
            <button className="btn" onClick={handleUndo} disabled={moves.length === 0 || Boolean(gameOver)}>
              <Undo2 size={16} /> Undo
            </button>
            <button className="btn" onClick={() => restartGame()}>
              <RotateCcw size={16} /> Restart
            </button>
            <button
              className="btn"
              onClick={() => finishGame('draw', 'Draw Agreed', 'Both players agreed to a draw.')}
              disabled={Boolean(gameOver)}
            >
              <Handshake size={16} /> Draw
            </button>
            <button
              className="btn btn-danger"
              onClick={() => finishGame('loss', 'Game Resigned', 'You resigned the match.')}
              disabled={Boolean(gameOver)}
            >
              <Flag size={16} /> Resign
            </button>
          </div>
        </main>

        {/* RIGHT PANEL: Move History & Coach Explanation */}
        <aside className="glass-panel game-side-panel">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 className="display-title" style={{ fontSize: '0.96rem' }}>
              Move History
            </h3>
            <span className="badge">{moves.length} ply</span>
          </div>

          <div className="move-history-list">
            {movePairs.length === 0 ? (
              <div className="text-muted" style={{ gridColumn: '1 / -1', fontSize: '0.84rem', padding: '14px 0' }}>
                Make the opening move to begin the legend!
              </div>
            ) : (
              movePairs.map((pair, idx) => (
                <React.Fragment key={pair.num}>
                  <span className="move-history-num">{pair.num}.</span>
                  <span className={`move-history-cell ${idx === movePairs.length - 1 && !pair.black ? 'latest' : ''}`}>
                    {pair.white}
                  </span>
                  <span className={`move-history-cell ${idx === movePairs.length - 1 && pair.black ? 'latest' : ''}`}>
                    {pair.black || ''}
                  </span>
                </React.Fragment>
              ))
            )}
          </div>

          <div style={{ height: 1, background: 'var(--panel-border)' }} />

          <div>
            <h3 className="display-title" style={{ fontSize: '0.92rem', marginBottom: 8 }}>
              Chess Coach
            </h3>
            {hint ? (
              <div
                style={{
                  padding: 12,
                  borderRadius: 12,
                  background: 'rgba(16, 185, 129, 0.1)',
                  border: '1px solid rgba(16, 185, 129, 0.35)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                  fontSize: '0.82rem',
                  lineHeight: 1.45,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong style={{ color: '#34d399', fontSize: '0.92rem' }}>
                    Best: {hint.recommendedMoveSan}
                  </strong>
                  <span className="badge mono">{hint.evaluation}</span>
                </div>
                <div><strong>Situation:</strong> {hint.situation}</div>
                <div><strong>Main Threat:</strong> {hint.threat}</div>
                <div><strong>Why It Works:</strong> {hint.explanation}</div>
              </div>
            ) : (
              <p className="text-muted" style={{ fontSize: '0.82rem', lineHeight: 1.5 }}>
                Click <strong>Coach Hint</strong> anytime for real Stockfish positional evaluation, threat detection, and recommended moves.
              </p>
            )}
          </div>
        </aside>
      </div>

      {promotionPending && (
        <PromotionModal
          color={promotionPending.color}
          pieceStyle={settings.pieceStyle2D}
          onSelect={(piece) => {
            executeMove(promotionPending.from, promotionPending.to, piece);
            setPromotionPending(null);
          }}
          onCancel={() => setPromotionPending(null)}
        />
      )}

      {gameOver && (
        <GameModal
          title={gameOver.title}
          subtitle={gameOver.subtitle}
          resultType={gameOver.result}
          xpEarned={gameOver.xp}
          onRematch={() => restartGame()}
          onMenu={onBack}
        />
      )}
    </div>
  );
};
