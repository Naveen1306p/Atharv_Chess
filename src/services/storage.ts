import { AppSettings, PlayerProfile, SavedGame } from '../types/chess';
import { ACHIEVEMENTS } from '../data/achievements';

const SETTINGS_KEY = 'chess_legends_settings_v1';
const PROFILE_KEY = 'chess_legends_profile_v1';

export const DEFAULT_SETTINGS: AppSettings = {
  boardMode: '3d',
  themeId: 'classic-wooden',
  pieceStyle2D: 'classic',
  soundEnabled: true,
  soundVolume: 0.72,
  musicEnabled: false,
  musicVolume: 0.35,
  animationsEnabled: true,
  showCoordinates: true,
  showLegalMoves: true,
  autoFlipLocal: false,
  cameraAngle: 'default',
  uiMode: 'dark',
  language: 'en',
  highContrast: false,
  reducedMotion: false,
};

export function createDefaultProfile(): PlayerProfile {
  const today = new Date().toISOString().slice(0, 10);
  return {
    name: 'Grandmaster Guest',
    avatar: '♔',
    rating: 1200,
    xp: 0,
    level: 1,
    streak: 0,
    bestStreak: 0,
    lastPlayedDate: today,
    totalGames: 0,
    wins: 0,
    losses: 0,
    draws: 0,
    completedChallenges: {},
    completedLessons: [],
    unlockedAchievements: [],
    favoriteThemes: ['classic-wooden', 'luxury-gold'],
    dailyChallengeDate: today,
    dailyChallengeCompleted: false,
    ratingHistory: [{ date: today, rating: 1200 }],
    gameHistory: [],
  };
}

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: AppSettings) {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore storage quota errors
  }
}

export function loadProfile(): PlayerProfile {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (!raw) return createDefaultProfile();
    const parsed = JSON.parse(raw);
    return { ...createDefaultProfile(), ...parsed };
  } catch {
    return createDefaultProfile();
  }
}

export function saveProfile(profile: PlayerProfile) {
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  } catch {
    // ignore storage quota errors
  }
}

export function xpForNextLevel(level: number): number {
  return 250 + (level - 1) * 150;
}

export function addXpToProfile(profile: PlayerProfile, amount: number): { profile: PlayerProfile; leveledUp: boolean } {
  let xp = profile.xp + amount;
  let level = profile.level;
  let leveledUp = false;
  while (xp >= xpForNextLevel(level)) {
    xp -= xpForNextLevel(level);
    level += 1;
    leveledUp = true;
  }
  return {
    profile: { ...profile, xp, level },
    leveledUp,
  };
}

export function checkAndUnlockAchievements(
  profile: PlayerProfile,
  context?: { aiLevelWon?: number; wonByCheckmate?: boolean; playedOnline?: boolean }
): { profile: PlayerProfile; newlyUnlocked: string[] } {
  const unlocked = new Set(profile.unlockedAchievements);
  const newlyUnlocked: string[] = [];

  const tryUnlock = (id: string) => {
    if (!unlocked.has(id)) {
      unlocked.add(id);
      newlyUnlocked.push(id);
    }
  };

  if (profile.wins >= 1) tryUnlock('first-victory');
  if (context?.wonByCheckmate) tryUnlock('checkmate-artist');
  if (profile.totalGames >= 10) tryUnlock('ten-games');
  if (profile.streak >= 3) tryUnlock('hot-streak');
  if (context?.aiLevelWon && context.aiLevelWon >= 3) tryUnlock('beat-casual');
  if (context?.aiLevelWon && context.aiLevelWon >= 4) tryUnlock('beat-intermediate');
  if (context?.aiLevelWon && context.aiLevelWon >= 5) tryUnlock('beat-advanced');
  if (context?.aiLevelWon && context.aiLevelWon >= 8) tryUnlock('beat-grandmaster');
  if (context?.playedOnline) tryUnlock('online-debut');

  const solvedCount = Object.keys(profile.completedChallenges).length;
  if (solvedCount >= 5) tryUnlock('puzzle-novice');
  if (solvedCount >= 20) tryUnlock('puzzle-adept');
  if (solvedCount >= 50) tryUnlock('puzzle-master');

  if (profile.completedLessons.length >= 3) tryUnlock('student-of-game');
  if (profile.completedLessons.length >= 12) tryUnlock('academy-graduate');

  let updated = { ...profile, unlockedAchievements: Array.from(unlocked) };
  let bonusXp = 0;
  for (const id of newlyUnlocked) {
    const ach = ACHIEVEMENTS.find((a) => a.id === id);
    if (ach) bonusXp += ach.xpReward;
  }
  if (bonusXp > 0) {
    updated = addXpToProfile(updated, bonusXp).profile;
  }
  return { profile: updated, newlyUnlocked };
}

export function recordGameInProfile(
  profile: PlayerProfile,
  game: SavedGame,
  aiLevelWon?: number,
  wonByCheckmate?: boolean
): { profile: PlayerProfile; newlyUnlocked: string[]; leveledUp: boolean } {
  const today = new Date().toISOString().slice(0, 10);
  const wins = profile.wins + (game.result === 'win' ? 1 : 0);
  const losses = profile.losses + (game.result === 'loss' ? 1 : 0);
  const draws = profile.draws + (game.result === 'draw' ? 1 : 0);
  const streak = game.result === 'win' ? profile.streak + 1 : game.result === 'loss' ? 0 : profile.streak;
  const bestStreak = Math.max(profile.bestStreak, streak);

  let ratingDelta = 0;
  if (game.result === 'win') ratingDelta = game.opponentElo ? Math.max(8, Math.min(35, Math.round((game.opponentElo - profile.rating) / 25 + 18))) : 16;
  else if (game.result === 'loss') ratingDelta = game.opponentElo ? Math.min(-6, Math.max(-28, Math.round((game.opponentElo - profile.rating) / 30 - 12))) : -12;
  else ratingDelta = 2;

  const newRating = Math.max(400, profile.rating + ratingDelta);
  const xpGain = game.result === 'win' ? 95 : game.result === 'draw' ? 50 : 25;

  const baseProfile: PlayerProfile = {
    ...profile,
    totalGames: profile.totalGames + 1,
    wins,
    losses,
    draws,
    streak,
    bestStreak,
    rating: newRating,
    lastPlayedDate: today,
    ratingHistory: [...profile.ratingHistory.slice(-24), { date: today, rating: newRating }],
    gameHistory: [game, ...profile.gameHistory.slice(0, 49)],
  };

  const { profile: xpProfile, leveledUp } = addXpToProfile(baseProfile, xpGain);
  const { profile: finalProfile, newlyUnlocked } = checkAndUnlockAchievements(xpProfile, {
    aiLevelWon,
    wonByCheckmate,
    playedOnline: game.mode === 'online',
  });

  saveProfile(finalProfile);
  return { profile: finalProfile, newlyUnlocked, leveledUp };
}
