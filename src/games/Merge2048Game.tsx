import React, { useCallback, useEffect, useRef, useState } from 'react';
import { RefreshCw, Undo2 } from 'lucide-react';
import { soundEffects } from '../data/soundEffects';

interface Merge2048GameProps {
  bestScore: number;
  onScoreCommitted: (score: number) => void;
}

type MoveDir = 'LEFT' | 'RIGHT' | 'UP' | 'DOWN';

function spawnTile(board: number[]): number[] {
  const emptyIndices: number[] = [];
  for (let i = 0; i < board.length; i++) {
    if (board[i] === 0) emptyIndices.push(i);
  }
  if (emptyIndices.length === 0) return board;
  const target = emptyIndices[Math.floor(Math.random() * emptyIndices.length)];
  const next = [...board];
  next[target] = Math.random() < 0.9 ? 2 : 4;
  return next;
}

function createInitial2048Board(): number[] {
  return spawnTile(spawnTile(new Array<number>(16).fill(0)));
}

function slide2048Line(line: number[]): {
  result: number[];
  gained: number;
  mergedAny: boolean;
} {
  const nonZero = line.filter((v) => v !== 0);
  const result: number[] = [];
  let gained = 0;
  let mergedAny = false;
  let i = 0;

  while (i < nonZero.length) {
    if (i + 1 < nonZero.length && nonZero[i] === nonZero[i + 1]) {
      const combined = nonZero[i] * 2;
      result.push(combined);
      gained += combined;
      mergedAny = true;
      i += 2;
    } else {
      result.push(nonZero[i]);
      i += 1;
    }
  }
  while (result.length < 4) result.push(0);
  return { result, gained, mergedAny };
}

function slide2048Board(board: number[], dir: MoveDir): {
  board: number[];
  scoreGained: number;
  moved: boolean;
  merged: boolean;
} {
  const next = [...board];
  let totalGained = 0;
  let anyMerged = false;

  for (let index = 0; index < 4; index++) {
    const lineIndices = Array.from({ length: 4 }, (_, pos) => {
      switch (dir) {
        case 'LEFT':
          return index * 4 + pos;
        case 'RIGHT':
          return index * 4 + (3 - pos);
        case 'UP':
          return pos * 4 + index;
        case 'DOWN':
          return (3 - pos) * 4 + index;
      }
    });

    const originalLine = lineIndices.map((idx) => board[idx]);
    const { result, gained, mergedAny } = slide2048Line(originalLine);
    totalGained += gained;
    if (mergedAny) anyMerged = true;
    lineIndices.forEach((boardIdx, pos) => {
      next[boardIdx] = result[pos];
    });
  }

  const moved = next.some((v, idx) => v !== board[idx]);
  return { board: next, scoreGained: totalGained, moved, merged: anyMerged };
}

function hasMovesLeft(board: number[]): boolean {
  if (board.some((v) => v === 0)) return true;
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      const v = board[r * 4 + c];
      if (c + 1 < 4 && board[r * 4 + (c + 1)] === v) return true;
      if (r + 1 < 4 && board[(r + 1) * 4 + c] === v) return true;
    }
  }
  return false;
}

function getTileColors(value: number): { bg: string; text: string } {
  switch (value) {
    case 0:
      return { bg: '#F3F4F6', text: '#111111' };
    case 2:
      return { bg: '#FFFFFF', text: '#111111' };
    case 4:
      return { bg: '#F1F5F9', text: '#111111' };
    case 8:
      return { bg: '#E2E8F0', text: '#111111' };
    case 16:
      return { bg: '#CBD5E1', text: '#111111' };
    case 32:
      return { bg: '#94A3B8', text: '#FFFFFF' };
    case 64:
      return { bg: '#64748B', text: '#FFFFFF' };
    case 128:
      return { bg: '#475569', text: '#FFFFFF' };
    case 256:
      return { bg: '#334155', text: '#FFFFFF' };
    case 512:
      return { bg: '#1E293B', text: '#FFFFFF' };
    case 1024:
      return { bg: '#0F172A', text: '#FFFFFF' };
    case 2048:
      return { bg: '#105EFD', text: '#FFFFFF' };
    default:
      return { bg: '#000000', text: '#FFFFFF' };
  }
}

