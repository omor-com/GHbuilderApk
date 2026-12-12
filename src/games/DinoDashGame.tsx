import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, Play, RotateCcw } from 'lucide-react';
import { soundEffects } from '../data/soundEffects';

interface DinoDashGameProps {
  bestScore: number;
  onScoreCommitted: (score: number) => void;
}

interface DinoObstacle {
  x: number;
  width: number;
  height: number;
  yOffsetFromGround: number;
  isBird: boolean;
  count: number;
}

interface DesertCloud {
  x: number;
  yFraction: number;
  width: number;
}

interface GroundBump {
  x: number;
  width: number;
  yOffset: number;
}

function drawPixelDino(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  isDucking: boolean,
  isAirborne: boolean,
  strideFrame: number,
  inkColor: string,
  eyeColor: string
) {
  ctx.fillStyle = inkColor;
  if (isDucking) {
    ctx.fillRect(x, y + h * 0.25, w * 0.62, h * 0.48);
    ctx.fillRect(x + w * 0.56, y + h * 0.08, w * 0.42, h * 0.46);
    ctx.fillRect(x - w * 0.14, y + h * 0.3, w * 0.18, h * 0.22);
    ctx.fillStyle = eyeColor;
    ctx.fillRect(x + w * 0.74, y + h * 0.18, w * 0.08, h * 0.14);
    ctx.fillStyle = inkColor;
    const leg1H = strideFrame === 0 ? h * 0.3 : h * 0.16;
    const leg2H = strideFrame === 1 ? h * 0.3 : h * 0.16;
    ctx.fillRect(x + w * 0.2, y + h * 0.7, w * 0.12, leg1H);
    ctx.fillRect(x + w * 0.42, y + h * 0.7, w * 0.12, leg2H);
  } else {
    ctx.fillRect(x + w * 0.44, y, w * 0.54, h * 0.3);
    ctx.fillRect(x + w * 0.44, y + h * 0.28, w * 0.38, h * 0.08);
    ctx.fillStyle = eyeColor;
    ctx.fillRect(x + w * 0.6, y + h * 0.08, w * 0.12, h * 0.1);
    ctx.fillStyle = inkColor;
    ctx.fillRect(x + w * 0.36, y + h * 0.26, w * 0.32, h * 0.24);
    ctx.fillRect(x + w * 0.14, y + h * 0.38, w * 0.52, h * 0.36);
    ctx.fillRect(x + w * 0.66, y + h * 0.46, w * 0.18, h * 0.09);
    ctx.fillRect(x - w * 0.08, y + h * 0.36, w * 0.24, h * 0.2);
    ctx.fillRect(x - w * 0.16, y + h * 0.28, w * 0.12, h * 0.16);
    const leftH = isAirborne || strideFrame === 0 ? h * 0.26 : h * 0.14;
    const rightH = isAirborne || strideFrame === 1 ? h * 0.26 : h * 0.14;
    ctx.fillRect(x + w * 0.22, y + h * 0.74, w * 0.14, leftH);
    ctx.fillRect(x + w * 0.46, y + h * 0.74, w * 0.14, rightH);
  }
}

function drawPixelCactus(
  ctx: CanvasRenderingContext2D,
  x: number,
  w: number,
  h: number,
  groundY: number,
  color: string
) {
  const top = groundY - h;
  const stemW = w * 0.36;
  const stemX = x + (w - stemW) / 2;
  ctx.fillStyle = color;
  ctx.fillRect(stemX, top, stemW, h);
  ctx.fillRect(x, top + h * 0.28, w * 0.24, h * 0.3);
  ctx.fillRect(x, top + h * 0.48, stemX - x, h * 0.12);
  ctx.fillRect(x + w * 0.76, top + h * 0.18, w * 0.24, h * 0.32);
  ctx.fillRect(stemX + stemW, top + h * 0.4, x + w * 0.76 - (stemX + stemW), h * 0.12);
}

function drawPixelBird(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  flapUp: boolean,
  color: string
) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y + h * 0.38, w * 0.28, h * 0.24);
  ctx.fillRect(x + w * 0.24, y + h * 0.42, w * 0.56, h * 0.26);
  ctx.fillRect(x + w * 0.78, y + h * 0.48, w * 0.22, h * 0.14);
  if (flapUp) {
    ctx.fillRect(x + w * 0.34, y, w * 0.26, h * 0.44);
  } else {
    ctx.fillRect(x + w * 0.34, y + h * 0.64, w * 0.26, h * 0.42);
  }
}

