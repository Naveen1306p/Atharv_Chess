import { Chess, Square, PieceSymbol } from 'chess.js';
import { AILevel, CoachHint } from '../types/chess';

const PIECE_VALUES: Record<PieceSymbol, number> = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 20000,
};

function evaluateBoardSimple(chess: Chess): number {
  if (chess.isCheckmate()) return chess.turn() === 'w' ? -99999 : 99999;
  if (chess.isDraw()) return 0;
  let score = 0;
  const board = chess.board();
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c];
      if (!piece) continue;
      const centerBonus = (3.5 - Math.abs(3.5 - r)) * 4 + (3.5 - Math.abs(3.5 - c)) * 4;
      const val = PIECE_VALUES[piece.type] + (piece.type === 'k' ? 0 : centerBonus);
      score += piece.color === 'w' ? val : -val;
    }
  }
  return score;
}

function fallbackBestMove(fen: string, depth: number, randomness: number): { from: Square; to: Square; promotion?: PieceSymbol; cp: number } | null {
  const chess = new Chess(fen);
  const moves = chess.moves({ verbose: true });
  if (moves.length === 0) return null;

  const isMax = chess.turn() === 'w';
  const scored = moves.map((m) => {
    chess.move(m);
    let score = evaluateBoardSimple(chess);
    if (depth >= 2 && !chess.isGameOver()) {
      const replies = chess.moves({ verbose: true }).slice(0, 14);
      if (replies.length > 0) {
        let bestReply = isMax ? Infinity : -Infinity;
        for (const r of replies) {
          chess.move(r);
          const s = evaluateBoardSimple(chess);
          if (isMax ? s < bestReply : s > bestReply) bestReply = s;
          chess.undo();
        }
        score = bestReply;
      }
    }
    chess.undo();
    return { move: m, score };
  });

  scored.sort((a, b) => (isMax ? b.score - a.score : a.score - b.score));
  let pick = scored[0];
  if (randomness > 0 && Math.random() < randomness && scored.length > 1) {
    const idx = Math.min(scored.length - 1, Math.floor(Math.random() * Math.min(4, scored.length)));
    pick = scored[idx];
  }
  return {
    from: pick.move.from,
    to: pick.move.to,
    promotion: pick.move.promotion,
    cp: pick.score,
  };
}

class StockfishService {
  private worker: Worker | null = null;
  private ready = false;
  private failed = false;
  private pendingResolve: ((res: { uci: string; cp: number } | null) => void) | null = null;
  private lastCp = 0;

  private init(): boolean {
    if (this.failed) return false;
    if (this.worker) return true;
    try {
      this.worker = new Worker('/stockfish.js');
      this.worker.onmessage = (e) => {
        const line = String(e.data || '');
        if (line === 'uciok') {
          this.ready = true;
          return;
        }
        if (line.includes('score cp ')) {
          const match = line.match(/score cp (-?\d+)/);
          if (match) this.lastCp = parseInt(match[1], 10);
        } else if (line.includes('score mate ')) {
          const match = line.match(/score mate (-?\d+)/);
          if (match) {
            const m = parseInt(match[1], 10);
            this.lastCp = m > 0 ? 10000 - m * 100 : -10000 - m * 100;
          }
        }
        if (line.startsWith('bestmove')) {
          const parts = line.split(' ');
          const uci = parts[1];
          const resolver = this.pendingResolve;
          this.pendingResolve = null;
          if (resolver) {
            if (!uci || uci === '(none)') resolver(null);
            else resolver({ uci, cp: this.lastCp });
          }
        }
      };
      this.worker.onerror = () => {
        this.failed = true;
        this.worker?.terminate();
        this.worker = null;
        if (this.pendingResolve) {
          this.pendingResolve(null);
          this.pendingResolve = null;
        }
      };
      this.worker.postMessage('uci');
      return true;
    } catch {
      this.failed = true;
      return false;
    }
  }

  private queryStockfish(fen: string, skillLevel: number, depth: number, moveTimeMs: number): Promise<{ uci: string; cp: number } | null> {
    if (!this.init() || !this.worker) return Promise.resolve(null);
    return new Promise((resolve) => {
      const timeout = window.setTimeout(() => {
        if (this.pendingResolve === done) {
          this.pendingResolve = null;
          try {
            this.worker?.postMessage('stop');
          } catch {}
          resolve(null);
        }
      }, moveTimeMs + 3000);

      const done = (res: { uci: string; cp: number } | null) => {
        window.clearTimeout(timeout);
        resolve(res);
      };

      this.pendingResolve = done;
      this.lastCp = 0;
      try {
        this.worker!.postMessage(`setoption name Skill Level value ${skillLevel}`);
        this.worker!.postMessage(`position fen ${fen}`);
        this.worker!.postMessage(`go depth ${depth} movetime ${moveTimeMs}`);
      } catch {
        window.clearTimeout(timeout);
        this.pendingResolve = null;
        resolve(null);
      }
    });
  }

