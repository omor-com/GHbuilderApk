import React from 'react';
import {
  Footprints,
  Globe,
  Grid2x2,
  Plane,
  Play,
  Route,
  Trophy,
  Volume2,
  VolumeX,
  WifiOff,
} from 'lucide-react';
import { OnlineRestoredBanner } from '../components/OnlineRestoredBanner';
import { ARCADE_GAMES, ArcadeGame, ArcadeGameMeta, ArcadeHighScores } from '../types/app';

interface OfflineArcadeScreenProps {
  isOnline: boolean;
  showOnlineBanner: boolean;
  highScores: ArcadeHighScores;
  isSoundMuted: boolean;
  onToggleSound: () => void;
  onLaunchGame: (game: ArcadeGame) => void;
  onSwitchToWebPortal: () => void;
  onDismissOnlineBanner: () => void;
}

function getGameIcon(game: ArcadeGame) {
  switch (game) {
    case ArcadeGame.DINO_DASH:
      return Footprints;
    case ArcadeGame.SKY_BALLOON:
      return Plane;
    case ArcadeGame.CLASSIC_SNAKE:
      return Route;
    case ArcadeGame.MERGE_2048:
      return Grid2x2;
  }
}

function getBestScore(game: ArcadeGame, highScores: ArcadeHighScores): number {
  switch (game) {
    case ArcadeGame.DINO_DASH:
      return highScores.dinoBest;
    case ArcadeGame.SKY_BALLOON:
      return highScores.balloonBest;
    case ArcadeGame.CLASSIC_SNAKE:
      return highScores.snakeBest;
    case ArcadeGame.MERGE_2048:
      return highScores.merge2048Best;
  }
}

export const OfflineArcadeScreen: React.FC<OfflineArcadeScreenProps> = ({
  isOnline,
  showOnlineBanner,
  highScores,
  isSoundMuted,
  onToggleSound,
  onLaunchGame,
  onSwitchToWebPortal,
  onDismissOnlineBanner,
}) => {
  return (
    <div className="w-full h-full flex flex-col bg-[var(--bg)] overflow-hidden">
      {/* Crisp Minimal Monochrome Header */}
      <header className="w-full bg-[var(--surface)] shrink-0">
        <div className="w-full h-14 px-3 sm:px-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <div className="w-[34px] h-[34px] rounded-full bg-[var(--surface-variant)] flex items-center justify-center shrink-0">
              <WifiOff className="w-[18px] h-[18px] text-[var(--on-surface)]" />
            </div>
            <h1 className="font-display text-[17px] sm:text-[19px] leading-[24px] font-bold text-[var(--on-surface)] truncate">
              Offline Arcade
            </h1>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={onToggleSound}
              aria-label={isSoundMuted ? 'Sound Muted' : 'Sound On'}
              className="w-10 h-10 rounded-full flex items-center justify-center text-[var(--on-surface)] hover:bg-[var(--surface-variant)] transition cursor-pointer shrink-0"
              data-testid="arcade_sound_toggle"
            >
              {isSoundMuted ? (
                <VolumeX className="w-5 h-5" />
              ) : (
                <Volume2 className="w-5 h-5" />
              )}
            </button>

            {isOnline && (
              <button
                type="button"
                onClick={onSwitchToWebPortal}
                className="h-10 px-3 rounded-xl bg-[var(--on-surface)] text-[var(--surface)] text-[13px] sm:text-sm font-semibold flex items-center gap-1.5 hover:opacity-90 active:scale-[0.98] transition cursor-pointer whitespace-nowrap shrink-0"
                data-testid="arcade_open_web_button"
              >
                <Globe className="w-4 h-4 shrink-0" />
                <span className="whitespace-nowrap">GHbuilder</span>
              </button>
            )}
          </div>
        </div>
        <div className="w-full h-px bg-[var(--outline)]" />
      </header>

      {/* Non-intrusive Online Restored Banner */}
      <OnlineRestoredBanner
        visible={showOnlineBanner}
        onOpenApp={onSwitchToWebPortal}
        onDismiss={onDismissOnlineBanner}
      />

      {/* Responsive Game Grid */}
      <main className="flex-1 overflow-y-auto flex justify-center">
        <div className="w-full max-w-[840px] p-4 flex flex-col gap-3">
          <div className="py-1 flex flex-col gap-1">
            <h2 className="font-display text-[22px] leading-[28px] font-bold text-[var(--on-surface)]">
              Play while you&apos;re offline
            </h2>
            <p className="text-[13.5px] leading-[19px] text-[var(--on-surface-variant)]">
              Four smooth classic games in English. When internet returns, you&apos;ll receive a notification without leaving your game.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pb-4">
            {ARCADE_GAMES.map((gameMeta) => (
              <MonochromeGameCard
                key={gameMeta.id}
                game={gameMeta}
                bestScore={getBestScore(gameMeta.id, highScores)}
                onPlay={() => onLaunchGame(gameMeta.id)}
              />
            ))}
          </div>
        </div>
      </main>
    </div>
  );
};

interface MonochromeGameCardProps {
  game: ArcadeGameMeta;
  bestScore: number;
  onPlay: () => void;
}

const MonochromeGameCard: React.FC<MonochromeGameCardProps> = ({
  game,
  bestScore,
  onPlay,
}) => {
  const Icon = getGameIcon(game.id);

  return (
    <div
      onClick={onPlay}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onPlay();
        }
      }}
      className="rounded-[20px] bg-[var(--surface)] border border-[var(--outline)] p-[18px] flex flex-col gap-3 text-left hover:border-[var(--on-surface-variant)] transition-colors cursor-pointer"
      data-testid={`game_card_${game.id.toLowerCase()}`}
    >
      <div className="flex items-center justify-between">
        <div className="w-12 h-12 rounded-[14px] bg-[var(--on-surface)] flex items-center justify-center shrink-0">
          <Icon className="w-[26px] h-[26px] text-[var(--surface)]" />
        </div>

        <div className="rounded-[10px] bg-[var(--surface-variant)] px-2.5 py-1.5 flex items-center gap-1.5">
          <Trophy className="w-3.5 h-3.5 text-[var(--on-surface)]" />
          <span className="font-mono-label text-[11px] font-bold text-[var(--on-surface)]">
            BEST {bestScore}
          </span>
        </div>
      </div>

      <div className="flex flex-col gap-1 flex-1">
        <span className="font-mono-label text-[11px] font-bold text-[var(--on-surface-variant)]">
          {game.badge}
        </span>
        <h3 className="font-display text-[19px] leading-[25px] font-bold text-[var(--on-surface)]">
          {game.title}
        </h3>
        <p className="text-[13.5px] leading-[19px] text-[var(--on-surface-variant)]">
          {game.subtitle}
        </p>
      </div>

      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onPlay();
        }}
        className="w-full h-12 rounded-[14px] bg-[var(--on-surface)] text-[var(--surface)] font-semibold text-sm flex items-center justify-center gap-1.5 hover:opacity-90 active:scale-[0.98] transition cursor-pointer"
        data-testid={`play_${game.id.toLowerCase()}_button`}
      >
        <Play className="w-5 h-5 fill-current" />
        <span>Play</span>
      </button>
    </div>
  );
};
