import { ArcadeGame, ArcadeHighScores } from '../types/app';

const STORAGE_KEY = 'ghbuilder_prefs';

// 2.5 hours cooldown before showing the splash loading screen again
export const SPLASH_COOLDOWN_MS = 2 * 60 * 60 * 1000 + 30 * 60 * 1000;

interface StoredPrefs {
  lastSplashTimestampMs: number;
  soundMuted: boolean;
  highScores: ArcadeHighScores;
}

const DEFAULT_PREFS: StoredPrefs = {
  lastSplashTimestampMs: 0,
  soundMuted: false,
  highScores: {
    dinoBest: 0,
    balloonBest: 0,
    snakeBest: 0,
    merge2048Best: 0,
  },
};

function readPrefs(): StoredPrefs {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PREFS;
    const parsed = JSON.parse(raw) as Partial<StoredPrefs>;
    return {
      lastSplashTimestampMs:
        typeof parsed.lastSplashTimestampMs === 'number' ? parsed.lastSplashTimestampMs : 0,
      soundMuted: Boolean(parsed.soundMuted),
      highScores: {
        dinoBest: parsed.highScores?.dinoBest ?? 0,
        balloonBest: parsed.highScores?.balloonBest ?? 0,
        snakeBest: parsed.highScores?.snakeBest ?? 0,
        merge2048Best: parsed.highScores?.merge2048Best ?? 0,
      },
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

function writePrefs(prefs: StoredPrefs): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors
  }
}

export function shouldShowSplash(nowMs: number = Date.now()): boolean {
  const prefs = readPrefs();
  if (prefs.lastSplashTimestampMs <= 0) return true;
  return nowMs - prefs.lastSplashTimestampMs >= SPLASH_COOLDOWN_MS;
}

export function markSplashShown(nowMs: number = Date.now()): void {
  const prefs = readPrefs();
  prefs.lastSplashTimestampMs = nowMs;
  writePrefs(prefs);
}

export function getHighScores(): ArcadeHighScores {
  return readPrefs().highScores;
}

export function getSoundMuted(): boolean {
  return readPrefs().soundMuted;
}

export function setSoundMuted(muted: boolean): void {
  const prefs = readPrefs();
  prefs.soundMuted = muted;
  writePrefs(prefs);
}

export function updateGameBestScore(game: ArcadeGame, score: number): ArcadeHighScores {
  const prefs = readPrefs();
  switch (game) {
    case ArcadeGame.DINO_DASH:
      if (score > prefs.highScores.dinoBest) prefs.highScores.dinoBest = score;
      break;
    case ArcadeGame.SKY_BALLOON:
      if (score > prefs.highScores.balloonBest) prefs.highScores.balloonBest = score;
      break;
    case ArcadeGame.CLASSIC_SNAKE:
      if (score > prefs.highScores.snakeBest) prefs.highScores.snakeBest = score;
      break;
    case ArcadeGame.MERGE_2048:
      if (score > prefs.highScores.merge2048Best) prefs.highScores.merge2048Best = score;
      break;
  }
  writePrefs(prefs);
  return { ...prefs.highScores };
}
