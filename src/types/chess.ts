import { Square, PieceSymbol, Color } from 'chess.js';

export type ViewId =
  | 'menu'
  | 'play'
  | 'computer'
  | 'local'
  | 'multiplayer'
  | 'academy'
  | 'challenges'
  | 'openings'
  | 'coach'
  | 'history'
  | 'leaderboard'
  | 'achievements'
  | 'settings'
  | 'profile';

export type BoardMode = '3d' | '2d';
export type PieceStyle2D = 'classic' | 'royal' | 'modern' | 'neo';
export type GameModeType = 'ai' | 'local' | 'online';
export type CameraAngle = 'default' | 'top' | 'side' | 'cinematic';

export type ThemeId =
  | 'classic-wooden'
  | 'luxury-gold'
  | 'marble'
  | 'royal'
  | 'dark-knight'
  | 'neon-cyber'
  | 'fantasy-magic'
  | 'ice-kingdom'
  | 'fire-kingdom'
  | 'space'
  | 'medieval'
  | 'modern-minimal';

export interface ChessTheme {
  id: ThemeId;
  name: string;
  tagline: string;
  unlockLevel: number;
  ui: {
    accent: string;
    accentSecondary: string;
    accentGlow: string;
    bgPrimary: string;
    bgSecondary: string;
    panelBg: string;
    panelBorder: string;
    textPrimary: string;
    textMuted: string;
  };
  board2D: {
    light: string;
    dark: string;
    border: string;
    lastMove: string;
    selected: string;
    check: string;
    coordLight: string;
    coordDark: string;
  };
  board3D: {
    lightColor: string;
    darkColor: string;
    frameColor: string;
    frameMetalness: number;
    frameRoughness: number;
    whitePieceColor: string;
    blackPieceColor: string;
    pieceMetalness: number;
    pieceRoughness: number;
    pieceClearcoat: number;
    backgroundTop: string;
    backgroundBottom: string;
    fogColor: string;
    ambientColor: string;
    ambientIntensity: number;
    keyLightColor: string;
    keyLightIntensity: number;
    rimLightColor: string;
    rimLightIntensity: number;
    textureType: 'wood' | 'marble' | 'metal' | 'cyber' | 'ice' | 'fire' | 'stone' | 'space' | 'royal';
  };
  soundProfile: 'classic' | 'heavy' | 'crystal' | 'cyber' | 'stone';
}

export interface AILevel {
  level: number;
  name: string;
  title: string;
  elo: number;
  skillLevel: number; // Stockfish 0..20
  depth: number;
  moveTimeMs: number;
  randomness: number; // probability of subtle inaccuracy for lower levels
  avatar: string;
  description: string;
}

export interface TimeControl {
  id: string;
  label: string;
  category: 'Bullet' | 'Blitz' | 'Rapid' | 'Classical' | 'Custom' | 'Untimed';
  initialSeconds: number;
  incrementSeconds: number;
}

export interface MoveRecord {
  san: string;
  from: Square;
  to: Square;
  color: Color;
  piece: PieceSymbol;
  captured?: PieceSymbol;
  promotion?: PieceSymbol;
  fen: string;
  timestamp: number;
}

export interface SavedGame {
  id: string;
  date: string;
  mode: GameModeType;
  opponentName: string;
  opponentElo?: number;
  playerColor: Color;
  result: 'win' | 'loss' | 'draw';
  reason: string;
  moves: string[];
  pgn: string;
  timeControlLabel: string;
  themeId: ThemeId;
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: string;
  xpReward: number;
  category: 'gameplay' | 'puzzles' | 'learning' | 'multiplayer' | 'mastery';
}

export interface PlayerProfile {
  name: string;
  avatar: string;
  rating: number;
  xp: number;
  level: number;
  streak: number;
  bestStreak: number;
  lastPlayedDate: string;
  totalGames: number;
  wins: number;
  losses: number;
  draws: number;
  completedChallenges: Record<string, { stars: number; completedAt: string }>;
  completedLessons: string[];
  unlockedAchievements: string[];
  favoriteThemes: ThemeId[];
  dailyChallengeDate: string;
  dailyChallengeCompleted: boolean;
  ratingHistory: { date: string; rating: number }[];
  gameHistory: SavedGame[];
}

export interface AppSettings {
  boardMode: BoardMode;
  themeId: ThemeId;
  pieceStyle2D: PieceStyle2D;
  soundEnabled: boolean;
  soundVolume: number;
  musicEnabled: boolean;
  musicVolume: number;
  animationsEnabled: boolean;
  showCoordinates: boolean;
  showLegalMoves: boolean;
  autoFlipLocal: boolean;
  cameraAngle: CameraAngle;
  uiMode: 'dark' | 'light';
  language: 'en' | 'es' | 'fr' | 'de' | 'hi';
  highContrast: boolean;
  reducedMotion: boolean;
}

export interface LessonStep {
  title: string;
  instruction: string;
  explanation: string;
  fen: string;
  highlightSquares?: Square[];
  expectedMove?: { from: Square; to: Square; promotion?: PieceSymbol };
}

export interface Lesson {
  id: string;
  title: string;
  category: 'Basics' | 'Pieces' | 'Special Moves' | 'Rules' | 'Tactics' | 'Strategy';
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  duration: string;
  description: string;
  steps: LessonStep[];
}

export interface Challenge {
  id: string;
  number: number;
  academy: 'Beginner' | 'Intermediate' | 'Advanced' | 'Expert' | 'Master';
  type:
    | 'Mate in 1'
    | 'Mate in 2'
    | 'Mate in 3'
    | 'Win Material'
    | 'Best Move'
    | 'Save Your King'
    | 'Tactical Puzzle'
    | 'Endgame'
    | 'Opening';
  title: string;
  instruction: string;
  fen: string;
  solution: string[]; // UCI or SAN moves alternating player/opponent
  hints: [string, string, string];
  xpReward: number;
  difficulty: number; // 1..5
}

export interface OpeningMoveExplanation {
  san: string;
  comment: string;
}

export interface ChessOpening {
  id: string;
  name: string;
  eco: string;
  category: string;
  description: string;
  moves: OpeningMoveExplanation[];
  principles: string[];
  pros: string[];
  cons: string[];
}

export interface CoachHint {
  situation: string;
  threat: string;
  recommendedMoveSan: string;
  recommendedFrom: Square;
  recommendedTo: Square;
  explanation: string;
  evaluation: string;
  cpScore: number;
}

export interface CoachTopic {
  id: string;
  category: 'Tactics' | 'Strategy' | 'Opening' | 'Defense' | 'Attack' | 'Mistakes' | 'Checkmate Patterns';
  title: string;
  summary: string;
  tips: string[];
  exampleFen: string;
  exampleNote: string;
}

export interface MultiplayerRoomState {
  roomId: string;
  players: {
    w?: { id: string; name: string; avatar: string };
    b?: { id: string; name: string; avatar: string };
  };
  fen: string;
  turn: Color;
  moves: string[];
  timeControlSeconds: number;
  incrementSeconds: number;
  clocks: { w: number; b: number };
  status: 'waiting' | 'playing' | 'ended';
  winner?: Color | 'draw';
  endReason?: string;
  drawOfferBy?: Color | null;
}