  async getBestMove(fen: string, level: AILevel): Promise<{ from: Square; to: Square; promotion?: PieceSymbol } | null> {
    const chess = new Chess(fen);
    if (chess.isGameOver()) return null;

    // Lower levels occasionally pick a casual legal move to feel authentically human
    if (level.randomness > 0.2 && Math.random() < level.randomness) {
      const fb = fallbackBestMove(fen, 1, level.randomness);
      if (fb) return { from: fb.from, to: fb.to, promotion: fb.promotion };
    }

    const sfResult = await this.queryStockfish(fen, level.skillLevel, level.depth, level.moveTimeMs);
    if (sfResult && sfResult.uci.length >= 4) {
      const from = sfResult.uci.slice(0, 2) as Square;
      const to = sfResult.uci.slice(2, 4) as Square;
      const promotion = (sfResult.uci[4] as PieceSymbol | undefined) || undefined;
      try {
        const test = new Chess(fen);
        const m = test.move({ from, to, promotion: promotion || 'q' });
        if (m) return { from: m.from, to: m.to, promotion: m.promotion };
      } catch {
        // fall through to fallback
      }
    }

    const fb = fallbackBestMove(fen, Math.min(2, level.depth), level.randomness);
    return fb ? { from: fb.from, to: fb.to, promotion: fb.promotion } : null;
  }

  async getCoachHint(fen: string): Promise<CoachHint | null> {
    const chess = new Chess(fen);
    if (chess.isGameOver()) return null;

    const sfResult = await this.queryStockfish(fen, 20, 11, 900);
    let from: Square | null = null;
    let to: Square | null = null;
    let promotion: PieceSymbol | undefined;
    let cpScore = evaluateBoardSimple(chess);

    if (sfResult && sfResult.uci.length >= 4) {
      const f = sfResult.uci.slice(0, 2) as Square;
      const t = sfResult.uci.slice(2, 4) as Square;
      const p = (sfResult.uci[4] as PieceSymbol | undefined) || undefined;
      const test = new Chess(fen);
      try {
        const m = test.move({ from: f, to: t, promotion: p || 'q' });
        if (m) {
          from = m.from;
          to = m.to;
          promotion = m.promotion;
          cpScore = chess.turn() === 'w' ? sfResult.cp : -sfResult.cp;
        }
      } catch {}
    }

    if (!from || !to) {
      const fb = fallbackBestMove(fen, 2, 0);
      if (!fb) return null;
      from = fb.from;
      to = fb.to;
      promotion = fb.promotion;
      cpScore = fb.cp;
    }

    const moved = chess.move({ from, to, promotion: promotion || 'q' });
    if (!moved) return null;

    const inCheckNow = moved.san.includes('+');
    const isMateNow = moved.san.includes('#');
    const isCastle = moved.flags.includes('k') || moved.flags.includes('q');
    const isCapture = Boolean(moved.captured);
    const centerSquares = ['d4', 'e4', 'd5', 'e5'];
    const controlsCenter = centerSquares.includes(to);

    const evalStr =
      Math.abs(cpScore) > 5000
        ? cpScore > 0
          ? 'White Mate'
          : 'Black Mate'
        : `${cpScore >= 0 ? '+' : ''}${(cpScore / 100).toFixed(1)}`;

    let situation = 'The position is sharply balanced. Piece activity and central control are key.';
    if (cpScore > 300) situation = 'White holds a strong winning advantage. Stay accurate and convert cleanly.';
    else if (cpScore > 100) situation = 'White enjoys a pleasant positional edge with better coordination.';
    else if (cpScore < -300) situation = 'Black holds a commanding advantage. Look for active counterplay.';
    else if (cpScore < -100) situation = 'Black has a slight edge — prioritize king safety and active pieces.';

    const threat = new Chess(fen).inCheck()
      ? 'Your King is currently in CHECK! You must escape, block, or capture the checking piece immediately.'
      : isMateNow
      ? 'You have a forced checkmate available right now!'
      : 'Watch your opponent’s loose pieces and maintain solid back-rank and king protection.';

    let explanation = `Playing ${moved.san} improves your piece coordination and maintains strong pressure.`;
    if (isMateNow) explanation = `${moved.san} delivers immediate checkmate and wins the game!`;
    else if (isCastle) explanation = `${moved.san} tucks your King into safety and connects your Rooks immediately.`;
    else if (isCapture) explanation = `${moved.san} captures an enemy ${(moved.captured || 'piece').toUpperCase()} and improves the material balance.`;
    else if (inCheckNow) explanation = `${moved.san} puts the enemy King in check with tempo, seizing the initiative.`;
    else if (controlsCenter) explanation = `${moved.san} fights directly for central space, expanding your piece mobility.`;

    return {
      situation,
      threat,
      recommendedMoveSan: moved.san,
      recommendedFrom: from,
      recommendedTo: to,
      explanation,
      evaluation: evalStr,
      cpScore,
    };
  }

  getReadyState(): boolean {
    return this.ready && !this.failed;
  }
}

export const stockfishService = new StockfishService();
