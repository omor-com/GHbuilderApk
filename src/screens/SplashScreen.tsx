import React, { useEffect, useState } from 'react';

interface SplashScreenProps {
  isOfflineMode: boolean;
  durationMs: number;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({
  isOfflineMode,
  durationMs,
}) => {
  const [mounted, setMounted] = useState(false);
  const [progress, setProgress] = useState(5);

  useEffect(() => {
    const enterTimer = window.requestAnimationFrame(() => {
      setMounted(true);
    });

    const start = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - start;
      const pct = Math.min(100, Math.max(5, (elapsed / durationMs) * 100));
      setProgress(pct);
      if (elapsed < durationMs) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(enterTimer);
      window.cancelAnimationFrame(rafId);
    };
  }, [durationMs]);

  return (
    <div className="relative w-full h-full bg-[var(--bg)] flex flex-col items-center justify-center px-8 py-7 select-none">
      <div
        className={`flex flex-col items-center max-w-[360px] transition-all duration-300 ${
          mounted ? 'opacity-100 scale-100' : 'opacity-0 scale-80'
        }`}
      >
        <div
          className="w-28 h-28 rounded-[30px] bg-[#FEFDFD] border border-[var(--outline)] shadow-md flex items-center justify-center animate-splash-halo"
        >
          <img
            src="/assets/images/gh_triangle_mark.png"
            alt="GHbuilder"
            className="w-[68px] h-[68px] object-contain"
          />
        </div>

        <h1 className="font-display text-[34px] leading-[40px] tracking-[-0.5px] font-bold text-[var(--on-surface)] mt-[26px]">
          GHbuilder
        </h1>

        <p className="text-[15px] leading-[22px] text-[var(--on-surface-variant)] text-center mt-1.5">
          Build Smarter. Faster.
        </p>
      </div>

      <div className="absolute bottom-12 left-0 right-0 flex flex-col items-center px-8">
        <div className="w-full max-w-[320px] flex flex-col items-center gap-3">
          <div className="w-full h-1 rounded-full bg-[var(--surface-variant)] overflow-hidden">
            <div
              className="h-full rounded-full transition-[width] duration-75 ease-linear"
              style={{
                width: `${progress}%`,
                backgroundColor: isOfflineMode ? 'var(--on-surface)' : '#105EFD',
              }}
            />
          </div>

          <p className="text-[13.5px] leading-[19px] text-[var(--on-surface-variant)] text-center">
            {isOfflineMode
              ? 'Offline mode • Opening Arcade…'
              : 'Loading GHbuilder…'}
          </p>
        </div>
      </div>
    </div>
  );
};