export const DinoDashGame: React.FC<DinoDashGameProps> = ({
  bestScore,
  onScoreCommitted,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isGameOver, setIsGameOver] = useState(false);
  const [score, setScore] = useState(0);
  const [localBest, setLocalBest] = useState(bestScore);
  const [duckPressed, setDuckPressed] = useState(false);
  const [jumpPressed, setJumpPressed] = useState(false);

  useEffect(() => {
    setLocalBest((prev) => Math.max(prev, bestScore));
  }, [bestScore]);

  const simRef = useRef({
    isPlaying: false,
    dinoY: 0,
    dinoVelocity: 0,
    isDucking: false,
    runTime: 0,
    distanceAcc: 0,
    score: 0,
    localBest: bestScore,
    nextMilestone: 100,
    spawnTimer: 0.7,
    obstacles: [] as DinoObstacle[],
    clouds: [
      { x: 0.22, yFraction: 0.22, width: 60 },
      { x: 0.62, yFraction: 0.34, width: 76 },
      { x: 0.95, yFraction: 0.17, width: 52 },
    ] as DesertCloud[],
    bumps: Array.from({ length: 21 }, (_, i) => ({
      x: i * 32 + Math.random() * 14,
      width: 4 + Math.random() * 10,
      yOffset: 6 + Math.random() * 16,
    })) as GroundBump[],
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
    const isNightPhase = Math.floor(sim.score / 500) % 2 === 1;
    const paperBg = isNightPhase ? '#141416' : '#FFFFFF';
    const inkColor = isNightPhase ? '#F3F4F6' : '#18181B';
    const subtleInk = isNightPhase ? '#52525B' : '#D4D4D8';

    ctx.fillStyle = paperBg;
    ctx.fillRect(0, 0, w, h);

    const groundY = h * 0.78;
    const unitScale = w / 420;

    if (isNightPhase) {
      ctx.fillStyle = 'rgba(243, 244, 246, 0.85)';
      ctx.beginPath();
      ctx.arc(w * 0.82, h * 0.16, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = paperBg;
      ctx.beginPath();
      ctx.arc(w * 0.82 - 5, h * 0.16 - 2, 13, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = subtleInk;
    for (const cloud of sim.clouds) {
      const cx = cloud.x * w;
      const cy = cloud.yFraction * h;
      const cw = cloud.width * unitScale;
      ctx.fillRect(cx, cy, cw, cw * 0.22);
      ctx.fillRect(cx + cw * 0.22, cy - cw * 0.14, cw * 0.5, cw * 0.18);
    }

    ctx.strokeStyle = inkColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, groundY);
    ctx.lineTo(w, groundY);
    ctx.stroke();

    ctx.fillStyle = isNightPhase ? 'rgba(243, 244, 246, 0.45)' : 'rgba(24, 24, 27, 0.45)';
    for (const bump of sim.bumps) {
      const bx = bump.x * unitScale;
      if (bx >= -20 && bx <= w) {
        ctx.fillRect(bx, groundY + bump.yOffset * unitScale, bump.width * unitScale, 2);
      }
    }

    for (const obs of sim.obstacles) {
      const ox = obs.x * w;
      const ow = obs.width * unitScale;
      const oh = obs.height * unitScale;
      const oy = groundY - obs.yOffsetFromGround * unitScale - oh;

      if (obs.isBird) {
        drawPixelBird(
          ctx,
          ox,
          oy,
          ow,
          oh,
          Math.floor(sim.runTime * 7) % 2 === 0,
          inkColor
        );
      } else {
        const singleW = ow / obs.count;
        for (let c = 0; c < obs.count; c++) {
          drawPixelCactus(
            ctx,
            ox + c * singleW,
            singleW * 0.92,
            c === 1 && obs.count > 2 ? oh * 0.8 : oh,
            groundY,
            inkColor
          );
        }
      }
    }

    const dx = 52 * unitScale;
    const ducked = sim.isDucking && sim.dinoY <= 2;
    const dw = (ducked ? 58 : 44) * unitScale;
    const dh = (ducked ? 30 : 54) * unitScale;
    const dy = groundY - sim.dinoY * unitScale - dh;
    const strideFrame = Math.floor(sim.runTime * 12) % 2;

    drawPixelDino(
      ctx,
      dx,
      dy,
      dw,
      dh,
      ducked,
      sim.dinoY > 2,
      strideFrame,
      inkColor,
      paperBg
    );

    ctx.restore();
  }, []);

  const startNewRun = useCallback(() => {
    const sim = simRef.current;
    sim.obstacles = [];
    sim.dinoY = 0;
    sim.dinoVelocity = 0;
    sim.isDucking = false;
    sim.runTime = 0;
    sim.distanceAcc = 0;
    sim.score = 0;
    sim.nextMilestone = 100;
    sim.spawnTimer = 0.6;
    sim.isPlaying = true;
    setScore(0);
    setIsGameOver(false);
    setIsPlaying(true);
  }, []);

  const triggerJump = useCallback(() => {
    const sim = simRef.current;
    if (!sim.isPlaying) {
      startNewRun();
      return;
    }
    if (sim.dinoY <= 2) {
      sim.isDucking = false;
      sim.dinoVelocity = 960;
      soundEffects.playJump();
    }
  }, [startNewRun]);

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

      sim.runTime += dt;
      const speedMultiplier = 1 + Math.min(1.45, sim.score / 500);
      const worldSpeed = 480 * speedMultiplier;

      sim.distanceAcc += dt * 18 * speedMultiplier;
      const newScore = Math.floor(sim.distanceAcc);
      if (newScore !== sim.score) {
        sim.score = newScore;
        setScore(newScore);
        if (newScore > sim.localBest) {
          sim.localBest = newScore;
          setLocalBest(newScore);
        }
        if (newScore >= sim.nextMilestone) {
          sim.nextMilestone += 100;
          soundEffects.playCoin();
        }
      }

      const gravity = sim.isDucking && sim.dinoY > 0 ? 4800 : 2550;
      if (sim.dinoY > 0 || sim.dinoVelocity > 0) {
        sim.dinoY += sim.dinoVelocity * dt;
        sim.dinoVelocity -= gravity * dt;
        if (sim.dinoY <= 0) {
          sim.dinoY = 0;
          sim.dinoVelocity = 0;
        }
      }

      for (const b of sim.bumps) {
        b.x -= worldSpeed * dt * 0.85;
        if (b.x < -24) b.x += 640;
      }

      for (const c of sim.clouds) {
        c.x -= dt * 0.07;
        if (c.x < -0.25) c.x = 1.2;
      }

      sim.spawnTimer -= dt;
      if (sim.spawnTimer <= 0) {
        const allowBirds = sim.score >= 160;
        const spawnBird = allowBirds && Math.random() < 0.28;
        if (spawnBird) {
          const levels = [28, 58, 94];
          const heightLevel = levels[Math.floor(Math.random() * levels.length)];
          sim.obstacles.push({
            x: 1.12,
            width: 48,
            height: 30,
            yOffsetFromGround: heightLevel,
            isBird: true,
            count: 1,
          });
        } else {
          const clusterCount =
            sim.score > 90 && Math.random() < 0.45 ? (Math.random() < 0.5 ? 2 : 3) : 1;
          const isTall = Math.random() < 0.5;
          sim.obstacles.push({
            x: 1.12,
            width: 24 * clusterCount + 6,
            height: isTall ? 66 : 46,
            yOffsetFromGround: 0,
            isBird: false,
            count: clusterCount,
          });
        }
        const minGap = Math.max(0.4, 0.7 / speedMultiplier);
        sim.spawnTimer = minGap + Math.random() * 0.52;
      }

      const virtualWidth = 420;
      const ducked = sim.isDucking && sim.dinoY <= 2;
      const dinoLeft = 52 + 10;
      const dinoWidth = ducked ? 58 : 44;
      const dinoHeight = ducked ? 30 : 54;
      const dinoRight = dinoLeft + dinoWidth - 16;
      const dinoBottom = sim.dinoY + 5;
      const dinoTop = sim.dinoY + dinoHeight - 10;

      const remaining: DinoObstacle[] = [];
      let crashed = false;

      for (const obs of sim.obstacles) {
        const nextX = obs.x - (worldSpeed * dt) / virtualWidth;
        if (nextX < -0.25) continue;
        obs.x = nextX;
        remaining.push(obs);

        const obsLeft = nextX * virtualWidth + 6;
        const obsRight = nextX * virtualWidth + obs.width - 6;
        const obsBottom = obs.yOffsetFromGround + 5;
        const obsTop = obs.yOffsetFromGround + obs.height - 6;

        if (
          dinoRight > obsLeft &&
          dinoLeft < obsRight &&
          dinoTop > obsBottom &&
          dinoBottom < obsTop
        ) {
          crashed = true;
        }
      }
      sim.obstacles = remaining;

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

  // Keyboard controls for desktop
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        triggerJump();
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        e.preventDefault();
        simRef.current.isDucking = true;
        setDuckPressed(true);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        simRef.current.isDucking = false;
        setDuckPressed(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [triggerJump]);

  const touchStartYRef = useRef<number | null>(null);

  return (
    <div className="w-full h-full flex flex-col px-2 py-1.5 gap-2 select-none">
      {/* Compact HUD */}
      <div className="w-full px-1 flex items-center justify-between shrink-0">
        <div className="rounded-[10px] bg-[var(--surface-variant)] px-3 py-1.5">
          <span className="font-mono-label text-xs font-medium text-[var(--on-surface-variant)]">
            HI {String(localBest).padStart(5, '0')}
          </span>
        </div>

        <div className="rounded-[10px] bg-[var(--on-surface)] px-3.5 py-1.5">
          <span className="font-mono-label text-sm font-bold text-[var(--surface)]">
            {String(score).padStart(5, '0')}
          </span>
        </div>
      </div>

      {/* Full-Screen Play Canvas */}
      <div
        ref={containerRef}
        className="relative flex-1 w-full rounded-[18px] border-[1.5px] border-[var(--outline)] overflow-hidden touch-none"
        onPointerDown={(e) => {
          touchStartYRef.current = e.clientY;
          triggerJump();
        }}
        onPointerMove={(e) => {
          if (touchStartYRef.current === null) return;
          const dy = e.clientY - touchStartYRef.current;
          if (dy > 18) {
            simRef.current.isDucking = true;
          } else if (dy < -18) {
            simRef.current.isDucking = false;
            triggerJump();
            touchStartYRef.current = e.clientY;
          }
        }}
        onPointerUp={() => {
          touchStartYRef.current = null;
          simRef.current.isDucking = false;
        }}
        onPointerCancel={() => {
          touchStartYRef.current = null;
          simRef.current.isDucking = false;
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
                {isGameOver ? 'GAME OVER' : 'Dino Dash'}
              </h2>
              <p className="text-[13.5px] leading-[19px] text-[var(--on-surface-variant)] mt-1.5">
                {isGameOver
                  ? `Score ${score}  •  Best ${localBest}`
                  : 'Tap anywhere to jump or hold Duck below to crouch.'}
              </p>
              <button
                type="button"
                onClick={startNewRun}
                className="mt-[18px] h-[54px] px-6 rounded-[14px] bg-[var(--on-surface)] text-[var(--surface)] font-semibold text-base flex items-center gap-1.5 hover:opacity-90 active:scale-[0.98] transition cursor-pointer"
                data-testid="dino_play_button"
              >
                {isGameOver ? (
                  <RotateCcw className="w-5 h-5" />
                ) : (
                  <Play className="w-5 h-5 fill-current" />
                )}
                <span>{isGameOver ? 'Play Again' : 'Start Run'}</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Large Instant Touch-Down Controls */}
      <div className="w-full px-1 flex gap-2.5 shrink-0">
        <button
          type="button"
          onPointerDown={() => {
            setDuckPressed(true);
            simRef.current.isDucking = true;
          }}
          onPointerUp={() => {
            setDuckPressed(false);
            simRef.current.isDucking = false;
          }}
          onPointerLeave={() => {
            setDuckPressed(false);
            simRef.current.isDucking = false;
          }}
          onPointerCancel={() => {
            setDuckPressed(false);
            simRef.current.isDucking = false;
          }}
          className={`flex-1 h-[72px] rounded-[18px] border border-[var(--outline)] flex items-center justify-center gap-2 font-bold text-base transition-colors cursor-pointer touch-none ${
            duckPressed
              ? 'bg-[var(--on-surface)] text-[var(--surface)]'
              : 'bg-[var(--surface-variant)] text-[var(--on-surface)]'
          }`}
          data-testid="dino_duck_button"
        >
          <ArrowDown className="w-[26px] h-[26px]" />
          <span>DUCK</span>
        </button>

        <button
          type="button"
          onPointerDown={() => {
            setJumpPressed(true);
            triggerJump();
          }}
          onPointerUp={() => setJumpPressed(false)}
          onPointerLeave={() => setJumpPressed(false)}
          onPointerCancel={() => setJumpPressed(false)}
          className={`flex-1 h-[72px] rounded-[18px] border border-[var(--outline)] flex items-center justify-center gap-2 font-bold text-base transition-colors cursor-pointer touch-none ${
            jumpPressed
              ? 'bg-[var(--surface-variant)] text-[var(--on-surface)]'
              : 'bg-[var(--on-surface)] text-[var(--surface)]'
          }`}
          data-testid="dino_jump_button"
        >
          <ArrowUp className="w-[26px] h-[26px]" />
          <span>{isPlaying ? 'JUMP' : 'START'}</span>
        </button>
      </div>
    </div>
  );
};
