import React, { useMemo, useState } from 'react';
import { Chess, Color, Square } from 'chess.js';
import { ChessTheme, PieceStyle2D } from '../../types/chess';
import { Piece2D } from '../pieces/Piece2D';

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'];

interface ChessBoard2DProps {
  fen: string;
  theme: ChessTheme;
  pieceStyle: PieceStyle2D;
  orientation?: Color;
  interactive?: boolean;
  showCoordinates?: boolean;
  showLegalMoves?: boolean;
  lastMove?: { from: Square; to: Square } | null;
  hintMove?: { from: Square; to: Square } | null;
  highlightSquares?: Square[];
  onMove: (from: Square, to: Square) => void;
}

export const ChessBoard2D: React.FC<ChessBoard2DProps> = ({
  fen,
  theme,
  pieceStyle,
  orientation = 'w',
  interactive = true,
  showCoordinates = true,
  showLegalMoves = true,
  lastMove,
  hintMove,
  highlightSquares = [],
  onMove,
}) => {
  const [selectedSquare, setSelectedSquare] = useState<Square | null>(null);
  const [dragFrom, setDragFrom] = useState<Square | null>(null);

  const chess = useMemo(() => {
    try {
      return new Chess(fen);
    } catch {
      return new Chess();
    }
  }, [fen]);

  const legalTargets = useMemo(() => {
    if (!selectedSquare) return new Map<Square, boolean>();
    const map = new Map<Square, boolean>();
    const moves = chess.moves({ square: selectedSquare, verbose: true });
    for (const m of moves) {
      map.set(m.to, Boolean(m.captured));
    }
    return map;
  }, [chess, selectedSquare]);

  const checkedKingSquare = useMemo(() => {
    if (!chess.inCheck()) return null;
    const turn = chess.turn();
    const board = chess.board();
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const piece = board[r][c];
        if (piece && piece.type === 'k' && piece.color === turn) {
          return `${FILES[c]}${8 - r}` as Square;
        }
      }
    }
    return null;
  }, [chess]);

  const displayFiles = orientation === 'w' ? FILES : [...FILES].reverse();
  const displayRanks = orientation === 'w' ? RANKS : [...RANKS].reverse();

  const handleSquareClick = (sq: Square) => {
    if (!interactive) return;
    if (selectedSquare && legalTargets.has(sq)) {
      onMove(selectedSquare, sq);
      setSelectedSquare(null);
      return;
    }
    const piece = chess.get(sq);
    if (piece && piece.color === chess.turn()) {
      setSelectedSquare((prev) => (prev === sq ? null : sq));
    } else {
      setSelectedSquare(null);
    }
  };

  return (
    <div
      className="board-2d-shell"
      style={{ borderColor: theme.board2D.border }}
    >
      <div className="board-2d-grid">
        {displayRanks.map((rank, rIdx) =>
          displayFiles.map((file, fIdx) => {
            const sq = `${file}${rank}` as Square;
            const fileIndex = FILES.indexOf(file);
            const rankIndex = Number(rank);
            const isLight = (fileIndex + rankIndex) % 2 === 1;
            const piece = chess.get(sq);
            const isSelected = selectedSquare === sq;
            const isLast = lastMove && (lastMove.from === sq || lastMove.to === sq);
            const isHint = hintMove && (hintMove.from === sq || hintMove.to === sq);
            const isCustomHighlight = highlightSquares.includes(sq);
            const isCheck = checkedKingSquare === sq;
            const isLegal = showLegalMoves && legalTargets.has(sq);
            const isCapture = legalTargets.get(sq) === true;

            let bgOverlay = '';
            if (isCustomHighlight) bgOverlay = 'rgba(56, 189, 248, 0.35)';
            if (isLast) bgOverlay = theme.board2D.lastMove;
            if (isHint) bgOverlay = 'rgba(16, 185, 129, 0.52)';
            if (isSelected) bgOverlay = theme.board2D.selected;
            if (isCheck) bgOverlay = theme.board2D.check;

            return (
              <div
                key={sq}
                className={`sq-cell ${isCheck ? 'sq-check-pulse' : ''}`}
                style={{
                  backgroundColor: isLight ? theme.board2D.light : theme.board2D.dark,
                }}
                onClick={() => handleSquareClick(sq)}
                onDragOver={(e) => {
                  if (interactive) e.preventDefault();
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  if (!interactive || !dragFrom) return;
                  if (dragFrom !== sq) {
                    onMove(dragFrom, sq);
                  }
                  setDragFrom(null);
                  setSelectedSquare(null);
                }}
              >
                {bgOverlay && (
                  <div
                    style={{
                      position: 'absolute',
                      inset: 0,
                      background: bgOverlay,
                      pointerEvents: 'none',
                      zIndex: 1,
                    }}
                  />
                )}

                {showCoordinates && fIdx === 0 && (
                  <span
                    style={{
                      position: 'absolute',
                      top: 3,
                      left: 4,
                      fontSize: '0.68rem',
                      fontWeight: 700,
                      color: isLight ? theme.board2D.coordLight : theme.board2D.coordDark,
                      pointerEvents: 'none',
                      zIndex: 2,
                    }}
                  >
                    {rank}
                  </span>
                )}

                {showCoordinates && rIdx === 7 && (
                  <span
                    style={{
                      position: 'absolute',
                      bottom: 2,
                      right: 4,
                      fontSize: '0.68rem',
                      fontWeight: 700,
                      color: isLight ? theme.board2D.coordLight : theme.board2D.coordDark,
                      pointerEvents: 'none',
                      zIndex: 2,
                    }}
                  >
                    {file}
                  </span>
                )}

                {isLegal && !isCapture && <div className="sq-legal-dot" />}
                {isLegal && isCapture && <div className="sq-capture-ring" />}

                {piece && (
                  <div
                    className="sq-piece-wrap"
                    draggable={interactive && piece.color === chess.turn()}
                    onDragStart={(e) => {
                      if (!interactive || piece.color !== chess.turn()) {
                        e.preventDefault();
                        return;
                      }
                      setDragFrom(sq);
                      setSelectedSquare(sq);
                    }}
                    onDragEnd={() => setDragFrom(null)}
                  >
                    <Piece2D type={piece.type} color={piece.color} style={pieceStyle} />
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
