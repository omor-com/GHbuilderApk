import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Play,
  RotateCcw,
} from 'lucide-react';
import { soundEffects } from '../data/soundEffects';

interface ClassicSnakeGameProps {
  bestScore: number;
  onScoreCommitted: (score: number) => void;
}

type SnakeDir = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';

interface GridPoint {
  x: number;
  y: number;
}

const COLS = 16;

function isOpposite(a: SnakeDir, b: SnakeDir): boolean {
  return (
    (a === 'UP' && b === 'DOWN') ||
    (a === 'DOWN' && b === 'UP') ||
    (a === 'LEFT' && b === 'RIGHT') ||
    (a === 'RIGHT' && b === 'LEFT')
  );
}

function spawnPoint(occupied: GridPoint[], rowCount: number): GridPoint {
  const occupiedSet = new Set(occupied.map((p) => `${p.x},${p.y}`));
  const free: GridPoint[] = [];
  for (let x = 0; x < COLS; x++) {
    for (let y = 0; y < rowCount; y++) {
      if (!occupiedSet.has(`${x},${y}`)) {
        free.push({ x, y });
      }
    }
  }
  if (free.length === 0) return { x: 0, y: 0 };
  return free[Math.floor(Math.random() * free.length)];
}

export const ClassicSnakeGame: React.FC<ClassicSnakeGameProps> = ({
  bestScore,
  onScoreCommitted,
}) => {
  const boardContainerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [rows, setRows] = useState(20);
  const [boardSize, setBoardSize] = useState({ width: 320, height: 400 });
  const [isPlaying, setIsPlaying] = useState(false);
  const [isGameOver, setIsGameOver] = useState(false);
  const [score, setScore] = useState(0);
  const [localBest, setLocalBest] = useState(bestScore);

  useEffect(() => {
    setLocalBest((prev) => Math.max(prev, bestScore));
  }, [bestScore]);

  const simRef = useRef({
    rows: 20,
    snake: [
      { x: 8, y: 10 },
      { x: 7, y: 10 },
      { x: 6, y: 10 },
    ] as GridPoint[],
    prevSnake: [
      { x: 8, y: 10 },
      { x: 7, y: 10 },
      { x: 6, y: 10 },
    ] as GridPoint[],
    currentDir: 'RIGHT' as SnakeDir,
    dirQueue: [] as SnakeDir[],
    food: { x: 12, y: 10 } as GridPoint,
    bonusStar: null as GridPoint | null,
    bonusTicksLeft: 0,
    isPlaying: false,
    score: 0,
    localBest: bestScore,
    stepProgress: 1,
    pulseTime: 0,
  });

  useEffect(() => {
    simRef.current.localBest = Math.max(simRef.current.localBest, bestScore);
  }, [bestScore]);

  const drawFrame = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    const w = boardSize.width;
    const h = boardSize.height;
    const targetW = Math.max(1, Math.floor(w * dpr));
    const targetH = Math.max(1, Math.floor(h * dpr));
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.scale(dpr, dpr);

    const sim = simRef.current;
    const cell = w / COLS;
    const inkBlack = '#141416';
    const gridLine = '#F1F3F4';
    const brandCobalt = '#105EFD';

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = gridLine;
    ctx.lineWidth = 1;
    for (let x = 1; x < COLS; x++) {
      const px = x * cell;
      ctx.beginPath();
      ctx.moveTo(px, 0);
      ctx.lineTo(px, h);
      ctx.stroke();
    }
    for (let y = 1; y < sim.rows; y++) {
      const py = y * cell;
      ctx.beginPath();
      ctx.moveTo(0, py);
      ctx.lineTo(w, py);
      ctx.stroke();
    }

    // Food orb
    const fx = (sim.food.x + 0.5) * cell;
    const fy = (sim.food.y + 0.5) * cell;
    const pulse = 1 + 0.14 * Math.sin(sim.pulseTime);
    ctx.fillStyle = 'rgba(20, 20, 22, 0.14)';
    ctx.beginPath();
    ctx.arc(fx, fy, cell * 0.44 * pulse, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = inkBlack;
    ctx.beginPath();
    ctx.arc(fx, fy, cell * 0.34, 0, Math.PI * 2);
    ctx.fill();

    // Bonus orb
    if (sim.bonusStar) {
      const bx = (sim.bonusStar.x + 0.5) * cell;
      const by = (sim.bonusStar.y + 0.5) * cell;
      ctx.fillStyle = 'rgba(16, 94, 253, 0.18)';
      ctx.beginPath();
      ctx.arc(bx, by, cell * 0.48 * pulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = brandCobalt;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(bx, by, cell * 0.36, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Interpolated smooth snake
    sim.snake.forEach((pt, index) => {
      const prevPt = sim.prevSnake[index] ?? pt;
      const interpX = prevPt.x + (pt.x - prevPt.x) * sim.stepProgress;
      const interpY = prevPt.y + (pt.y - prevPt.y) * sim.stepProgress;
      const pad = cell * 0.06;
      const segAlpha = index === 0 ? 1 : Math.max(0.48, 1 - index * 0.02);

      ctx.fillStyle = `rgba(20, 20, 22, ${segAlpha})`;
      ctx.beginPath();
      ctx.roundRect(
        interpX * cell + pad,
        interpY * cell + pad,
        cell - pad * 2,
        cell - pad * 2,
        cell * 0.34
      );
      ctx.fill();

      if (index === 0) {
        const cx = (interpX + 0.5) * cell;
        const cy = (interpY + 0.5) * cell;
        const eyeR = cell * 0.1;
        const eyeDelta = cell * 0.18;
        ctx.fillStyle = '#FFFFFF';
        if (sim.currentDir === 'UP' || sim.currentDir === 'DOWN') {
          const ey = cy + (sim.currentDir === 'UP' ? -eyeDelta * 0.6 : eyeDelta * 0.6);
          ctx.beginPath();
          ctx.arc(cx - eyeDelta, ey, eyeR, 0, Math.PI * 2);
          ctx.arc(cx + eyeDelta, ey, eyeR, 0, Math.PI * 2);
          ctx.fill();
        } else {
          const ex = cx + (sim.currentDir === 'LEFT' ? -eyeDelta * 0.6 : eyeDelta * 0.6);
          ctx.beginPath();
          ctx.arc(ex, cy - eyeDelta, eyeR, 0, Math.PI * 2);
          ctx.arc(ex, cy + eyeDelta, eyeR, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    });

    ctx.restore();
  }, [boardSize]);

  // Measure available board space dynamically
  useEffect(() => {
    const updateDimensions = () => {
      const container = boardContainerRef.current;
      if (!container) return;
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const maxBoardW = Math.min(rect.width, 520);
      const cellSize = maxBoardW / COLS;
      const computedRows = Math.max(14, Math.min(28, Math.floor(rect.height / cellSize)));

      const activeRows = simRef.current.isPlaying ? simRef.current.rows : computedRows;
      if (!simRef.current.isPlaying && computedRows !== simRef.current.rows) {
        simRef.current.rows = computedRows;
        setRows(computedRows);
      }

      const fittedCell = Math.min(maxBoardW / COLS, rect.height / activeRows);
      setBoardSize({
        width: Math.floor(fittedCell * COLS),
        height: Math.floor(fittedCell * activeRows),
      });
    };

    updateDimensions();
    const observer = new ResizeObserver(updateDimensions);
    if (boardContainerRef.current) observer.observe(boardContainerRef.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    drawFrame();
  }, [boardSize, rows, drawFrame]);

  const startNewGame = useCallback(() => {
    const sim = simRef.current;
    const centerY = Math.max(2, Math.min(sim.rows - 3, Math.floor(sim.rows / 2)));
    const initial = [
      { x: 7, y: centerY },
      { x: 6, y: centerY },
      { x: 5, y: centerY },
    ];
    sim.snake = initial;
    sim.prevSnake = initial.map((p) => ({ ...p }));
    sim.currentDir = 'RIGHT';
    sim.dirQueue = [];
    sim.food = spawnPoint(initial, sim.rows);
    sim.bonusStar = null;
    sim.bonusTicksLeft = 0;
    sim.score = 0;
    sim.stepProgress = 1;
    sim.isPlaying = true;
    setScore(0);
    setIsGameOver(false);
    setIsPlaying(true);
  }, []);

  const requestDir = useCallback((next: SnakeDir) => {
    const sim = simRef.current;
    if (!sim.isPlaying) return;
    const lastPlanned =
      sim.dirQueue.length > 0 ? sim.dirQueue[sim.dirQueue.length - 1] : sim.currentDir;
    if (next !== lastPlanned && !isOpposite(next, lastPlanned) && sim.dirQueue.length < 3) {
      sim.dirQueue.push(next);
    }
  }, []);

  useEffect(() => {
    if (!isPlaying) {
      drawFrame();
      return;
    }

    let rafId = 0;
    let lastTime = 0;
    let stepTimer = 0;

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

      sim.pulseTime += dt * 4.5;
      const stepDuration = Math.max(0.08, 0.155 - Math.floor(sim.score / 30) * 0.004);
      stepTimer += dt;

      while (stepTimer >= stepDuration && sim.isPlaying) {
        stepTimer -= stepDuration;
        if (sim.dirQueue.length > 0) {
          sim.currentDir = sim.dirQueue.shift()!;
        }

        const head = sim.snake[0];
        let nextHead: GridPoint;
        switch (sim.currentDir) {
          case 'UP':
            nextHead = { x: head.x, y: head.y - 1 };
            break;
          case 'DOWN':
            nextHead = { x: head.x, y: head.y + 1 };
            break;
          case 'LEFT':
            nextHead = { x: head.x - 1, y: head.y };
            break;
          case 'RIGHT':
            nextHead = { x: head.x + 1, y: head.y };
            break;
        }

        const hitWall =
          nextHead.x < 0 || nextHead.x >= COLS || nextHead.y < 0 || nextHead.y >= sim.rows;
        const ateFood = nextHead.x === sim.food.x && nextHead.y === sim.food.y;
        const bodyToCheck = ateFood ? sim.snake : sim.snake.slice(0, -1);
        const hitSelf = bodyToCheck.some((p) => p.x === nextHead.x && p.y === nextHead.y);

        if (hitWall || hitSelf) {
          sim.isPlaying = false;
          setIsPlaying(false);
          setIsGameOver(true);
          soundEffects.playGameOver();
          onScoreCommitted(sim.score);
          drawFrame();
          return;
        }

        sim.prevSnake = sim.snake;
        const updatedSnake = [nextHead, ...(ateFood ? sim.snake : sim.snake.slice(0, -1))];
        sim.snake = updatedSnake;

        if (ateFood) {
          sim.score += 10;
          setScore(sim.score);
          if (sim.score > sim.localBest) {
            sim.localBest = sim.score;
            setLocalBest(sim.score);
          }
          soundEffects.playCoin();
          sim.food = spawnPoint(updatedSnake, sim.rows);
          if (!sim.bonusStar && sim.score % 50 === 0) {
            sim.bonusStar = spawnPoint([...updatedSnake, sim.food], sim.rows);
            sim.bonusTicksLeft = 40;
          }
        }

        if (sim.bonusStar && nextHead.x === sim.bonusStar.x && nextHead.y === sim.bonusStar.y) {
          sim.score += 30;
          setScore(sim.score);
          if (sim.score > sim.localBest) {
            sim.localBest = sim.score;
            setLocalBest(sim.score);
          }
          soundEffects.playMerge();
          sim.bonusStar = null;
          sim.bonusTicksLeft = 0;
        } else if (sim.bonusStar) {
          sim.bonusTicksLeft -= 1;
          if (sim.bonusTicksLeft <= 0) {
            sim.bonusStar = null;
          }
        }
      }

      sim.stepProgress = Math.max(0, Math.min(1, stepTimer / stepDuration));
      drawFrame();
      rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [isPlaying, drawFrame, onScoreCommitted]);

  // Keyboard support
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      switch (e.code) {
        case 'ArrowUp':
        case 'KeyW':
          e.preventDefault();
          requestDir('UP');
          break;
        case 'ArrowDown':
        case 'KeyS':
          e.preventDefault();
          requestDir('DOWN');
          break;
        case 'ArrowLeft':
        case 'KeyA':
          e.preventDefault();
          requestDir('LEFT');
          break;
        case 'ArrowRight':
        case 'KeyD':
          e.preventDefault();
          requestDir('RIGHT');
          break;
        case 'Space':
        case 'Enter':
          if (!simRef.current.isPlaying) {
            e.preventDefault();
            startNewGame();
          }
          break;
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [requestDir, startNewGame]);

  const swipeStartRef = useRef<{ x: number; y: number; handled: boolean } | null>(null);

  return (
    <div className="w-full h-full flex flex-col items-center px-2 py-1.5 gap-2 select-none">
      {/* Ultra-compact HUD */}
      <div className="w-full px-1 flex items-center justify-between shrink-0">
        <div className="rounded-[10px] bg-[var(--surface-variant)] px-3 py-1.5">
          <span className="font-mono-label text-xs font-medium text-[var(--on-surface-variant)]">
            BEST {localBest}
          </span>
        </div>

        <div className="rounded-[10px] bg-[var(--on-surface)] px-3.5 py-1.5">
          <span className="font-mono-label text-sm font-bold text-[var(--surface)]">
            SCORE {score}
          </span>
        </div>
      </div>

      {/* Dynamic Rectangular Board */}
      <div
        ref={boardContainerRef}
        className="flex-1 w-full flex items-center justify-center min-h-0"
      >
        <div
          className="relative rounded-[18px] border-[1.5px] border-[var(--outline)] overflow-hidden touch-none"
          style={{ width: boardSize.width, height: boardSize.height }}
          onPointerDown={(e) => {
            swipeStartRef.current = { x: e.clientX, y: e.clientY, handled: false };
          }}
          onPointerMove={(e) => {
            const st = swipeStartRef.current;
            if (!st || st.handled || !simRef.current.isPlaying) return;
            const dx = e.clientX - st.x;
            const dy = e.clientY - st.y;
            if (Math.abs(dx) > 18 || Math.abs(dy) > 18) {
              st.handled = true;
              if (Math.abs(dx) > Math.abs(dy)) {
                requestDir(dx > 0 ? 'RIGHT' : 'LEFT');
              } else {
                requestDir(dy > 0 ? 'DOWN' : 'UP');
              }
            }
          }}
          onPointerUp={() => {
            swipeStartRef.current = null;
          }}
          onPointerCancel={() => {
            swipeStartRef.current = null;
          }}
        >
          <canvas
            ref={canvasRef}
            style={{ width: boardSize.width, height: boardSize.height }}
            className="block"
          />

          {!isPlaying && (
            <div
              className="absolute inset-0 bg-black/42 flex items-center justify-center p-6"
              onPointerDown={(e) => e.stopPropagation()}
            >
              <div className="rounded-[22px] bg-[var(--surface)] border border-[var(--outline)] px-7 py-5.5 flex flex-col items-center text-center max-w-xs">
                <h2 className="font-display text-[22px] leading-[28px] font-bold text-[var(--on-surface)]">
                  {isGameOver ? 'Game Over' : 'Classic Snake'}
                </h2>
                <p className="text-[13.5px] leading-[19px] text-[var(--on-surface-variant)] mt-1.5">
                  {isGameOver
                    ? `Score ${score}  •  Best ${localBest}`
                    : 'Swipe the board or tap the large arrow pads below.'}
                </p>
                <button
                  type="button"
                  onClick={startNewGame}
                  className="mt-[18px] h-[54px] px-6 rounded-[14px] bg-[var(--on-surface)] text-[var(--surface)] font-semibold text-base flex items-center gap-1.5 hover:opacity-90 active:scale-[0.98] transition cursor-pointer"
                  data-testid="snake_play_button"
                >
                  {isGameOver ? (
                    <RotateCcw className="w-5 h-5" />
                  ) : (
                    <Play className="w-5 h-5 fill-current" />
                  )}
                  <span>{isGameOver ? 'Play Again' : 'Start Game'}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Large Ergonomic Arcade D-Pad */}
      <div className="w-full max-w-[520px] px-2 py-0.5 flex flex-col items-center gap-2 shrink-0">
        <SnakeControlPad
          ariaLabel="Move Up"
          onPress={() => requestDir('UP')}
          className="w-[36%] h-14 sm:h-16"
          testId="snake_up_button"
        >
          <ChevronUp className="w-9 h-9" />
        </SnakeControlPad>

        <div className="w-full flex gap-2.5">
          <SnakeControlPad
            ariaLabel="Move Left"
            onPress={() => requestDir('LEFT')}
            className="flex-1 h-16 sm:h-[68px]"
            testId="snake_left_button"
          >
            <ChevronLeft className="w-9 h-9" />
          </SnakeControlPad>
          <SnakeControlPad
            ariaLabel="Move Down"
            onPress={() => requestDir('DOWN')}
            className="flex-1 h-16 sm:h-[68px]"
            testId="snake_down_button"
          >
            <ChevronDown className="w-9 h-9" />
          </SnakeControlPad>
          <SnakeControlPad
            ariaLabel="Move Right"
            onPress={() => requestDir('RIGHT')}
            className="flex-1 h-16 sm:h-[68px]"
            testId="snake_right_button"
          >
            <ChevronRight className="w-9 h-9" />
          </SnakeControlPad>
        </div>
      </div>
    </div>
  );
};

interface SnakeControlPadProps {
  ariaLabel: string;
  onPress: () => void;
  className?: string;
  testId?: string;
  children: React.ReactNode;
}

const SnakeControlPad: React.FC<SnakeControlPadProps> = ({
  ariaLabel,
  onPress,
  className = '',
  testId,
  children,
}) => {
  const [pressed, setPressed] = useState(false);

  return (
    <button
      type="button"
      aria-label={ariaLabel}
      onPointerDown={() => {
        setPressed(true);
        onPress();
      }}
      onPointerUp={() => setPressed(false)}
      onPointerLeave={() => setPressed(false)}
      onPointerCancel={() => setPressed(false)}
      className={`rounded-[18px] border border-[var(--outline)] flex items-center justify-center transition-colors cursor-pointer touch-none ${
        pressed
          ? 'bg-[var(--on-surface)] text-[var(--surface)]'
          : 'bg-[var(--surface-variant)] text-[var(--on-surface)]'
      } ${className}`}
      data-testid={testId}
    >
      {children}
    </button>
  );
};
