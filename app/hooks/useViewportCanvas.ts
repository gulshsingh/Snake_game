"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { SnakeGameState } from "../utils/gameStep";
import {
  ensureFullConnectivity,
  findSafeFoodCell,
  generateMapLayout,
  getInitialSnake,
} from "../utils/sessionGenerator";
import { Direction, GameSessionConfig, Status } from "../utils/types";

interface UseViewportCanvasParams {
  mainRef: React.RefObject<HTMLElement | null>;
  boardContainerRef: React.RefObject<HTMLDivElement | null>;
  controlMode: "dpad" | "swipe";
  statusRef: React.RefObject<Status>;
  sessionRef: React.RefObject<GameSessionConfig | null>;
  gameRef: React.RefObject<SnakeGameState>;
  applySessionToGame: (
    session: GameSessionConfig,
    cols: number,
    rows: number,
    isPortrait: boolean
  ) => void;
  onGridMetrics?: (cols: number, rows: number, cell: number) => void;
  onTurn: (dir: Direction) => void;
}

export function useViewportCanvas({
  mainRef,
  boardContainerRef,
  controlMode,
  statusRef,
  sessionRef,
  gameRef,
  applySessionToGame,
  onGridMetrics,
  onTurn,
}: UseViewportCanvasParams) {
  const gridSizeRef = useRef({ cols: 20, rows: 20 });
  const cellRef = useRef(32);

  const [canvasDim, setCanvasDim] = useState({
    width: 640,
    height: 640,
    cols: 20,
    rows: 20,
    dpr: 1,
  });
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showFullscreenHud, setShowFullscreenHud] = useState(false);
  const hudTimerRef = useRef<NodeJS.Timeout | null>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const handleResize = useCallback(() => {
    if (typeof window === "undefined") return;

    const screenW = window.innerWidth;
    const screenH = window.innerHeight;
    const isCoarsePointer = window.matchMedia?.("(pointer: coarse)").matches ?? false;
    const hasTouch = "ontouchstart" in window || navigator.maxTouchPoints > 0;
    const isMobile =
      isCoarsePointer || (hasTouch && screenW < 1024) || screenW < 640;
    const isPortrait = screenH > screenW;

    const isFs =
      typeof document !== "undefined" &&
      !!(
        document.fullscreenElement ||
        (document as unknown as { webkitFullscreenElement: Element }).webkitFullscreenElement
      );

    const borderPx = screenW >= 640 ? 8 : 4; // matches border-2 sm:border-4 on wrapper
    const containerEl = boardContainerRef.current;

    let availableW: number;
    let availableH: number;

    if (containerEl && containerEl.clientWidth > 0 && containerEl.clientHeight > 0) {
      const style = window.getComputedStyle(containerEl);
      const padX =
        (parseFloat(style.paddingLeft) || 0) + (parseFloat(style.paddingRight) || 0);
      const padY =
        (parseFloat(style.paddingTop) || 0) + (parseFloat(style.paddingBottom) || 0);
      const innerW = containerEl.clientWidth - padX - borderPx - (isFs ? 0 : isMobile ? 8 : 16);
      const innerH = containerEl.clientHeight - padY - borderPx;
      availableW = Math.max(120, isFs ? innerW : Math.min(innerW, 1800));
      availableH = Math.max(120, innerH);
    } else {
      let reservedH = 0;
      if (isFs) {
        reservedH = isMobile && controlMode === "dpad" ? 140 : 0;
      } else if (isMobile) {
        reservedH = controlMode === "dpad" && isPortrait ? 190 : 120;
      } else {
        reservedH = 120;
      }
      availableW = isFs
        ? Math.max(200, screenW - borderPx)
        : Math.max(200, Math.min(screenW - (isMobile ? 16 : 28) - borderPx, 1800));
      availableH = Math.max(200, screenH - reservedH - borderPx);
    }

    const targetCell = isMobile
      ? Math.max(18, Math.min(26, Math.round(Math.min(availableW, availableH) / 16)))
      : Math.max(24, Math.min(38, Math.round(Math.min(availableW * 0.75, availableH) / 21)));
    const minCols = isMobile ? 12 : Math.min(16, Math.max(12, Math.floor(availableW / targetCell)));
    const cols = Math.max(minCols, Math.floor(availableW / targetCell));
    const rows = Math.max(12, Math.floor(availableH / targetCell));

    const c = Math.max(10, Math.min(Math.floor(availableW / cols), Math.floor(availableH / rows)));
    const dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
    cellRef.current = c;
    gridSizeRef.current = { cols, rows };
    onGridMetrics?.(cols, rows, c);

    setCanvasDim({ width: cols * c, height: rows * c, cols, rows, dpr });

    const g = gameRef.current;
    if (statusRef.current === "ready" && sessionRef.current) {
      const { snake: initialSnake, dir: initialDir } = getInitialSnake(cols, rows, isPortrait);
      const layout = generateMapLayout({
        seed: sessionRef.current.seed,
        cols,
        rows,
        difficulty: sessionRef.current.difficulty,
        difficultyLayer: sessionRef.current.difficultyLayer,
        snake: initialSnake,
        dir: initialDir,
        level: sessionRef.current.level,
      });
      applySessionToGame(
        {
          ...sessionRef.current,
          pattern: layout.pattern,
          obstacles: layout.obstacles,
          initialFood: layout.initialFood,
        },
        cols,
        rows,
        isPortrait
      );
    } else if (g && g.snake) {
      g.snake.forEach((p) => {
        p.x = Math.max(0, Math.min(cols - 1, p.x));
        p.y = Math.max(0, Math.min(rows - 1, p.y));
      });
      g.prevSnake?.forEach((p) => {
        p.x = Math.max(0, Math.min(cols - 1, p.x));
        p.y = Math.max(0, Math.min(rows - 1, p.y));
      });
      g.food.x = Math.max(0, Math.min(cols - 1, g.food.x));
      g.food.y = Math.max(0, Math.min(rows - 1, g.food.y));
      if (g.obstacles && g.obstacles.length) {
        const snakeKeys = new Set(g.snake.map((p) => `${p.x},${p.y}`));
        const foodKey = `${g.food.x},${g.food.y}`;
        const seen = new Set<string>();
        const clamped = g.obstacles
          .map((o) => ({
            ...o,
            x: Math.max(0, Math.min(cols - 1, o.x)),
            y: Math.max(0, Math.min(rows - 1, o.y)),
          }))
          .filter((o) => {
            const k = `${o.x},${o.y}`;
            if (snakeKeys.has(k) || k === foodKey || seen.has(k)) return false;
            seen.add(k);
            return true;
          });
        g.obstacles = ensureFullConnectivity(cols, rows, g.snake[0], clamped);
      }
      if (g.pendingObstacles && g.pendingObstacles.length) {
        const snakeKeys = new Set(g.snake.map((p) => `${p.x},${p.y}`));
        const obsKeys = new Set(g.obstacles.map((o) => `${o.x},${o.y}`));
        const foodKey = `${g.food.x},${g.food.y}`;
        g.pendingObstacles = g.pendingObstacles.filter((p) => {
          if (p.x < 0 || p.x >= cols || p.y < 0 || p.y >= rows) return false;
          const k = `${p.x},${p.y}`;
          return !snakeKeys.has(k) && !obsKeys.has(k) && k !== foodKey;
        });
      }
      if (
        g.snake.some((s) => s.x === g.food.x && s.y === g.food.y) ||
        g.obstacles.some((o) => o.x === g.food.x && o.y === g.food.y)
      ) {
        g.food = findSafeFoodCell(cols, rows, g.snake, g.obstacles);
      }
      if (
        g.golden &&
        g.golden.active &&
        (g.snake.some((s) => s.x === g.golden!.x && s.y === g.golden!.y) ||
          g.obstacles.some((o) => o.x === g.golden!.x && o.y === g.golden!.y) ||
          (g.golden.x === g.food.x && g.golden.y === g.food.y))
      ) {
        const nextGolden = findSafeFoodCell(cols, rows, g.snake, g.obstacles, [g.food]);
        g.golden.x = nextGolden.x;
        g.golden.y = nextGolden.y;
      }
    }
  }, [boardContainerRef, controlMode, applySessionToGame, gameRef, onGridMetrics, sessionRef, statusRef]);

  useEffect(() => {
    const rafId = requestAnimationFrame(handleResize);
    window.addEventListener("resize", handleResize);

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined" && boardContainerRef.current) {
      resizeObserver = new ResizeObserver(() => {
        handleResize();
      });
      resizeObserver.observe(boardContainerRef.current);
    }

    const onFsChange = () => {
      const isFs = !!(
        document.fullscreenElement ||
        (document as unknown as { webkitFullscreenElement: Element }).webkitFullscreenElement
      );
      setIsFullscreen(isFs);
      if (!isFs) setShowFullscreenHud(false);
      setTimeout(handleResize, 60);
    };

    document.addEventListener("fullscreenchange", onFsChange);
    document.addEventListener("webkitfullscreenchange", onFsChange);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", handleResize);
      resizeObserver?.disconnect();
      document.removeEventListener("fullscreenchange", onFsChange);
      document.removeEventListener("webkitfullscreenchange", onFsChange);
    };
  }, [boardContainerRef, handleResize]);

  useEffect(() => {
    if (!isFullscreen) {
      if (hudTimerRef.current) {
        clearTimeout(hudTimerRef.current);
        hudTimerRef.current = null;
      }
      return;
    }

    const handleWindowMouseMove = (e: MouseEvent) => {
      if (e.clientY < 75) {
        setShowFullscreenHud(true);
        if (hudTimerRef.current) {
          clearTimeout(hudTimerRef.current);
          hudTimerRef.current = null;
        }
      } else if (!hudTimerRef.current) {
        hudTimerRef.current = setTimeout(() => {
          setShowFullscreenHud(false);
          hudTimerRef.current = null;
        }, 1200);
      }
    };

    window.addEventListener("mousemove", handleWindowMouseMove);
    return () => {
      window.removeEventListener("mousemove", handleWindowMouseMove);
      if (hudTimerRef.current) {
        clearTimeout(hudTimerRef.current);
        hudTimerRef.current = null;
      }
    };
  }, [isFullscreen]);

  const toggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      const elem = mainRef.current || document.documentElement;
      if (elem.requestFullscreen) elem.requestFullscreen().catch(() => {});
      else if ((elem as unknown as { webkitRequestFullscreen: () => void }).webkitRequestFullscreen) {
        (elem as unknown as { webkitRequestFullscreen: () => void }).webkitRequestFullscreen();
      }
    } else if (document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    } else if ((document as unknown as { webkitExitFullscreen: () => void }).webkitExitFullscreen) {
      (document as unknown as { webkitExitFullscreen: () => void }).webkitExitFullscreen();
    }
  }, [mainRef]);

  const onTouchStart = (e: React.TouchEvent) => {
    const t = e.touches[0];
    touchStartRef.current = { x: t.clientX, y: t.clientY };
  };

  const onTouchMove = (e: React.TouchEvent) => {
    if (!touchStartRef.current) return;
    const t = e.touches[0];
    const dx = t.clientX - touchStartRef.current.x;
    const dy = t.clientY - touchStartRef.current.y;
    const threshold = Math.max(18, cellRef.current * 0.7);
    if (Math.hypot(dx, dy) > threshold) {
      onTurn(Math.abs(dx) > Math.abs(dy) ? { x: dx > 0 ? 1 : -1, y: 0 } : { x: 0, y: dy > 0 ? 1 : -1 });
      touchStartRef.current = { x: t.clientX, y: t.clientY };
    }
  };

  const onTouchEnd = () => {
    touchStartRef.current = null;
  };

  const revealFullscreenHud = useCallback(() => {
    setShowFullscreenHud(true);
    if (hudTimerRef.current) {
      clearTimeout(hudTimerRef.current);
      hudTimerRef.current = null;
    }
  }, []);

  const toggleFullscreenHud = useCallback(() => {
    setShowFullscreenHud((prev) => !prev);
  }, []);

  const scheduleHideFullscreenHud = useCallback(() => {
    if (!isFullscreen) return;
    if (hudTimerRef.current) clearTimeout(hudTimerRef.current);
    hudTimerRef.current = setTimeout(() => {
      setShowFullscreenHud(false);
      hudTimerRef.current = null;
    }, 1000);
  }, [isFullscreen]);

  return {
    gridSizeRef,
    cellRef,
    canvasDim,
    isFullscreen,
    showFullscreenHud,
    revealFullscreenHud,
    toggleFullscreenHud,
    scheduleHideFullscreenHud,
    toggleFullscreen,
    onTouchStart,
    onTouchMove,
    onTouchEnd,
  };
}
