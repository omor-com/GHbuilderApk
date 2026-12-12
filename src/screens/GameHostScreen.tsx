import React from 'react';
import { ArrowLeft, Volume2, VolumeX } from 'lucide-react';
import { OnlineRestoredBanner } from '../components/OnlineRestoredBanner';
import { ClassicSnakeGame } from '../games/ClassicSnakeGame';
import { DinoDashGame } from '../games/DinoDashGame';
import { Merge2048Game } from '../games/Merge2048Game';
import { SkyBalloonGame } from '../games/SkyBalloonGame';
import { ARCADE_GAMES, ArcadeGame, ArcadeHighScores } from '../types/app';

interface GameHostScreenProps {
  game: ArcadeGame;
  highScores: ArcadeHighScores;
  showOnlineBanner: boolean;
  isSoundMuted: boolean;
  onToggleSound: () => void;
  onScoreCommitted: (score: number) => void;
  onBackToArcade: () => void;
  onSwitchToWebPortal: () => void;
  onDismissOnlineBanner: () => void;
}

export const GameHostScreen: React.FC<GameHostScreenProps> = ({
  game,
  highScores,
  showOnlineBanner,
  isSoundMuted,
  onToggleSound,
  onScoreCommitted,
  onBackToArcade,
  onSwitchToWebPortal,
  onDismissOnlineBanner,
}) => {
  const gameTitle = ARCADE_GAMES.find((g) => g.id === game)?.title ?? '';

  return (
    <div className="w-full h-full flex flex-col bg-[var(--bg)] overflow-hidden">
      <header className="w-full bg-[var(--surface)] shrink-0">
        <div className="w-full h-12 px-1 flex items-center justify-between">
          <div className="flex items-center min-w-0">
            <button
              type="button"
              onClick={onBackToArcade}
              aria-label="Back to Offline Arcade"
              className="w-11 h-11 rounded-full flex items-center justify-center text-[var(--on-surface)] hover:bg-[var(--surface-variant)] transition cursor-pointer shrink-0"
              data-testid="game_back_button"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <span className="text-base font-bold text-[var(--on-surface)] ml-0.5 truncate">
              {gameTitle}
            </span>
          </div>

          <button
            type="button"
            onClick={onToggleSound}
            aria-label={isSoundMuted ? 'Sound Muted' : 'Sound On'}
            className="w-11 h-11 rounded-full flex items-center justify-center text-[var(--on-surface)] hover:bg-[var(--surface-variant)] transition cursor-pointer shrink-0"
            data-testid="game_sound_toggle"
          >
            {isSoundMuted ? (
              <VolumeX className="w-5 h-5" />
            ) : (
              <Volume2 className="w-5 h-5" />
            )}
          </button>
        </div>
        <div className="w-full h-px bg-[var(--outline)]" />
      </header>

      {/* Full-screen game container with floating non-intrusive online notification overlay */}
      <div className="relative flex-1 w-full overflow-hidden">
        {game === ArcadeGame.DINO_DASH && (
          <DinoDashGame
            bestScore={highScores.dinoBest}
            onScoreCommitted={onScoreCommitted}
          />
        )}
        {game === ArcadeGame.SKY_BALLOON && (
          <SkyBalloonGame
            bestScore={highScores.balloonBest}
            onScoreCommitted={onScoreCommitted}
          />
        )}
        {game === ArcadeGame.CLASSIC_SNAKE && (
          <ClassicSnakeGame
            bestScore={highScores.snakeBest}
            onScoreCommitted={onScoreCommitted}
          />
        )}
        {game === ArcadeGame.MERGE_2048 && (
          <Merge2048Game
            bestScore={highScores.merge2048Best}
            onScoreCommitted={onScoreCommitted}
          />
        )}

        {/* Floating overlay so the game canvas never resizes or interrupts gameplay */}
        <div className="absolute top-0 left-0 right-0 z-30 pointer-events-none">
          <div className="pointer-events-auto">
            <OnlineRestoredBanner
              visible={showOnlineBanner}
              onOpenApp={onSwitchToWebPortal}
              onDismiss={onDismissOnlineBanner}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
