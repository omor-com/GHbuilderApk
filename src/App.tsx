import { useCallback, useEffect, useRef, useState } from 'react';
import {
  getHighScores,
  getSoundMuted,
  markSplashShown,
  setSoundMuted,
  shouldShowSplash,
  updateGameBestScore,
} from './data/appPreferences';
import { OFFLINE_SPLASH_MS, ONLINE_SPLASH_MS } from './data/constants';
import { isCurrentlyOnline, useNetworkMonitor } from './data/networkMonitor';
import {
  requestNotificationPermissionIfNeeded,
  showOnlineRestoredNotification,
} from './data/notificationHelper';
import { soundEffects } from './data/soundEffects';
import { GameHostScreen } from './screens/GameHostScreen';
import { OfflineArcadeScreen } from './screens/OfflineArcadeScreen';
import { SplashScreen } from './screens/SplashScreen';
import { WebPortalScreen } from './screens/WebPortalScreen';
import { AppDestination, ArcadeGame, ArcadeHighScores } from './types/app';

export function App() {
  const isOnline = useNetworkMonitor();
  const isOnlineRef = useRef(isOnline);
  isOnlineRef.current = isOnline;

  const [destination, setDestination] = useState<AppDestination>({ type: 'Booting' });
  const destinationRef = useRef(destination);
  destinationRef.current = destination;

  const [highScores, setHighScores] = useState<ArcadeHighScores>(() => getHighScores());
  const [isSoundMuted, setIsSoundMuted] = useState<boolean>(() => {
    const muted = getSoundMuted();
    soundEffects.isMuted = muted;
    return muted;
  });
  const [showOnlineBanner, setShowOnlineBanner] = useState(false);

  const launchTimerRef = useRef<number | null>(null);
  const previousOnlineRef = useRef(isOnline);

  const switchToWebPortal = useCallback(() => {
    if (launchTimerRef.current !== null) {
      window.clearTimeout(launchTimerRef.current);
      launchTimerRef.current = null;
    }
    setShowOnlineBanner(false);
    setDestination({ type: 'WebPortal' });
  }, []);

  // Smart splash cooldown launch sequence matching MainViewModel
  useEffect(() => {
    const onlineNow = isCurrentlyOnline();
    const showSplash = shouldShowSplash();

    if (!showSplash) {
      if (onlineNow) {
        setDestination({ type: 'WebPortal' });
      } else {
        setDestination({ type: 'OfflineArcade' });
      }
      return;
    }

    const duration = onlineNow ? ONLINE_SPLASH_MS : OFFLINE_SPLASH_MS;
    setDestination({
      type: 'Splash',
      isOfflineMode: !onlineNow,
      durationMs: duration,
    });

    launchTimerRef.current = window.setTimeout(() => {
      markSplashShown();
      const stillOnline = isOnlineRef.current;

      if (!onlineNow && !stillOnline) {
        setDestination({ type: 'OfflineArcade' });
      } else if (!onlineNow && stillOnline) {
        setDestination({ type: 'OfflineArcade' });
        setShowOnlineBanner(true);
        soundEffects.playOnlineRestored();
        showOnlineRestoredNotification(switchToWebPortal);
      } else if (stillOnline) {
        setDestination({ type: 'WebPortal' });
      } else {
        setDestination({ type: 'OfflineArcade' });
      }
    }, duration);

    return () => {
      if (launchTimerRef.current !== null) {
        window.clearTimeout(launchTimerRef.current);
      }
    };
  }, [switchToWebPortal]);

  // Prompt gracefully for browser notification permission when entering offline arcade
  useEffect(() => {
    if (destination.type === 'OfflineArcade' || destination.type === 'PlayingGame') {
      void requestNotificationPermissionIfNeeded();
    }
  }, [destination.type]);

  // Observe connectivity restoration while user is in Offline Arcade or mid-game
  useEffect(() => {
    const prevOnline = previousOnlineRef.current;
    const dest = destinationRef.current;
    const isInOfflineExperience =
      dest.type === 'OfflineArcade' || dest.type === 'PlayingGame';

    if (!prevOnline && isOnline && isInOfflineExperience) {
      setShowOnlineBanner(true);
      soundEffects.playOnlineRestored();
      showOnlineRestoredNotification(switchToWebPortal);
    }

    if (!isOnline) {
      setShowOnlineBanner(false);
    }

    previousOnlineRef.current = isOnline;
  }, [isOnline, switchToWebPortal]);

  const handleToggleSound = useCallback(() => {
    setIsSoundMuted((prev) => {
      const next = !prev;
      soundEffects.isMuted = next;
      setSoundMuted(next);
      return next;
    });
  }, []);

  const handleOpenOfflineArcade = useCallback(() => {
    if (!isOnlineRef.current) {
      setDestination({ type: 'OfflineArcade' });
    }
  }, []);

  const handleLaunchGame = useCallback((game: ArcadeGame) => {
    setDestination({ type: 'PlayingGame', game });
  }, []);

  const handleExitGameToArcade = useCallback(() => {
    setDestination({ type: 'OfflineArcade' });
  }, []);

  const handleScoreCommitted = useCallback((game: ArcadeGame, score: number) => {
    const updated = updateGameBestScore(game, score);
    setHighScores(updated);
  }, []);

  return (
    <div className="w-full h-full bg-[var(--bg)] text-[var(--on-surface)] overflow-hidden">
      {destination.type === 'Booting' && (
        <div className="w-full h-full bg-[var(--bg)]" />
      )}

      {destination.type === 'Splash' && (
        <SplashScreen
          isOfflineMode={destination.isOfflineMode}
          durationMs={destination.durationMs}
        />
      )}

      {destination.type === 'WebPortal' && (
        <WebPortalScreen
          isOnline={isOnline}
          onOpenOfflineArcade={handleOpenOfflineArcade}
        />
      )}

      {destination.type === 'OfflineArcade' && (
        <OfflineArcadeScreen
          isOnline={isOnline}
          showOnlineBanner={showOnlineBanner}
          highScores={highScores}
          isSoundMuted={isSoundMuted}
          onToggleSound={handleToggleSound}
          onLaunchGame={handleLaunchGame}
          onSwitchToWebPortal={switchToWebPortal}
          onDismissOnlineBanner={() => setShowOnlineBanner(false)}
        />
      )}

      {destination.type === 'PlayingGame' && (
        <GameHostScreen
          game={destination.game}
          highScores={highScores}
          showOnlineBanner={showOnlineBanner}
          isSoundMuted={isSoundMuted}
          onToggleSound={handleToggleSound}
          onScoreCommitted={(score) => handleScoreCommitted(destination.game, score)}
          onBackToArcade={handleExitGameToArcade}
          onSwitchToWebPortal={switchToWebPortal}
          onDismissOnlineBanner={() => setShowOnlineBanner(false)}
        />
      )}
    </div>
  );
}

export default App;