export const Merge2048Game: React.FC<Merge2048GameProps> = ({
  bestScore,
  onScoreCommitted,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [boardSide, setBoardSide] = useState(320);

  const [board, setBoard] = useState<number[]>(() => createInitial2048Board());
  const [previousBoard, setPreviousBoard] = useState<number[] | null>(null);
  const [previousScore, setPreviousScore] = useState(0);
  const [score, setScore] = useState(0);
  const [localBest, setLocalBest] = useState(bestScore);
  const [hasWon2048, setHasWon2048] = useState(false);
  const [continueAfterWin, setContinueAfterWin] = useState(false);
  const [isGameOver, setIsGameOver] = useState(false);

  useEffect(() => {
    setLocalBest((prev) => Math.max(prev, bestScore));
  }, [bestScore]);

  useEffect(() => {
    const updateSize = () => {
      const container = containerRef.current;
      if (!container) return;
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const side = Math.min(rect.width, rect.height, 520);
      setBoardSide(Math.floor(side));
    };
    updateSize();
    const observer = new ResizeObserver(updateSize);
    if (containerRef.current) observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  const resetGame = useCallback(() => {
    setBoard(createInitial2048Board());
    setPreviousBoard(null);
    setPreviousScore(0);
    setScore(0);
    setHasWon2048(false);
    setContinueAfterWin(false);
    setIsGameOver(false);
  }, []);

  const applyMove = useCallback(
    (dir: MoveDir) => {
      if (isGameOver || (hasWon2048 && !continueAfterWin)) return;

      const { board: nextBoard, scoreGained, moved, merged } = slide2048Board(board, dir);
      if (!moved) return;

      setPreviousBoard(board);
      setPreviousScore(score);

      const spawnedBoard = spawnTile(nextBoard);
      setBoard(spawnedBoard);

      const nextScore = score + scoreGained;
      setScore(nextScore);
      if (nextScore > localBest) {
        setLocalBest(nextScore);
        onScoreCommitted(nextScore);
      }

      if (merged) {
        soundEffects.playMerge();
      }

      if (!hasWon2048 && spawnedBoard.some((v) => v >= 2048)) {
        setHasWon2048(true);
        soundEffects.playOnlineRestored();
      } else if (!hasMovesLeft(spawnedBoard)) {
        setIsGameOver(true);
        soundEffects.playGameOver();
        onScoreCommitted(nextScore);
      }
    },
    [board, score, localBest, isGameOver, hasWon2048, continueAfterWin, onScoreCommitted]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      switch (e.code) {
        case 'ArrowLeft':
        case 'KeyA':
          e.preventDefault();
          applyMove('LEFT');
          break;
        case 'ArrowRight':
        case 'KeyD':
          e.preventDefault();
          applyMove('RIGHT');
          break;
        case 'ArrowUp':
        case 'KeyW':
          e.preventDefault();
          applyMove('UP');
          break;
        case 'ArrowDown':
        case 'KeyS':
          e.preventDefault();
          applyMove('DOWN');
          break;
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [applyMove]);

  const swipeRef = useRef<{ x: number; y: number; swiped: boolean } | null>(null);

  return (
    <div className="w-full h-full flex flex-col items-center px-2 py-2 gap-2.5 select-none">
      {/* Score & Controls Header */}
      <div className="w-full px-1 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2">
          <div className="rounded-xl bg-[var(--on-surface)] px-4 py-1.5 flex flex-col items-center">
            <span className="font-mono-label text-[11px] font-medium text-[var(--surface)] opacity-75">
              SCORE
            </span>
            <span className="font-mono-label text-base font-bold text-[var(--surface)]">
              {score}
            </span>
          </div>

          <div className="rounded-xl bg-[var(--surface-variant)] px-4 py-1.5 flex flex-col items-center">
            <span className="font-mono-label text-[11px] font-medium text-[var(--on-surface-variant)]">
              BEST
            </span>
            <span className="font-mono-label text-base font-bold text-[var(--on-surface)]">
              {localBest}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={previousBoard === null}
            onClick={() => {
              if (!previousBoard) return;
              setBoard(previousBoard);
              setScore(previousScore);
              setPreviousBoard(null);
              setIsGameOver(false);
            }}
            aria-label="Undo"
            className="h-[54px] px-4 rounded-[14px] border border-[var(--outline)] bg-transparent text-[var(--on-surface)] flex items-center justify-center disabled:opacity-35 hover:bg-[var(--surface-variant)] active:scale-[0.98] transition cursor-pointer disabled:cursor-not-allowed"
            data-testid="2048_undo_button"
          >
            <Undo2 className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={resetGame}
            aria-label="New Game"
            className="h-[54px] px-4 rounded-[14px] bg-[var(--on-surface)] text-[var(--surface)] flex items-center justify-center hover:opacity-90 active:scale-[0.98] transition cursor-pointer"
            data-testid="2048_reset_button"
          >
            <RefreshCw className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Swipeable 4x4 Grid */}
      <div
        ref={containerRef}
        className="flex-1 w-full flex items-center justify-center min-h-0 touch-none"
        onPointerDown={(e) => {
          swipeRef.current = { x: e.clientX, y: e.clientY, swiped: false };
        }}
        onPointerMove={(e) => {
          const st = swipeRef.current;
          if (!st || st.swiped) return;
          const dx = e.clientX - st.x;
          const dy = e.clientY - st.y;
          if (Math.abs(dx) > 22 || Math.abs(dy) > 22) {
            st.swiped = true;
            if (Math.abs(dx) > Math.abs(dy)) {
              applyMove(dx > 0 ? 'RIGHT' : 'LEFT');
            } else {
              applyMove(dy > 0 ? 'DOWN' : 'UP');
            }
          }
        }}
        onPointerUp={() => {
          swipeRef.current = null;
        }}
        onPointerCancel={() => {
          swipeRef.current = null;
        }}
      >
        <div
          className="relative rounded-[22px] border-[1.5px] border-[var(--outline)] bg-[#E5E7EB] p-2.5"
          style={{ width: boardSide, height: boardSide }}
        >
          <div className="w-full h-full grid grid-cols-4 grid-rows-4 gap-2">
            {board.map((value, idx) => {
              const { bg, text } = getTileColors(value);
              const fontSizeClass =
                value >= 1024
                  ? 'text-[22px]'
                  : value >= 128
                  ? 'text-[26px]'
                  : 'text-[30px]';

              return (
                <div
                  key={idx}
                  className="rounded-[14px] flex items-center justify-center transition-transform duration-150"
                  style={{
                    backgroundColor: bg,
                    transform: value > 0 ? 'scale(1)' : 'scale(0.96)',
                  }}
                >
                  {value > 0 && (
                    <span
                      className={`font-display font-bold leading-none ${fontSizeClass}`}
                      style={{ color: text }}
                    >
                      {value}
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          {(isGameOver || (hasWon2048 && !continueAfterWin)) && (
            <div
              className="absolute inset-0 rounded-[20px] bg-black/50 flex items-center justify-center p-5"
              onPointerDown={(e) => e.stopPropagation()}
            >
              <div className="rounded-[22px] bg-[var(--surface)] border border-[var(--outline)] p-6 flex flex-col items-center text-center">
                <h2 className="font-display text-[22px] leading-[28px] font-bold text-[var(--on-surface)]">
                  {hasWon2048 && !continueAfterWin ? '2048 Achieved!' : 'No Moves Left'}
                </h2>
                <p className="text-[13.5px] leading-[19px] text-[var(--on-surface-variant)] mt-1.5">
                  Score {score}  •  Best {localBest}
                </p>
                <div className="mt-4 flex items-center gap-2.5">
                  {hasWon2048 && !continueAfterWin && (
                    <button
                      type="button"
                      onClick={() => setContinueAfterWin(true)}
                      className="h-[50px] px-4 rounded-xl border border-[var(--outline)] text-[var(--on-surface)] font-semibold text-sm hover:bg-[var(--surface-variant)] transition cursor-pointer"
                    >
                      Keep Playing
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={resetGame}
                    className="h-[50px] px-5 rounded-xl bg-[var(--on-surface)] text-[var(--surface)] font-semibold text-sm hover:opacity-90 transition cursor-pointer"
                  >
                    New Game
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
