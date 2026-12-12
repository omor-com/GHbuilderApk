import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Play, RotateCcw, Shield } from 'lucide-react';
import { soundEffects } from '../data/soundEffects';

interface SkyBalloonGameProps {
  bestScore: number;
  onScoreCommitted: (score: number) => void;
}

type BalloonObjectType = 'STAR' | 'SHIELD' | 'STORM_CLOUD' | 'MINE';

interface SkyObject {
  xFraction: number;
  yFraction: number;
  radiusFraction: number;
  speed: number;
  driftSpeed: number;
  type: BalloonObjectType;
}

interface BurstEffect {
  xFraction: number;
  yFraction: number;
  age: number;
}

export const SkyBalloonGame: React.FC<SkyBalloonGameProps> = ({
  bestScore,
  onScoreCommitted,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isGameOver, setIsGameOver] = useState(false);
  const [score, setScore] = useState(0);
  const [localBest, setLocalBest] = useState(bestScore);
  const [hasShield, setHasShield] = useState(false);

  useEffect(() => {
    setLocalBest((prev) => Math.max(prev, bestScore));
  }, [bestScore]);

  const simRef = useRef({
    isPlaying: false,
    score: 0,
    localBest: bestScore,
    hasShield: false,
    targetBalloonX: 0.5,
    balloonX: 0.5,
    balloonTilt: 0,
    balloonY: 0.78,
    altitudeAcc: 0,
    spawnCooldown: 0.45,
    animTime: 0,
    skyScroll: 0,
    objects: [] as SkyObject[],
    bursts: [] as BurstEffect[],
    keysHeld: { left: false, right: false },
  });

  useEffect(() => {
    simRef.current.localBest = Math.max(simRef.current.localBest, bestScore);
  }, [bestScore]);

  const drawFrame = useCallback(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const rect = container.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const targetW = Math.max(1, Math.floor(rect.width * dpr));
    const targetH = Math.max(1, Math.floor(rect.height * dpr));
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = rect.width;
    const h = rect.height;
    ctx.save();
    ctx.scale(dpr, dpr);

    const sim = simRef.current;
    const skyWhite = '#FFFFFF';
    const inkBlack = '#141416';
    const softGray = '#E5E7EB';
    const midGray = '#52525B';
    const brandCobalt = '#105EFD';

    ctx.fillStyle = skyWhite;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = softGray;
    ctx.lineWidth = 1;
    ctx.setLineDash([12, 14]);
    for (let i = 0; i <= 4; i++) {
      const lineY = (i * 0.25 + sim.skyScroll) * h;
      if (lineY >= 0 && lineY <= h) {
        ctx.beginPath();
        ctx.moveTo(0, lineY);
        ctx.lineTo(w, lineY);
        ctx.stroke();
      }
    }
    ctx.setLineDash([]);

    for (const b of sim.bursts) {
      const alpha = Math.max(0, Math.min(1, 1 - b.age / 0.4));
      const r = (0.03 + b.age * 0.16) * w;
      ctx.strokeStyle = `rgba(20, 20, 22, ${alpha * 0.4})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(b.xFraction * w, b.yFraction * h, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    for (const item of sim.objects) {
      const cx = item.xFraction * w;
      const cy = item.yFraction * h;
      const r = item.radiusFraction * w;

      if (item.type === 'STAR') {
        ctx.fillStyle = inkBlack;
        ctx.beginPath();
        ctx.moveTo(cx, cy - r);
        ctx.lineTo(cx + r, cy);
        ctx.lineTo(cx, cy + r);
        ctx.lineTo(cx - r, cy);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = skyWhite;
        ctx.beginPath();
        ctx.arc(cx, cy, r * 0.26, 0, Math.PI * 2);
        ctx.fill();
      } else if (item.type === 'SHIELD') {
        ctx.fillStyle = 'rgba(16, 94, 253, 0.14)';
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = brandCobalt;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.stroke();
      } else if (item.type === 'STORM_CLOUD') {
        ctx.fillStyle = midGray;
        ctx.beginPath();
        ctx.arc(cx - r * 0.42, cy + r * 0.08, r * 0.65, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = inkBlack;
        ctx.beginPath();
        ctx.arc(cx, cy - r * 0.12, r * 0.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = midGray;
        ctx.beginPath();
        ctx.arc(cx + r * 0.42, cy + r * 0.08, r * 0.62, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = skyWhite;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(cx + r * 0.05, cy + r * 0.28);
        ctx.lineTo(cx - r * 0.16, cy + r * 0.72);
        ctx.lineTo(cx + r * 0.04, cy + r * 0.72);
        ctx.lineTo(cx - r * 0.12, cy + r * 1.12);
        ctx.stroke();
      } else {
        ctx.fillStyle = inkBlack;
        ctx.beginPath();
        ctx.arc(cx, cy, r * 0.64, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = skyWhite;
        ctx.beginPath();
        ctx.arc(cx, cy, r * 0.24, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = inkBlack;
        ctx.lineWidth = 2.5;
        for (let k = 0; k < 4; k++) {
          const ang = k * (Math.PI / 2) + sim.animTime * 2.2;
          const dx = Math.cos(ang) * r * 0.95;
          const dy = Math.sin(ang) * r * 0.95;
          ctx.beginPath();
          ctx.moveTo(cx - dx, cy - dy);
          ctx.lineTo(cx + dx, cy + dy);
          ctx.stroke();
        }
      }
    }

    const bx = sim.balloonX * w;
    const by = sim.balloonY * h;
    const br = Math.min(w, h * 0.65) * 0.082;
    const tiltPx = sim.balloonTilt * 0.8;

    if (sim.hasShield) {
      ctx.fillStyle = 'rgba(16, 94, 253, 0.10)';
      ctx.beginPath();
      ctx.arc(bx, by + br * 0.15, br * 1.65, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = brandCobalt;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(bx, by + br * 0.15, br * 1.65, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.strokeStyle = inkBlack;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(bx - br * 0.45, by + br * 0.72);
    ctx.lineTo(bx - br * 0.22 - tiltPx * 0.2, by + br * 1.32);
    ctx.moveTo(bx + br * 0.45, by + br * 0.72);
    ctx.lineTo(bx + br * 0.22 - tiltPx * 0.2, by + br * 1.32);
    ctx.stroke();

    const flameR = br * (0.16 + 0.05 * Math.abs(Math.sin(sim.animTime * 12)));
    ctx.fillStyle = inkBlack;
    ctx.beginPath();
    ctx.arc(bx, by + br * 1.08, flameR, 0, Math.PI * 2);
    ctx.fill();

    // Basket
    ctx.fillStyle = inkBlack;
    const basketX = bx - br * 0.28 - tiltPx * 0.2;
    const basketY = by + br * 1.3;
    const basketW = br * 0.56;
    const basketH = br * 0.4;
    ctx.beginPath();
    ctx.roundRect(basketX, basketY, basketW, basketH, 4);
    ctx.fill();

    // Balloon body
    ctx.fillStyle = inkBlack;
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = skyWhite;
    ctx.beginPath();
    ctx.ellipse(bx, by, br * 0.52, br * 0.96, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = inkBlack;
    ctx.beginPath();
    ctx.ellipse(bx, by, br * 0.24, br * 0.98, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = inkBlack;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.stroke();

    ctx.restore();
  }, []);

  const startFlight = useCallback(() => {
    const sim = simRef.current;
    sim.objects = [];
    sim.bursts = [];
    sim.targetBalloonX = 0.5;
    sim.balloonX = 0.5;
    sim.balloonTilt = 0;
    sim.altitudeAcc = 0;
    sim.score = 0;
    sim.hasShield = false;
    sim.spawnCooldown = 0.4;
    sim.isPlaying = true;
    setScore(0);
    setHasShield(false);
    setIsGameOver(false);
    setIsPlaying(true);
  }, []);

  useEffect(() => {
    drawFrame();
    const observer = new ResizeObserver(() => drawFrame());
    if (containerRef.current) observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, [drawFrame]);

  useEffect(() => {
    if (!isPlaying) {
      drawFrame();
      return;
    }

    let rafId = 0;
    let lastTime = 0;

    const step = (now: number) => {
      const sim = simRef.current;
      if (!sim.isPlaying) return;

      if (lastTime === 0) {
        lastTime = now;
        rafId = window.requestAnimationFrame(step);
        return;
      }

      const dt = Math.min(0.035, Math.max(0, (now - lastTime) / 1000));
      lastTime = now;

      sim.animTime += dt;
      const difficulty = 1 + Math.min(1.45, sim.score / 600);

      if (sim.keysHeld.left) {
        sim.targetBalloonX = Math.max(0.08, sim.targetBalloonX - dt * 0.85);
      }
      if (sim.keysHeld.right) {
        sim.targetBalloonX = Math.min(0.92, sim.targetBalloonX + dt * 0.85);
      }

      const dx = sim.targetBalloonX - sim.balloonX;
      sim.balloonX = Math.max(
        0.08,
        Math.min(0.92, sim.balloonX + dx * Math.min(1, 20 * dt))
      );
      sim.balloonTilt = Math.max(-14, Math.min(14, dx * 48));
      sim.skyScroll = (sim.skyScroll + dt * 0.24 * difficulty) % 0.25;

      sim.altitudeAcc += dt * 14;
      if (sim.altitudeAcc >= 1) {
        const gained = Math.floor(sim.altitudeAcc);
        sim.altitudeAcc -= gained;
        sim.score += gained;
        setScore(sim.score);
        if (sim.score > sim.localBest) {
          sim.localBest = sim.score;
          setLocalBest(sim.score);
        }
      }

      sim.bursts = sim.bursts
        .map((b) => ({ ...b, age: b.age + dt }))
        .filter((b) => b.age < 0.4);

      sim.spawnCooldown -= dt;
      if (sim.spawnCooldown <= 0) {
        const roll = Math.random();
        let type: BalloonObjectType;
        if (roll < 0.08 && !sim.hasShield) {
          type = 'SHIELD';
        } else if (roll < 0.42) {
          type = 'STAR';
        } else if (roll < 0.72) {
          type = 'STORM_CLOUD';
        } else {
          type = 'MINE';
        }

        const radiusMap: Record<BalloonObjectType, number> = {
          STAR: 0.042,
          SHIELD: 0.048,
          STORM_CLOUD: 0.068,
          MINE: 0.052,
        };

        sim.objects.push({
          xFraction: 0.12 + Math.random() * 0.76,
          yFraction: -0.1,
          radiusFraction: radiusMap[type],
          speed: (0.31 + Math.random() * 0.14) * difficulty,
          driftSpeed: type === 'MINE' ? (Math.random() - 0.5) * 0.14 : 0,
          type,
        });

        sim.spawnCooldown = Math.max(0.24, 0.52 / difficulty);
      }

      const remaining: SkyObject[] = [];
      let crashed = false;

      for (const item of sim.objects) {
        const ny = item.yFraction + item.speed * dt;
        const nx = Math.max(0.08, Math.min(0.92, item.xFraction + item.driftSpeed * dt));
        if (ny > 1.15) continue;

        item.xFraction = nx;
        item.yFraction = ny;

        const dist = Math.hypot(sim.balloonX - nx, (sim.balloonY - ny) * 1.32);
        const hitThreshold = 0.058 + item.radiusFraction * 0.85;

        if (dist < hitThreshold) {
          if (item.type === 'STAR') {
            sim.score += 15;
            setScore(sim.score);
            if (sim.score > sim.localBest) {
              sim.localBest = sim.score;
              setLocalBest(sim.score);
            }
            sim.bursts.push({ xFraction: nx, yFraction: ny, age: 0 });
            soundEffects.playCoin();
            continue;
          } else if (item.type === 'SHIELD') {
            sim.hasShield = true;
            setHasShield(true);
            sim.bursts.push({ xFraction: nx, yFraction: ny, age: 0 });
            soundEffects.playMerge();
            continue;
          } else {
            if (sim.hasShield) {
              sim.hasShield = false;
              setHasShield(false);
              sim.bursts.push({ xFraction: sim.balloonX, yFraction: sim.balloonY, age: 0 });
              soundEffects.playJump();
              continue;
            } else {
              crashed = true;
              break;
            }
          }
        }
        remaining.push(item);
      }

      sim.objects = remaining;

      if (crashed) {
        sim.isPlaying = false;
        setIsPlaying(false);
        setIsGameOver(true);
        soundEffects.playGameOver();
        onScoreCommitted(sim.score);
        drawFrame();
        return;
      }

      drawFrame();
      rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [isPlaying, drawFrame, onScoreCommitted]);

  // Keyboard support for desktop
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        simRef.current.keysHeld.left = true;
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        simRef.current.keysHeld.right = true;
      } else if ((e.code === 'Space' || e.code === 'Enter') && !simRef.current.isPlaying) {
        e.preventDefault();
        startFlight();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        simRef.current.keysHeld.left = false;
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        simRef.current.keysHeld.right = false;
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [startFlight]);

  const isDraggingRef = useRef(false);

  const updateTargetFromClientX = (clientX: number) => {
    const container = containerRef.current;
    if (!container || !simRef.current.isPlaying) return;
    const rect = container.getBoundingClientRect();
    const frac = (clientX - rect.left) / rect.width;
    simRef.current.targetBalloonX = Math.max(0.08, Math.min(0.92, frac));
  };

  return (
    <div className="w-full h-full flex flex-col px-2 py-1.5 gap-2 select-none">
      {/* HUD */}
      <div className="w-full px-1 flex items-center justify-between shrink-0">
        <div className="rounded-[10px] bg-[var(--surface-variant)] px-3 py-1.5">
          <span className="font-mono-label text-xs font-medium text-[var(--on-surface-variant)]">
            BEST {localBest}
          </span>
        </div>

        {hasShield && (
          <div className="rounded-[10px] border border-[var(--on-surface)] bg-[var(--surface)] px-2.5 py-1 flex items-center gap-1">
            <Shield className="w-4 h-4 text-[#105EFD]" />
            <span className="font-mono-label text-[11px] font-bold text-[var(--on-surface)]">
              SHIELD
            </span>
          </div>
        )}

        <div className="rounded-[10px] bg-[var(--on-surface)] px-3.5 py-1.5">
          <span className="font-mono-label text-sm font-bold text-[var(--surface)]">
            SCORE {score}
          </span>
        </div>
      </div>

      {/* Full-Screen Sky Canvas */}
      <div
        ref={containerRef}
        className="relative flex-1 w-full rounded-[18px] border-[1.5px] border-[var(--outline)] overflow-hidden touch-none"
        onPointerDown={(e) => {
          isDraggingRef.current = true;
          updateTargetFromClientX(e.clientX);
        }}
        onPointerMove={(e) => {
          if (isDraggingRef.current) {
            updateTargetFromClientX(e.clientX);
          }
        }}
        onPointerUp={() => {
          isDraggingRef.current = false;
        }}
        onPointerCancel={() => {
          isDraggingRef.current = false;
        }}
      >
        <canvas ref={canvasRef} className="w-full h-full block" />

        {!isPlaying && (
          <div
            className="absolute inset-0 bg-black/42 flex items-center justify-center p-6"
            onPointerDown={(e) => e.stopPropagation()}
          >
            <div className="rounded-[22px] bg-[var(--surface)] border border-[var(--outline)] px-7 py-5.5 flex flex-col items-center text-center max-w-xs">
              <h2 className="font-display text-[22px] leading-[28px] font-bold text-[var(--on-surface)]">
                {isGameOver ? 'Storm Hit!' : 'Sky Balloon'}
              </h2>
              <p className="text-[13.5px] leading-[19px] text-[var(--on-surface-variant)] mt-1.5">
                {isGameOver
                  ? `Score ${score}  •  Best ${localBest}`
                  : 'Drag or tap anywhere in the sky to glide.'}
              </p>
              <button
                type="button"
                onClick={startFlight}
                className="mt-[18px] h-[54px] px-6 rounded-[14px] bg-[var(--on-surface)] text-[var(--surface)] font-semibold text-base flex items-center gap-1.5 hover:opacity-90 active:scale-[0.98] transition cursor-pointer"
                data-testid="balloon_play_button"
              >
                {isGameOver ? (
                  <RotateCcw className="w-5 h-5" />
                ) : (
                  <Play className="w-5 h-5 fill-current" />
                )}
                <span>{isGameOver ? 'Fly Again' : 'Launch'}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
