export enum ArcadeGame {
  DINO_DASH = 'DINO_DASH',
  SKY_BALLOON = 'SKY_BALLOON',
  CLASSIC_SNAKE = 'CLASSIC_SNAKE',
  MERGE_2048 = 'MERGE_2048',
}

export interface ArcadeGameMeta {
  id: ArcadeGame;
  title: string;
  subtitle: string;
  badge: string;
}

export const ARCADE_GAMES: ArcadeGameMeta[] = [
  {
    id: ArcadeGame.DINO_DASH,
    title: 'Dino Dash',
    subtitle: 'Browser-style endless runner. Jump cacti and dodge flying birds.',
    badge: 'RUNNER',
  },
  {
    id: ArcadeGame.SKY_BALLOON,
    title: 'Sky Balloon',
    subtitle: 'Play-style hot air balloon flight. Collect stars and avoid storms.',
    badge: 'ARCADE',
  },
  {
    id: ArcadeGame.CLASSIC_SNAKE,
    title: 'Classic Snake',
    subtitle: 'Steer the neon serpent, grab glowing orbs, and beat your record.',
    badge: 'RETRO',
  },
  {
    id: ArcadeGame.MERGE_2048,
    title: '2048 Merge',
    subtitle: 'Slide and combine matching numbers to forge the 2048 tile.',
    badge: 'PUZZLE',
  },
];

export interface ArcadeHighScores {
  dinoBest: number;
  balloonBest: number;
  snakeBest: number;
  merge2048Best: number;
}

export type AppDestination =
  | { type: 'Booting' }
  | { type: 'Splash'; isOfflineMode: boolean; durationMs: number }
  | { type: 'WebPortal' }
  | { type: 'OfflineArcade' }
  | { type: 'PlayingGame'; game: ArcadeGame };
