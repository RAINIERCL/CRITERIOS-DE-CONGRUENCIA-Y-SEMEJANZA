import React, { useState, useCallback, useEffect, useRef } from 'react';
import {
  RotateCcw,
  RotateCw,
  FlipHorizontal,
  Calculator as CalcIcon,
  ZoomIn,
  ZoomOut,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  LocateFixed,
  ChevronUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  X,
  Maximize2,
  Minimize2,
  RefreshCw,
  PanelRightOpen,
  Sun,
  Moon,
  ArrowUpDown,
  MousePointer2,
  PenTool,
  Undo2,
  Trash2,
} from 'lucide-react';
import { Exercise, ExerciseType, Criterion, TriangleData } from './types';
import {
  getRandomExercise,
  generateTrianglePoints,
  getVisibleSideIndices,
} from './utils/geometry';
import Triangle from './components/Triangle';
import { getExplanation } from './services/explanationService';
import Calculator from './components/Calculator';
import WelcomeScreen from './components/WelcomeScreen';
import CriteriaGuide from './components/CriteriaGuide';

interface Selection {
  value: number;
  triangleId: string;
  index: number;
}

interface RatioPair {
  id: string;
  numVal: number;
  numTri: 't1' | 't2';
  numIdx: number;
  denVal: number;
  denTri: 't1' | 't2';
  denIdx: number;
  res: number;
  isEvaluated: boolean;
}

interface StoredStats {
  score: number;
  level: number;
  streak: number;
  completed: number;
}

type InkColorKey = 'red' | 'green' | 'blue';
type CanvasTool = 'move' | 'pen-red' | 'pen-green' | 'pen-blue';

interface InkStroke {
  id: string;
  colorKey: InkColorKey;
  points: { x: number; y: number }[];
}

function buildSmoothPath(points: { x: number; y: number }[]): string {
  if (points.length === 0) return '';
  if (points.length === 1) {
    const p = points[0];
    return `M ${p.x.toFixed(1)} ${p.y.toFixed(1)} L ${(p.x + 0.1).toFixed(1)} ${p.y.toFixed(1)}`;
  }
  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 1; i < points.length - 1; i++) {
    const midX = (points[i].x + points[i + 1].x) / 2;
    const midY = (points[i].y + points[i + 1].y) / 2;
    d += ` Q ${points[i].x.toFixed(1)} ${points[i].y.toFixed(1)} ${midX.toFixed(1)} ${midY.toFixed(1)}`;
  }
  const last = points[points.length - 1];
  d += ` L ${last.x.toFixed(1)} ${last.y.toFixed(1)}`;
  return d;
}

const STORAGE_KEY = 'geometrate_progress_v2';
const THEME_KEY = 'geometrate_theme_v1';

const loadStats = (): StoredStats => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { score: 0, level: 1, streak: 0, completed: 0 };
    const parsed = JSON.parse(raw) as Partial<StoredStats>;
    return {
      score: typeof parsed.score === 'number' ? parsed.score : 0,
      level: typeof parsed.level === 'number' ? parsed.level : 1,
      streak: typeof parsed.streak === 'number' ? parsed.streak : 0,
      completed: typeof parsed.completed === 'number' ? parsed.completed : 0,
    };
  } catch {
    return { score: 0, level: 1, streak: 0, completed: 0 };
  }
};

const loadInitialDark = (): boolean => {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'dark') return true;
    if (saved === 'light') return false;
  } catch {
    // Ignore storage errors
  }
  // Por defecto: modo claro de alto contraste para proyectores en aula
  return false;
};

const getDefaultPositions = (width: number, height: number) => {
  const safeW = Math.max(320, width);
  const safeH = Math.max(320, height);
  const isWide = safeW >= 680;

  if (isWide) {
    return {
      p1: { x: safeW * 0.3, y: safeH * 0.48 },
      p2: { x: safeW * 0.7, y: safeH * 0.48 },
    };
  }
  return {
    p1: { x: safeW * 0.5, y: safeH * 0.3 },
    p2: { x: safeW * 0.5, y: safeH * 0.66 },
  };
};

const generateFreshExercise = (width = 860, height = 560): Exercise => {
  const exData = getRandomExercise();
  const t1Points = generateTrianglePoints(exData.sides1, exData.angles1, exData.scale);
  const t2Points = generateTrianglePoints(exData.sides2, exData.angles2, exData.scale);
  const { p1, p2 } = getDefaultPositions(width, height);

  const rotations = [0, 45, 90, 135, 180, 225, 270, 315];
  const randomRot = rotations[Math.floor(Math.random() * rotations.length)];
  const randomFlip = Math.random() > 0.4;

  return {
    type: exData.type,
    criterion: exData.criterion,
    triangles: [
      {
        id: 't1',
        basePoints: t1Points,
        position: p1,
        rotation: 0,
        isReflected: false,
        color: '#0369a1',
        sideLabels: exData.sides1,
        angleLabels: exData.angles1,
      },
      {
        id: 't2',
        basePoints: t2Points,
        position: p2,
        rotation: randomRot,
        isReflected: randomFlip,
        color: '#c2410c',
        sideLabels: exData.sides2,
        angleLabels: exData.angles2,
      },
    ],
  };
};

const formatRatio = (num: number): string => {
  const fixed = num.toFixed(2);
  return fixed.endsWith('00')
    ? num.toFixed(1)
    : fixed.endsWith('0')
    ? num.toFixed(1)
    : fixed;
};

const CRITERION_DETAILS: Record<string, string> = {
  LLL: 'Tres lados',
  LAL: 'Dos lados y ángulo entre ellos',
  ALA: 'Dos ángulos y lado entre ellos',
  AA: 'Dos ángulos iguales',
};

const getFullscreenElement = (): Element | null => {
  const doc = document as Document & {
    webkitFullscreenElement?: Element | null;
  };
  return document.fullscreenElement || doc.webkitFullscreenElement || null;
};

const App: React.FC = () => {
  const stageRef = useRef<HTMLDivElement>(null);

  const [gameState, setGameState] = useState<'START' | 'PLAYING'>('START');
  const [stageSize, setStageSize] = useState({ width: 860, height: 560 });
  const [exercise, setExercise] = useState<Exercise>(() => generateFreshExercise(860, 560));

  const [stats, setStats] = useState<StoredStats>(() => loadStats());
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => loadInitialDark());
  const [selectedTriangleId, setSelectedTriangleId] = useState<string>('t2');
  const [activeView, setActiveView] = useState<'practice' | 'ratios'>('practice');
  const [isGuideOpen, setIsGuideOpen] = useState(false);

  const [isProjectionMode, setIsProjectionMode] = useState(false);
  const [isProjectionPanelOpen, setIsProjectionPanelOpen] = useState(false);

  const [selectedType, setSelectedType] = useState<ExerciseType | null>(null);
  const [selectedCriterion, setSelectedCriterion] = useState<Criterion | null>(null);
  const [showFeedback, setShowFeedback] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  const [explanation, setExplanation] = useState('');
  const [scoredCurrent, setScoredCurrent] = useState(false);

  const [showCalculator, setShowCalculator] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isMobileSheetOpen, setIsMobileSheetOpen] = useState(false);

  const [currentSelection, setCurrentSelection] = useState<Selection | null>(null);
  const [ratioPairs, setRatioPairs] = useState<RatioPair[]>([]);
  const [zoom, setZoom] = useState(0.95);

  const [activeTool, setActiveTool] = useState<CanvasTool>('move');
  const [strokes, setStrokes] = useState<InkStroke[]>([]);
  const drawOverlayRef = useRef<SVGSVGElement>(null);
  const activeStrokeIdRef = useRef<string | null>(null);

  const usedSideKeys = ratioPairs.flatMap((p) => [
    `${p.numTri}-${p.numIdx}`,
    `${p.denTri}-${p.denIdx}`,
  ]);

  const isRatioMode = activeView === 'ratios';
  const visibleSideIndices = getVisibleSideIndices(exercise.type, exercise.criterion);
  const activeTriangle =
    exercise.triangles.find((t) => t.id === selectedTriangleId) || exercise.triangles[1];

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDarkMode);
    try {
      localStorage.setItem(THEME_KEY, isDarkMode ? 'dark' : 'light');
    } catch {
      // Ignore storage quota issues
    }
  }, [isDarkMode]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(stats));
    } catch {
      // Ignore storage quota issues
    }
  }, [stats]);

  useEffect(() => {
    const handleFsChange = () => {
      if (!getFullscreenElement()) {
        setIsProjectionMode(false);
        setIsProjectionPanelOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isProjectionMode && !isGuideOpen) {
        setIsProjectionMode(false);
        setIsProjectionPanelOpen(false);
      }
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    document.addEventListener('webkitfullscreenchange', handleFsChange);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('fullscreenchange', handleFsChange);
      document.removeEventListener('webkitfullscreenchange', handleFsChange);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isProjectionMode, isGuideOpen]);

  const centerTriangles = useCallback(
    (overrideZoom?: number) => {
      const rect = stageRef.current?.getBoundingClientRect();
      const w = rect?.width || stageSize.width;
      const h = rect?.height || stageSize.height;
      const { p1, p2 } = getDefaultPositions(w, h);
      setExercise((prev) => ({
        ...prev,
        triangles: prev.triangles.map((t) => ({
          ...t,
          position: t.id === 't1' ? p1 : p2,
        })),
      }));
      if (overrideZoom !== undefined) {
        setZoom(overrideZoom);
      } else {
        setZoom(w < 680 ? 0.72 : 0.95);
      }
    },
    [stageSize]
  );

  const toggleProjectionMode = useCallback(async () => {
    const nextState = !isProjectionMode;
    setIsProjectionMode(nextState);
    setIsProjectionPanelOpen(false);

    const el = document.documentElement as HTMLElement & {
      webkitRequestFullscreen?: () => Promise<void> | void;
    };
    const doc = document as Document & {
      webkitExitFullscreen?: () => Promise<void> | void;
    };

    try {
      if (nextState) {
        if (!getFullscreenElement()) {
          if (el.requestFullscreen) {
            await el.requestFullscreen();
          } else if (el.webkitRequestFullscreen) {
            await el.webkitRequestFullscreen();
          }
        }
      } else if (getFullscreenElement()) {
        if (document.exitFullscreen) {
          await document.exitFullscreen();
        } else if (doc.webkitExitFullscreen) {
          await doc.webkitExitFullscreen();
        }
      }
    } catch {
      // Fallback gracefully to in-app full-viewport projection mode
    }

    setTimeout(() => {
      const rect = stageRef.current?.getBoundingClientRect();
      if (rect && rect.width > 0 && rect.height > 0) {
        setStageSize({ width: rect.width, height: rect.height });
        const { p1, p2 } = getDefaultPositions(rect.width, rect.height);
        setExercise((prev) => ({
          ...prev,
          triangles: prev.triangles.map((t) => ({
            ...t,
            position: t.id === 't1' ? p1 : p2,
          })),
        }));
        setZoom(
          nextState
            ? rect.width < 680
              ? 0.8
              : 1.08
            : rect.width < 680
            ? 0.72
            : 0.95
        );
      }
    }, 120);
  }, [isProjectionMode]);

  useEffect(() => {
    if (gameState !== 'PLAYING') return;
    const measure = () => {
      if (!stageRef.current) return;
      const rect = stageRef.current.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setStageSize({ width: rect.width, height: rect.height });
      }
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (stageRef.current) ro.observe(stageRef.current);
    return () => ro.disconnect();
  }, [gameState, isProjectionMode]);

  const handleStartMission = () => {
    setGameState('PLAYING');
    requestAnimationFrame(() => {
      if (stageRef.current) {
        const rect = stageRef.current.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          setStageSize({ width: rect.width, height: rect.height });
          setExercise(generateFreshExercise(rect.width, rect.height));
          setZoom(
            isProjectionMode
              ? rect.width < 680
                ? 0.8
                : 1.08
              : rect.width < 680
              ? 0.72
              : 0.95
          );
        }
      }
    });
  };

  const initNewExercise = useCallback(() => {
    const rect = stageRef.current?.getBoundingClientRect();
    const w = rect?.width || stageSize.width;
    const h = rect?.height || stageSize.height;
    setExercise(generateFreshExercise(w, h));
    setSelectedTriangleId('t2');
    setSelectedType(null);
    setSelectedCriterion(null);
    setShowFeedback(false);
    setExplanation('');
    setScoredCurrent(false);
    setCurrentSelection(null);
    setRatioPairs([]);
    setStrokes([]);
    setActiveTool('move');
    setIsMobileSheetOpen(false);
  }, [stageSize]);

  const getInkColor = (colorKey: InkColorKey) => {
    if (colorKey === 'red') return isDarkMode ? '#fb7185' : '#e11d48';
    if (colorKey === 'green') return isDarkMode ? '#34d399' : '#059669';
    return isDarkMode ? '#60a5fa' : '#2563eb';
  };

  const getOverlayPoint = (e: React.PointerEvent<SVGSVGElement>) => {
    const rect = drawOverlayRef.current?.getBoundingClientRect();
    if (!rect) return null;
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const handleInkPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (activeTool === 'move') return;
    e.stopPropagation();
    const pt = getOverlayPoint(e);
    if (!pt) return;
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const colorKey: InkColorKey =
      activeTool === 'pen-red' ? 'red' : activeTool === 'pen-green' ? 'green' : 'blue';
    activeStrokeIdRef.current = id;
    setStrokes((prev) => [...prev, { id, colorKey, points: [pt] }]);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleInkPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const strokeId = activeStrokeIdRef.current;
    if (!strokeId) return;
    e.stopPropagation();
    const pt = getOverlayPoint(e);
    if (!pt) return;
    setStrokes((prev) =>
      prev.map((s) => {
        if (s.id !== strokeId) return s;
        const last = s.points[s.points.length - 1];
        if (last && Math.hypot(pt.x - last.x, pt.y - last.y) < 1.5) return s;
        return { ...s, points: [...s.points, pt] };
      })
    );
  };

  const handleInkPointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!activeStrokeIdRef.current) return;
    e.stopPropagation();
    activeStrokeIdRef.current = null;
    if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const handleUndoStroke = () => {
    setStrokes((prev) => prev.slice(0, -1));
  };

  const handleClearStrokes = () => {
    setStrokes([]);
  };

  const updateTriangle = (id: string, updates: Partial<TriangleData>) => {
    setExercise((prev) => ({
      ...prev,
      triangles: prev.triangles.map((t) => (t.id === id ? { ...t, ...updates } : t)),
    }));
  };

  const handleRotateStep = (delta: number) => {
    const t = exercise.triangles.find((tr) => tr.id === activeTriangle.id);
    if (!t) return;
    const nextRot = ((t.rotation + delta) % 360 + 360) % 360;
    updateTriangle(t.id, { rotation: nextRot });
  };

  const handleReflect = () => {
    const t = exercise.triangles.find((tr) => tr.id === activeTriangle.id);
    if (!t) return;
    updateTriangle(t.id, { isReflected: !t.isReflected });
  };

  const handleSideClick = (value: number, triangleId: string, index: number) => {
    if (!isRatioMode) {
      setSelectedTriangleId(triangleId);
      return;
    }
    const key = `${triangleId}-${index}`;
    if (usedSideKeys.includes(key)) return;

    if (currentSelection) {
      if (currentSelection.triangleId === triangleId) {
        setCurrentSelection({ value, triangleId, index });
        return;
      }
      // Respetar el orden exacto elegido por el estudiante (1.º clic = numerador, 2.º clic = denominador)
      const newPair: RatioPair = {
        id: `${currentSelection.triangleId}-${currentSelection.index}_${triangleId}-${index}`,
        numVal: currentSelection.value,
        numTri: currentSelection.triangleId as 't1' | 't2',
        numIdx: currentSelection.index,
        denVal: value,
        denTri: triangleId as 't1' | 't2',
        denIdx: index,
        res: currentSelection.value / value,
        isEvaluated: false,
      };
      setRatioPairs((prev) => [...prev, newPair]);
      setCurrentSelection(null);
    } else {
      setCurrentSelection({ value, triangleId, index });
    }
  };

  const toggleRatioEvaluated = (id: string) => {
    setRatioPairs((prev) =>
      prev.map((p) => (p.id === id ? { ...p, isEvaluated: !p.isEvaluated } : p))
    );
  };

  const swapRatioPair = (id: string) => {
    setRatioPairs((prev) =>
      prev.map((p) =>
        p.id === id
          ? {
              ...p,
              numVal: p.denVal,
              numTri: p.denTri,
              numIdx: p.denIdx,
              denVal: p.numVal,
              denTri: p.numTri,
              denIdx: p.numIdx,
              res: p.denVal / p.numVal,
            }
          : p
      )
    );
  };

  const removeRatioPair = (id: string) => {
    setRatioPairs((prev) => prev.filter((p) => p.id !== id));
  };

  const evaluateAllRatios = () => {
    setRatioPairs((prev) => prev.map((p) => ({ ...p, isEvaluated: true })));
  };

  const handleSelectType = (type: ExerciseType) => {
    setSelectedType(type);
    setSelectedCriterion(null);
    if (showFeedback && !isCorrect) {
      setShowFeedback(false);
    }
  };

  const handleSelectCriterion = (criterion: Criterion) => {
    setSelectedCriterion(criterion);
    if (showFeedback && !isCorrect) {
      setShowFeedback(false);
    }
  };

  const checkAnswer = useCallback(async () => {
    if (!selectedType || !selectedCriterion) return;
    const correct = selectedType === exercise.type && selectedCriterion === exercise.criterion;
    setIsCorrect(correct);
    setShowFeedback(true);

    if (correct && !scoredCurrent) {
      setScoredCurrent(true);
      setStats((prev) => {
        const nextScore = prev.score + 100;
        const nextLevel = Math.floor(nextScore / 500) + 1;
        return {
          score: nextScore,
          level: nextLevel,
          streak: prev.streak + 1,
          completed: prev.completed + 1,
        };
      });
    } else if (!correct) {
      setStats((prev) => ({ ...prev, streak: 0 }));
    }

    const feedback = await getExplanation(
      selectedType,
      selectedCriterion,
      correct,
      exercise.type,
      exercise.criterion
    );
    setExplanation(feedback);
  }, [exercise, selectedType, selectedCriterion, scoredCurrent]);

  if (gameState === 'START') {
    return (
      <>
        <WelcomeScreen
          onStart={handleStartMission}
          onOpenGuide={() => setIsGuideOpen(true)}
          isFullscreen={isProjectionMode}
          onToggleFullscreen={toggleProjectionMode}
          isDarkMode={isDarkMode}
          onToggleDarkMode={() => setIsDarkMode((d) => !d)}
          savedStats={{
            score: stats.score,
            level: stats.level,
            completed: stats.completed,
          }}
        />
        <CriteriaGuide
          isOpen={isGuideOpen}
          onClose={() => setIsGuideOpen(false)}
          isDarkMode={isDarkMode}
        />
      </>
    );
  }

  const criterionOptions =
    selectedType === ExerciseType.CONGRUENCE
      ? ['LLL', 'LAL', 'ALA']
      : selectedType === ExerciseType.SIMILARITY
      ? ['AA', 'LLL', 'LAL']
      : [];

  const levelProgressPct = ((stats.score % 500) / 500) * 100;
  const completedCount = ratioPairs.length;
  const evaluatedPairs = ratioPairs.filter((p) => p.isEvaluated);
  const ratioValues = evaluatedPairs.map((p) => p.res);
  const hasRatioMismatch =
    evaluatedPairs.length >= 2 && Math.max(...ratioValues) - Math.min(...ratioValues) > 0.06;
  const hasOrderMismatch =
    new Set(evaluatedPairs.map((p) => p.numTri)).size > 1;
  const hasHomologyMismatch = evaluatedPairs.some((p) => p.numIdx !== p.denIdx);

  const renderAnalysisContent = (surface: 'desktop' | 'mobile' | 'projection') => (
    <div className="flex flex-col gap-5 h-full">
      {/* Inline progress bar */}
      <div>
        <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300 mb-2">
          <div className="flex items-center gap-2 tabular-nums">
            <span className="font-bold text-slate-950 dark:text-white">Nivel {stats.level}</span>
            <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
            <span className="text-sky-700 dark:text-sky-300 font-bold">{stats.score} pts</span>
            {stats.streak > 1 && (
              <>
                <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
                <span className="text-orange-700 dark:text-amber-300 font-bold">Racha {stats.streak}</span>
              </>
            )}
          </div>
          <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
            {stats.score % 500}/500
          </span>
        </div>
        <div className="h-2 w-full bg-slate-200 dark:bg-[#0b1224] rounded-full overflow-hidden border border-slate-300/70 dark:border-slate-700/70">
          <div
            className="h-full bg-emerald-600 dark:bg-emerald-400 transition-all duration-300 rounded-full"
            style={{ width: `${levelProgressPct}%` }}
          />
        </div>
      </div>

      {/* Transform controls for active triangle */}
      <div className="pt-4 border-t border-slate-200 dark:border-slate-700/80">
        <div className="flex items-center justify-between mb-3 gap-2">
          <span className="text-xs font-bold text-slate-800 dark:text-slate-200">Manipular figura</span>
          <div className="inline-flex p-0.5 bg-slate-100 dark:bg-[#0b1224] rounded-lg border border-slate-300/80 dark:border-slate-700/80">
            {exercise.triangles.map((t) => {
              const isA = t.id === 't1';
              const isActive = activeTriangle.id === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => setSelectedTriangleId(t.id)}
                  className={`px-2.5 py-1 text-xs font-bold rounded-md transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                    isActive
                      ? isA
                        ? 'bg-sky-700 dark:bg-sky-500 text-white dark:text-slate-950 shadow-sm'
                        : 'bg-orange-600 dark:bg-orange-400 text-white dark:text-slate-950 shadow-sm'
                      : 'text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
                  }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full ${
                      isActive
                        ? 'bg-white dark:bg-slate-950/75'
                        : isA
                        ? 'bg-sky-600 dark:bg-sky-400'
                        : 'bg-orange-600 dark:bg-orange-400'
                    }`}
                    aria-hidden="true"
                  />
                  <span>{isA ? 'Triángulo A' : 'Triángulo B'}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-slate-700 dark:text-slate-300 mb-1.5">
          <label htmlFor={`rotation-slider-${surface}`}>Rotación</label>
          <span className="font-mono font-bold text-slate-950 dark:text-white tabular-nums">
            {Math.round(activeTriangle.rotation)}°
            {activeTriangle.isReflected ? ' · Espejo' : ''}
          </span>
        </div>

        <input
          id={`rotation-slider-${surface}`}
          type="range"
          min={0}
          max={360}
          step={1}
          value={Math.round(activeTriangle.rotation)}
          onChange={(e) => updateTriangle(activeTriangle.id, { rotation: Number(e.target.value) })}
          className="angle-slider w-full mb-3"
        />

        <div className="grid grid-cols-4 gap-1.5">
          <button
            onClick={() => handleRotateStep(-45)}
            className="h-9 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#1a2744] text-xs font-mono font-bold text-slate-900 dark:text-slate-100 hover:bg-slate-200/70 dark:hover:bg-slate-700 transition-colors cursor-pointer"
            title="Girar 45° a la izquierda"
          >
            −45°
          </button>
          <button
            onClick={() => handleRotateStep(45)}
            className="h-9 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#1a2744] text-xs font-mono font-bold text-slate-900 dark:text-slate-100 hover:bg-slate-200/70 dark:hover:bg-slate-700 transition-colors cursor-pointer"
            title="Girar 45° a la derecha"
          >
            +45°
          </button>
          <button
            onClick={handleReflect}
            className={`h-9 rounded-lg border text-xs font-bold flex items-center justify-center gap-1 transition-colors cursor-pointer ${
              activeTriangle.isReflected
                ? 'bg-violet-700 dark:bg-amber-400 text-white dark:text-slate-950 border-violet-700 dark:border-amber-300'
                : 'bg-slate-50 dark:bg-[#1a2744] text-slate-900 dark:text-slate-100 border-slate-300 dark:border-slate-700 hover:bg-slate-200/70 dark:hover:bg-slate-700'
            }`}
            title="Reflejar horizontalmente"
          >
            <FlipHorizontal size={13} />
            <span>Espejo</span>
          </button>
          <button
            onClick={() => updateTriangle(activeTriangle.id, { rotation: 0, isReflected: false })}
            className="h-9 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#1a2744] text-xs font-semibold text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-700 transition-colors cursor-pointer"
            title="Restablecer rotación y reflejo"
          >
            0°
          </button>
        </div>
      </div>

      {/* Measured ratios summary */}
      {completedCount > 0 && (
        <div className="pt-4 border-t border-slate-200 dark:border-slate-700/80">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
              Razones formadas
            </span>
            <button
              onClick={() => setActiveView('ratios')}
              className="text-xs font-bold text-sky-700 dark:text-sky-400 hover:underline cursor-pointer"
            >
              Ver en lienzo
            </button>
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-1.5 font-mono text-sm tabular-nums text-slate-800 dark:text-slate-200">
            {ratioPairs.map((r) => (
              <button
                key={r.id}
                onClick={() => toggleRatioEvaluated(r.id)}
                className="hover:underline cursor-pointer"
                title={r.isEvaluated ? 'Ocultar resultado' : 'Tocar para dividir'}
              >
                <span
                  className={`font-bold ${
                    r.numTri === 't1'
                      ? 'text-sky-700 dark:text-sky-300'
                      : 'text-orange-700 dark:text-orange-300'
                  }`}
                >
                  {r.numVal}
                </span>
                <span className="text-slate-400 mx-0.5">/</span>
                <span
                  className={`font-bold ${
                    r.denTri === 't1'
                      ? 'text-sky-700 dark:text-sky-300'
                      : 'text-orange-700 dark:text-orange-300'
                  }`}
                >
                  {r.denVal}
                </span>
                {r.isEvaluated ? (
                  <>
                    <span className="mx-1 text-slate-500">=</span>
                    <strong
                      className={
                        hasRatioMismatch
                          ? 'text-rose-700 dark:text-rose-300'
                          : 'text-emerald-700 dark:text-emerald-300'
                      }
                    >
                      {formatRatio(r.res)}
                    </strong>
                  </>
                ) : (
                  <span className="ml-1 text-xs text-slate-500 dark:text-slate-400">= ?</span>
                )}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Step 1: Relation Type */}
      <div className="pt-4 border-t border-slate-200 dark:border-slate-700/80">
        <p className="text-xs font-bold text-slate-800 dark:text-slate-200 mb-2.5">1. Tipo de relación</p>
        <div className="grid grid-cols-2 gap-2">
          {[ExerciseType.CONGRUENCE, ExerciseType.SIMILARITY].map((type) => {
            const active = selectedType === type;
            const isCong = type === ExerciseType.CONGRUENCE;
            return (
              <button
                key={type}
                onClick={() => handleSelectType(type)}
                className={`px-3 py-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                  active
                    ? isCong
                      ? 'bg-sky-700 dark:bg-sky-500 text-white dark:text-slate-950 border-sky-800 dark:border-sky-300 shadow-sm'
                      : 'bg-orange-600 dark:bg-orange-400 text-white dark:text-slate-950 border-orange-700 dark:border-orange-300 shadow-sm'
                    : 'bg-slate-50 dark:bg-[#1a2744] text-slate-900 dark:text-slate-100 border-slate-300 dark:border-slate-700 hover:border-slate-400 dark:hover:border-slate-500 hover:bg-slate-100 dark:hover:bg-[#223254]'
                }`}
              >
                <div className="text-xs font-bold flex items-center justify-between">
                  <span>{type}</span>
                  <span
                    className={`font-mono ${
                      active ? 'text-white/85 dark:text-slate-950/75' : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {isCong ? '≅' : '~'}
                  </span>
                </div>
                <div
                  className={`text-[11px] mt-0.5 font-medium ${
                    active ? 'text-white/90 dark:text-slate-950/80' : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {isCong ? 'Mismo tamaño (k = 1)' : 'Proporcional (k ≠ 1)'}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Step 2: Criterion */}
      <div>
        <p className="text-xs font-bold text-slate-800 dark:text-slate-200 mb-2.5">2. Criterio</p>
        {!selectedType ? (
          <p className="text-xs text-slate-600 dark:text-slate-400 py-3 px-3.5 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0b1224]/60">
            Elige primero si los triángulos son congruentes o semejantes.
          </p>
        ) : (
          <div className="flex flex-col gap-2">
            {criterionOptions.map((code) => {
              const full = Object.values(Criterion).find((v) => v.startsWith(code)) as Criterion;
              const active = selectedCriterion === full;
              return (
                <button
                  key={code}
                  onClick={() => handleSelectCriterion(full)}
                  className={`px-3.5 py-2.5 rounded-xl border flex items-center justify-between gap-2 text-left transition-all cursor-pointer ${
                    active
                      ? 'bg-sky-50 dark:bg-sky-500/20 text-slate-950 dark:text-white border-sky-700 dark:border-sky-400 shadow-sm'
                      : 'bg-slate-50 dark:bg-[#1a2744] text-slate-900 dark:text-slate-100 border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-[#223254]'
                  }`}
                >
                  <div className="flex items-baseline gap-2.5 min-w-0">
                    <span className="font-mono text-sm font-bold shrink-0 text-violet-700 dark:text-amber-300">
                      {code}
                    </span>
                    <span className="text-xs text-slate-700 dark:text-slate-300 truncate">
                      {CRITERION_DETAILS[code]}
                    </span>
                  </div>
                  <span
                    className={`w-4 h-4 rounded-full border shrink-0 flex items-center justify-center ${
                      active
                        ? 'border-sky-700 dark:border-sky-400 bg-sky-700 dark:bg-sky-400'
                        : 'border-slate-400 dark:border-slate-500'
                    }`}
                  >
                    {active && <span className="w-1.5 h-1.5 rounded-full bg-white dark:bg-slate-950" />}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Feedback & primary submit action */}
      <div className="mt-auto pt-3 flex flex-col gap-3">
        {showFeedback && (
          <div
            className={`p-3.5 rounded-xl border text-xs leading-relaxed ${
              isCorrect
                ? 'bg-emerald-50 dark:bg-emerald-500/15 border-emerald-400 dark:border-emerald-400/50 text-emerald-950 dark:text-emerald-100'
                : 'bg-rose-50 dark:bg-rose-500/15 border-rose-400 dark:border-rose-400/50 text-rose-950 dark:text-rose-100'
            }`}
            role="status"
          >
            <div className="flex items-center gap-2 font-bold mb-1">
              {isCorrect ? (
                <>
                  <CheckCircle2 size={15} className="text-emerald-700 dark:text-emerald-400 shrink-0" />
                  <span>Respuesta correcta</span>
                </>
              ) : (
                <>
                  <AlertCircle size={15} className="text-rose-700 dark:text-rose-400 shrink-0" />
                  <span>Revisa tu análisis</span>
                </>
              )}
            </div>
            <p className="text-slate-800 dark:text-slate-200">{explanation}</p>
          </div>
        )}

        {showFeedback && isCorrect ? (
          <button
            onClick={initNewExercise}
            className="w-full py-3 bg-emerald-600 dark:bg-emerald-500 text-white dark:text-slate-950 text-sm font-bold rounded-xl hover:bg-emerald-700 dark:hover:bg-emerald-400 transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>Siguiente ejercicio</span>
            <ArrowRight size={17} />
          </button>
        ) : (
          <button
            onClick={checkAnswer}
            disabled={!selectedType || !selectedCriterion}
            className="w-full py-3 bg-sky-700 dark:bg-sky-500 text-white dark:text-slate-950 text-sm font-bold rounded-xl hover:bg-sky-800 dark:hover:bg-sky-400 disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            Verificar respuesta
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="h-screen w-full flex flex-col bg-[#EAF1FB] dark:bg-[#0B1224] overflow-hidden">
      {/* Top bar */}
      {!isProjectionMode && (
        <header className="h-14 lg:h-16 px-4 lg:px-6 flex items-center justify-between gap-3 lg:gap-6 bg-white dark:bg-[#111a2e] border-b border-slate-300 dark:border-slate-800 shrink-0 z-50">
          <button
            onClick={() => setGameState('START')}
            className="text-lg font-bold tracking-tight text-slate-950 dark:text-white whitespace-nowrap shrink-0 cursor-pointer font-display"
          >
            Geométrate
          </button>

          <nav className="flex items-center gap-3 sm:gap-5 text-sm font-semibold">
            <button
              onClick={() => {
                setActiveView('practice');
                setCurrentSelection(null);
              }}
              className={`py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 ${
                activeView === 'practice'
                  ? 'text-slate-950 dark:text-white border-sky-700 dark:border-sky-400'
                  : 'text-slate-600 dark:text-slate-400 border-transparent hover:text-slate-950 dark:hover:text-white'
              }`}
            >
              Práctica
            </button>
            <button
              onClick={() => {
                setActiveView('ratios');
                setCurrentSelection(null);
              }}
              className={`py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 ${
                activeView === 'ratios'
                  ? 'text-slate-950 dark:text-white border-violet-700 dark:border-amber-400'
                  : 'text-slate-600 dark:text-slate-400 border-transparent hover:text-slate-950 dark:hover:text-white'
              }`}
            >
              Proporciones
            </button>
            <button
              onClick={() => setIsGuideOpen(true)}
              className="hidden sm:inline-block py-1 text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white border-b-2 border-transparent whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              Guía
            </button>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => setIsDarkMode((d) => !d)}
              className="w-9 h-9 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#1a2744] text-slate-700 dark:text-slate-200 hover:border-sky-600 dark:hover:border-sky-400 flex items-center justify-center transition-colors cursor-pointer shrink-0"
              title={isDarkMode ? 'Cambiar a modo claro (proyector)' : 'Cambiar a modo oscuro'}
              aria-label={isDarkMode ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
            >
              {isDarkMode ? <Sun size={16} /> : <Moon size={16} />}
            </button>
            <button
              onClick={toggleProjectionMode}
              className="w-9 h-9 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#1a2744] text-slate-800 dark:text-slate-200 hover:border-sky-600 dark:hover:border-sky-400 flex items-center justify-center transition-colors cursor-pointer shrink-0"
              title="Proyectar en pantalla completa"
              aria-label="Proyectar en pantalla completa"
            >
              <Maximize2 size={16} />
            </button>
            <button
              onClick={initNewExercise}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-sky-700 dark:bg-sky-500 text-white dark:text-slate-950 text-xs font-bold rounded-lg hover:bg-sky-800 dark:hover:bg-sky-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
              title="Generar un nuevo ejercicio"
            >
              <RefreshCw size={14} />
              <span>Nuevo ejercicio</span>
            </button>
          </div>
        </header>
      )}

      {/* Main two-zone workspace */}
      <div className="flex-1 flex flex-col lg:flex-row min-h-0 relative">
        {/* Interactive Canvas Stage */}
        <main
          ref={stageRef}
          className="flex-1 relative overflow-hidden drafting-grid min-h-0"
        >
          {/* Coordinate reference crosshairs */}
          <svg
            className="absolute inset-0 w-full h-full pointer-events-none"
            aria-hidden="true"
          >
            <line
              x1="50%"
              y1="0"
              x2="50%"
              y2="100%"
              stroke={isDarkMode ? '#334155' : '#94a3b8'}
              strokeWidth="1"
              strokeDasharray="5 7"
              opacity="0.6"
            />
            <line
              x1="0"
              y1="50%"
              x2="100%"
              y2="50%"
              stroke={isDarkMode ? '#334155' : '#94a3b8'}
              strokeWidth="1"
              strokeDasharray="5 7"
              opacity="0.6"
            />
          </svg>

          {/* Compact Legend */}
          {!isRatioMode && (
            <div className="absolute top-3.5 left-4 z-30 pointer-events-none flex items-center gap-3 text-xs">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-sky-600/25 border border-sky-700 dark:border-sky-400" />
                <span className="font-bold text-sky-900 dark:text-sky-200">Triángulo A</span>
              </span>
              <span aria-hidden="true" className="text-slate-400 dark:text-slate-600">·</span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-orange-500/25 border border-orange-700 dark:border-orange-400" />
                <span className="font-bold text-orange-900 dark:text-orange-200">Triángulo B</span>
              </span>
            </div>
          )}

          {/* Minimal floating projector controls when in full-screen projection mode */}
          {isProjectionMode && (
            <div className="absolute top-3.5 right-4 z-50 flex items-center gap-2">
              <button
                onClick={initNewExercise}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-sky-700 dark:bg-sky-500 text-white dark:text-slate-950 text-xs font-bold rounded-lg shadow-lg hover:bg-sky-800 dark:hover:bg-sky-400 transition-colors cursor-pointer"
                title="Generar nuevo ejercicio"
              >
                <RefreshCw size={14} />
                <span className="hidden sm:inline">Nuevo ejercicio</span>
              </button>
              <button
                onClick={() => setActiveView(isRatioMode ? 'practice' : 'ratios')}
                className={`px-3 py-2 text-xs font-bold rounded-lg border shadow-lg transition-colors cursor-pointer ${
                  isRatioMode
                    ? 'bg-violet-700 dark:bg-amber-400 text-white dark:text-slate-950 border-violet-700 dark:border-amber-300'
                    : 'bg-white dark:bg-[#131e36] text-slate-900 dark:text-slate-100 border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-[#1e2e52]'
                }`}
              >
                Proporciones
              </button>
              <button
                onClick={() => setIsDarkMode((d) => !d)}
                className="w-9 h-9 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#131e36] text-slate-800 dark:text-slate-200 shadow-lg flex items-center justify-center hover:border-sky-600 dark:hover:border-sky-400 transition-colors cursor-pointer"
                title={isDarkMode ? 'Modo claro (proyector)' : 'Modo oscuro'}
                aria-label={isDarkMode ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
              >
                {isDarkMode ? <Sun size={15} /> : <Moon size={15} />}
              </button>
              <button
                onClick={() => setIsProjectionPanelOpen((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3 py-2 bg-white dark:bg-[#131e36] text-slate-900 dark:text-slate-100 text-xs font-bold rounded-lg border border-slate-300 dark:border-slate-700 shadow-lg hover:bg-slate-100 dark:hover:bg-[#1e2e52] transition-colors cursor-pointer"
              >
                <PanelRightOpen size={15} />
                <span className="hidden sm:inline">Responder</span>
              </button>
              <button
                onClick={toggleProjectionMode}
                className="inline-flex items-center gap-1.5 px-3 py-2 bg-white dark:bg-[#131e36] text-slate-900 dark:text-white text-xs font-bold rounded-lg border border-slate-300 dark:border-slate-600 shadow-lg hover:bg-rose-600 hover:text-white hover:border-rose-600 transition-colors cursor-pointer"
                title="Salir de pantalla completa"
                aria-label="Salir de pantalla completa"
              >
                <Minimize2 size={15} />
                <span className="hidden sm:inline">Salir</span>
              </button>
            </div>
          )}

          {/* Contextual Ratios Analyzer Bar (Graspable Math style with mistake discovery) */}
          {isRatioMode && (
            <div className="absolute top-14 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-24px)] max-w-2xl">
              <div
                className={`bg-white/95 dark:bg-[#131e36]/95 backdrop-blur-md rounded-2xl border-2 p-4 sm:p-5 shadow-2xl transition-colors ${
                  hasRatioMismatch
                    ? 'border-rose-500 dark:border-rose-400'
                    : 'border-slate-300 dark:border-slate-700'
                }`}
              >
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div>
                    <h2 className="text-sm sm:text-base font-bold text-slate-950 dark:text-white">
                      Verificador de proporciones
                    </h2>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                      {visibleSideIndices.length === 0
                        ? 'En este ejercicio solo se muestran ángulos; no hace falta dividir lados.'
                        : completedCount === 0
                        ? '1.º clic = numerador (arriba) · 2.º clic = denominador (abajo).'
                        : 'Haz clic en cada fracción para dividir. Usa ⇄ para invertir o × para rehacer.'}
                    </p>
                  </div>
                  <button
                    onClick={() => setActiveView('practice')}
                    className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
                    aria-label="Salir de Proporciones"
                  >
                    <X size={17} />
                  </button>
                </div>

                {visibleSideIndices.length > 0 && (
                  <div
                    className={`grid gap-3 ${
                      visibleSideIndices.length === 1
                        ? 'grid-cols-1'
                        : visibleSideIndices.length === 2
                        ? 'grid-cols-2'
                        : 'grid-cols-1 sm:grid-cols-3'
                    }`}
                  >
                    {visibleSideIndices.map((_, pos) => {
                      const data = ratioPairs[pos];
                      const isWaiting = !data && pos === ratioPairs.length && currentSelection !== null;

                      if (data) {
                        const numColor =
                          data.numTri === 't1'
                            ? 'text-sky-700 dark:text-sky-300'
                            : 'text-orange-700 dark:text-orange-300';
                        const denColor =
                          data.denTri === 't1'
                            ? 'text-sky-700 dark:text-sky-300'
                            : 'text-orange-700 dark:text-orange-300';
                        const cardIsError = data.isEvaluated && hasRatioMismatch;

                        return (
                          <div
                            key={data.id}
                            className={`relative rounded-xl border-2 transition-all min-h-[116px] flex flex-col ${
                              cardIsError
                                ? 'bg-rose-50 dark:bg-rose-500/20 border-rose-500 dark:border-rose-400 shadow-sm'
                                : data.isEvaluated
                                ? 'bg-emerald-50 dark:bg-emerald-500/20 border-emerald-500 dark:border-emerald-400/70 shadow-sm'
                                : 'bg-slate-50 dark:bg-[#0b1224] border-sky-600 dark:border-sky-400 hover:bg-sky-50 dark:hover:bg-sky-500/15 shadow-sm'
                            }`}
                          >
                            {/* Small corner controls to invert or delete this pair */}
                            <div className="absolute top-1.5 right-1.5 flex items-center gap-0.5 z-10">
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  swapRatioPair(data.id);
                                }}
                                className="w-6 h-6 rounded-md flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer"
                                title="Invertir fracción (cambiar numerador y denominador)"
                                aria-label="Invertir fracción"
                              >
                                <ArrowUpDown size={13} />
                              </button>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  removeRatioPair(data.id);
                                }}
                                className="w-6 h-6 rounded-md flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-rose-700 dark:hover:text-rose-300 hover:bg-rose-500/10 transition-colors cursor-pointer"
                                title="Quitar este par"
                                aria-label="Quitar este par"
                              >
                                <X size={13} />
                              </button>
                            </div>

                            <button
                              onClick={() => toggleRatioEvaluated(data.id)}
                              className="group flex-1 w-full px-3 pt-6 pb-3 flex flex-col items-center justify-center gap-1 cursor-pointer active:scale-[0.98]"
                              title={
                                data.isEvaluated
                                  ? 'Haz clic para volver a mostrar la fracción'
                                  : 'Haz clic para calcular la división'
                              }
                            >
                              {data.isEvaluated ? (
                                <div className="flex items-center justify-center gap-2">
                                  <div className="flex flex-col items-center leading-none font-mono tabular-nums">
                                    <span className={`text-lg sm:text-xl font-bold ${numColor}`}>
                                      {data.numVal}
                                    </span>
                                    <span className="w-10 h-[2.5px] rounded-full bg-slate-700 dark:bg-slate-300 my-1" />
                                    <span className={`text-lg sm:text-xl font-bold ${denColor}`}>
                                      {data.denVal}
                                    </span>
                                  </div>
                                  <span className="text-xl font-bold text-slate-500 dark:text-slate-300">
                                    =
                                  </span>
                                  <span
                                    className={`font-mono text-2xl sm:text-3xl font-bold tabular-nums ${
                                      cardIsError
                                        ? 'text-rose-700 dark:text-rose-200'
                                        : 'text-emerald-800 dark:text-emerald-200'
                                    }`}
                                  >
                                    {formatRatio(data.res)}
                                  </span>
                                </div>
                              ) : (
                                <>
                                  <div className="flex flex-col items-center leading-none font-mono tabular-nums">
                                    <span className={`text-2xl sm:text-3xl font-bold ${numColor}`}>
                                      {data.numVal}
                                    </span>
                                    <span className="w-14 sm:w-16 h-[3px] rounded-full bg-slate-900 dark:bg-slate-100 my-1.5 group-hover:bg-sky-600 dark:group-hover:bg-sky-400 transition-colors" />
                                    <span className={`text-2xl sm:text-3xl font-bold ${denColor}`}>
                                      {data.denVal}
                                    </span>
                                  </div>
                                  <span className="text-[11px] font-bold text-sky-700 dark:text-sky-300 mt-0.5">
                                    Toca para dividir
                                  </span>
                                </>
                              )}
                            </button>
                          </div>
                        );
                      }

                      return (
                        <div
                          key={`empty-${pos}`}
                          className={`rounded-xl border-2 border-dashed px-3 py-3.5 min-h-[116px] flex flex-col items-center justify-center transition-colors ${
                            isWaiting
                              ? 'bg-amber-50 dark:bg-amber-400/15 border-amber-500 dark:border-amber-300'
                              : 'bg-slate-50/70 dark:bg-[#0b1224]/60 border-slate-300 dark:border-slate-700'
                          }`}
                        >
                          {isWaiting && currentSelection ? (
                            <div className="flex flex-col items-center leading-none font-mono tabular-nums">
                              <span
                                className={`text-2xl font-bold ${
                                  currentSelection.triangleId === 't1'
                                    ? 'text-sky-700 dark:text-sky-300'
                                    : 'text-orange-700 dark:text-orange-300'
                                }`}
                              >
                                {currentSelection.value}
                              </span>
                              <span className="w-12 h-[3px] rounded-full bg-amber-600 dark:bg-amber-300 my-1.5" />
                              <span className="text-xl font-bold text-amber-700 dark:text-amber-300">
                                ?
                              </span>
                            </div>
                          ) : (
                            <>
                              <span className="text-sm font-bold text-slate-500 dark:text-slate-400">
                                Par {pos + 1}
                              </span>
                              <span className="text-[11px] text-slate-400 dark:text-slate-500 mt-1">
                                Toca dos lados
                              </span>
                            </>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {completedCount > 0 && (
                  <div className="mt-3 pt-3 border-t border-slate-200 dark:border-slate-700/80 flex flex-wrap items-center justify-between gap-3 text-xs">
                    {hasRatioMismatch ? (
                      <div className="flex items-start gap-2 text-rose-800 dark:text-rose-200 font-bold max-w-md">
                        <AlertCircle size={16} className="shrink-0 mt-0.5 text-rose-600 dark:text-rose-300" />
                        <span>
                          {hasOrderMismatch
                            ? '¡Los cocientes no coinciden! Invertiste el orden en alguna fracción: coloca siempre el mismo triángulo arriba (todas A/B o todas B/A).'
                            : hasHomologyMismatch
                            ? '¡Los cocientes no coinciden! Elegiste lados que no son correspondientes entre los triángulos.'
                            : '¡Los cocientes son distintos! Revisa el orden y la correspondencia de los lados.'}
                        </span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 font-semibold text-slate-700 dark:text-slate-200">
                        {evaluatedPairs.length >= 2 && (
                          <CheckCircle2 size={15} className="shrink-0 text-emerald-600 dark:text-emerald-400" />
                        )}
                        <span>
                          {evaluatedPairs.length === 0
                            ? 'Pulsa sobre una fracción para revelar su división.'
                            : evaluatedPairs.length === 1 && visibleSideIndices.length > 1
                            ? `Razón ${formatRatio(evaluatedPairs[0].res)}. Divide otro par para comprobar si coincide.`
                            : Math.abs(evaluatedPairs[0].res - 1) < 0.05
                            ? '¡Todas las razones dan k ≈ 1! Son congruentes.'
                            : `¡Razón constante k = ${formatRatio(evaluatedPairs[0].res)}! Mismo orden correcto.`}
                        </span>
                      </div>
                    )}

                    <div className="flex items-center gap-3 shrink-0">
                      {ratioPairs.some((r) => !r.isEvaluated) && (
                        <button
                          onClick={evaluateAllRatios}
                          className="px-2.5 py-1 rounded-md bg-sky-700 dark:bg-sky-500 text-white dark:text-slate-950 font-bold hover:bg-sky-800 dark:hover:bg-sky-400 transition-colors cursor-pointer"
                        >
                          Dividir todas
                        </button>
                      )}
                      <button
                        onClick={() => {
                          setRatioPairs([]);
                          setCurrentSelection(null);
                        }}
                        className="text-slate-700 dark:text-slate-300 font-bold hover:underline cursor-pointer"
                      >
                        Reiniciar
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Triangles SVG Layer */}
          <div
            className="relative w-full h-full z-10"
            style={{
              transform: `scale(${zoom})`,
              transformOrigin: 'center center',
            }}
          >
            {exercise.triangles.map((t) => (
              <Triangle
                key={t.id}
                label={t.id === 't1' ? 'A' : 'B'}
                data={t}
                updateData={updateTriangle}
                isSelected={selectedTriangleId === t.id}
                onSelect={() => setSelectedTriangleId(t.id)}
                criterion={exercise.criterion}
                exerciseType={exercise.type}
                isRatioMode={isRatioMode}
                isDrawingMode={activeTool !== 'move'}
                isProjectionMode={isProjectionMode}
                isDarkMode={isDarkMode}
                onSideClick={(val, idx) => handleSideClick(val, t.id, idx)}
                completedSideKeys={usedSideKeys}
                selectedSide={
                  currentSelection
                    ? { triangleId: currentSelection.triangleId, index: currentSelection.index }
                    : null
                }
                zoom={zoom}
              />
            ))}
          </div>

          {/* Whiteboard Marker Annotation Overlay */}
          <svg
            ref={drawOverlayRef}
            onPointerDown={handleInkPointerDown}
            onPointerMove={handleInkPointerMove}
            onPointerUp={handleInkPointerUp}
            onPointerCancel={handleInkPointerUp}
            className={`absolute inset-0 w-full h-full z-20 ${
              activeTool !== 'move'
                ? 'pointer-events-auto cursor-crosshair touch-none'
                : 'pointer-events-none'
            }`}
            aria-hidden={activeTool === 'move' && strokes.length === 0}
          >
            {strokes.map((stroke) => (
              <path
                key={stroke.id}
                d={buildSmoothPath(stroke.points)}
                fill="none"
                stroke={getInkColor(stroke.colorKey)}
                strokeWidth={isProjectionMode ? 5 : 4}
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity="0.92"
              />
            ))}
          </svg>

          {/* Floating Calculator inside Canvas */}
          {showCalculator && (
            <div className="absolute bottom-20 right-4 z-50">
              <Calculator onClose={() => setShowCalculator(false)} />
            </div>
          )}

          {/* Canvas Manipulation Toolbar */}
          <div
            className={`absolute left-1/2 -translate-x-1/2 z-40 max-w-[calc(100%-24px)] overflow-x-auto ${
              isProjectionMode ? 'bottom-4' : 'bottom-14 lg:bottom-4'
            }`}
          >
            <div className="inline-flex items-center gap-1 p-1.5 bg-white/95 dark:bg-[#131e36]/95 backdrop-blur-md rounded-xl border border-slate-300 dark:border-slate-700 shadow-lg">
              <button
                onClick={() => handleRotateStep(-45)}
                className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
                title="Rotar izquierda 45°"
                aria-label="Rotar izquierda 45 grados"
              >
                <RotateCcw size={16} />
              </button>
              <button
                onClick={() => handleRotateStep(45)}
                className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
                title="Rotar derecha 45°"
                aria-label="Rotar derecha 45 grados"
              >
                <RotateCw size={16} />
              </button>
              <button
                onClick={handleReflect}
                className={`w-9 h-9 rounded-lg flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
                  activeTriangle.isReflected
                    ? 'bg-violet-700 dark:bg-amber-400 text-white dark:text-slate-950'
                    : 'text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
                title="Reflejar figura seleccionada"
                aria-label="Reflejar figura"
              >
                <FlipHorizontal size={16} />
              </button>

              <div className="w-px h-5 bg-slate-300 dark:bg-slate-700 mx-1 shrink-0" aria-hidden="true" />

              <button
                onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.1).toFixed(2))))}
                className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
                title="Alejar"
                aria-label="Alejar vista"
              >
                <ZoomOut size={16} />
              </button>
              <span className="font-mono text-xs font-bold text-slate-900 dark:text-white tabular-nums w-11 text-center shrink-0">
                {Math.round(zoom * 100)}%
              </span>
              <button
                onClick={() => setZoom((z) => Math.min(1.8, Number((z + 0.1).toFixed(2))))}
                className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
                title="Acercar"
                aria-label="Acercar vista"
              >
                <ZoomIn size={16} />
              </button>

              <div className="w-px h-5 bg-slate-300 dark:bg-slate-700 mx-1 shrink-0" aria-hidden="true" />

              <button
                onClick={() => centerTriangles()}
                className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
                title="Centrar triángulos"
                aria-label="Centrar triángulos"
              >
                <LocateFixed size={16} />
              </button>
              <button
                onClick={() => setShowCalculator((s) => !s)}
                className={`w-9 h-9 rounded-lg flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
                  showCalculator
                    ? 'bg-sky-700 dark:bg-sky-500 text-white dark:text-slate-950'
                    : 'text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
                title="Calculadora"
                aria-label="Abrir calculadora"
              >
                <CalcIcon size={16} />
              </button>

              <div className="w-px h-5 bg-slate-300 dark:bg-slate-700 mx-1 shrink-0" aria-hidden="true" />

              {/* Whiteboard tools: Move cursor + 2 colored markers + Undo/Clear */}
              <button
                onClick={() => setActiveTool('move')}
                className={`w-9 h-9 rounded-lg flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
                  activeTool === 'move'
                    ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-950'
                    : 'text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
                title="Mover figuras"
                aria-label="Modo mover figuras"
                aria-pressed={activeTool === 'move'}
              >
                <MousePointer2 size={16} />
              </button>

              <button
                onClick={() => setActiveTool((t) => (t === 'pen-red' ? 'move' : 'pen-red'))}
                className={`relative w-9 h-9 rounded-lg flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
                  activeTool === 'pen-red'
                    ? 'bg-rose-600 dark:bg-rose-400 text-white dark:text-slate-950 shadow-sm'
                    : 'text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 border border-rose-200 dark:border-rose-900'
                }`}
                title="Plumón rojo para anotar"
                aria-label="Plumón rojo"
                aria-pressed={activeTool === 'pen-red'}
              >
                <PenTool size={16} />
                <span
                  className={`absolute bottom-1 right-1 w-2 h-2 rounded-full ${
                    activeTool === 'pen-red'
                      ? 'bg-white dark:bg-slate-950'
                      : 'bg-rose-600 dark:bg-rose-400'
                  }`}
                  aria-hidden="true"
                />
              </button>

              <button
                onClick={() => setActiveTool((t) => (t === 'pen-green' ? 'move' : 'pen-green'))}
                className={`relative w-9 h-9 rounded-lg flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
                  activeTool === 'pen-green'
                    ? 'bg-emerald-600 dark:bg-emerald-400 text-white dark:text-slate-950 shadow-sm'
                    : 'text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-900'
                }`}
                title="Plumón verde para anotar"
                aria-label="Plumón verde"
                aria-pressed={activeTool === 'pen-green'}
              >
                <PenTool size={16} />
                <span
                  className={`absolute bottom-1 right-1 w-2 h-2 rounded-full ${
                    activeTool === 'pen-green'
                      ? 'bg-white dark:bg-slate-950'
                      : 'bg-emerald-600 dark:bg-emerald-400'
                  }`}
                  aria-hidden="true"
                />
              </button>

              <button
                onClick={() => setActiveTool((t) => (t === 'pen-blue' ? 'move' : 'pen-blue'))}
                className={`relative w-9 h-9 rounded-lg flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
                  activeTool === 'pen-blue'
                    ? 'bg-blue-600 dark:bg-blue-400 text-white dark:text-slate-950 shadow-sm'
                    : 'text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/50 border border-blue-200 dark:border-blue-900'
                }`}
                title="Plumón azul para anotar"
                aria-label="Plumón azul"
                aria-pressed={activeTool === 'pen-blue'}
              >
                <PenTool size={16} />
                <span
                  className={`absolute bottom-1 right-1 w-2 h-2 rounded-full ${
                    activeTool === 'pen-blue'
                      ? 'bg-white dark:bg-slate-950'
                      : 'bg-blue-600 dark:bg-blue-400'
                  }`}
                  aria-hidden="true"
                />
              </button>

              {strokes.length > 0 && (
                <>
                  <button
                    onClick={handleUndoStroke}
                    className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
                    title="Deshacer último trazo"
                    aria-label="Deshacer último trazo"
                  >
                    <Undo2 size={16} />
                  </button>
                  <button
                    onClick={handleClearStrokes}
                    className="w-9 h-9 rounded-lg flex items-center justify-center text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors cursor-pointer shrink-0"
                    title="Borrar anotaciones"
                    aria-label="Borrar todas las anotaciones"
                  >
                    <Trash2 size={16} />
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Mobile bottom sheet toggle bar */}
          {!isProjectionMode && (
            <button
              onClick={() => setIsMobileSheetOpen((v) => !v)}
              className="lg:hidden absolute bottom-0 left-0 right-0 h-11 bg-white dark:bg-[#111a2e] border-t border-slate-300 dark:border-slate-700 px-4 flex items-center justify-between text-xs font-bold text-slate-900 dark:text-white z-40 cursor-pointer"
            >
              <span>
                {selectedType && selectedCriterion
                  ? `${selectedType} · ${selectedCriterion.split(' ')[0]}`
                  : 'Responder y controles'}
              </span>
              <span className="inline-flex items-center gap-1 text-sky-700 dark:text-sky-400">
                <span>{isMobileSheetOpen ? 'Ocultar' : 'Abrir'}</span>
                {isMobileSheetOpen ? <ChevronDown size={16} /> : <ChevronUp size={16} />}
              </span>
            </button>
          )}

          {/* Desktop sidebar collapse/expand handle (outside projection mode) */}
          {!isProjectionMode && (
            <button
              onClick={() => setIsSidebarOpen((v) => !v)}
              className="hidden lg:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/95 dark:bg-[#131e36]/95 border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-800 dark:text-slate-200 hover:text-slate-950 dark:hover:text-white hover:border-sky-600 dark:hover:border-sky-400 shadow-md transition-colors cursor-pointer absolute top-3.5 right-4 z-40"
              title={isSidebarOpen ? 'Ocultar barra lateral' : 'Mostrar barra lateral'}
              aria-label={isSidebarOpen ? 'Ocultar barra lateral' : 'Mostrar barra lateral'}
              aria-expanded={isSidebarOpen}
            >
              {isSidebarOpen ? (
                <>
                  <span>Ocultar</span>
                  <ChevronRight size={15} className="text-sky-700 dark:text-sky-400" />
                </>
              ) : (
                <>
                  <ChevronLeft size={15} className="text-sky-700 dark:text-sky-400" />
                  <span>Mostrar</span>
                </>
              )}
            </button>
          )}
        </main>

        {/* Desktop right-side Control & Analysis Deck (normal mode) */}
        {!isProjectionMode && isSidebarOpen && (
          <aside className="hidden lg:flex w-[372px] xl:w-[392px] bg-white dark:bg-[#111a2e] border-l border-slate-300 dark:border-slate-800 p-6 overflow-y-auto shrink-0 flex-col">
            {renderAnalysisContent('desktop')}
          </aside>
        )}

        {/* Projection-mode floating overlay drawer */}
        {isProjectionMode && isProjectionPanelOpen && (
          <div className="fixed inset-y-4 right-4 z-[90] w-[calc(100%-32px)] max-w-[380px] bg-white/95 dark:bg-[#111a2e]/95 backdrop-blur-md border border-slate-300 dark:border-slate-700 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-700/80 flex items-center justify-between shrink-0">
              <span className="text-sm font-bold text-slate-950 dark:text-white">Responder ejercicio</span>
              <button
                onClick={() => setIsProjectionPanelOpen(false)}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                aria-label="Cerrar panel"
              >
                <X size={18} />
              </button>
            </div>
            <div className="p-5 overflow-y-auto flex-1">
              {renderAnalysisContent('projection')}
            </div>
          </div>
        )}

        {/* Mobile slide-over drawer */}
        {!isProjectionMode && isMobileSheetOpen && (
          <div className="lg:hidden fixed inset-x-0 bottom-0 z-[90] max-h-[82vh] bg-white dark:bg-[#111a2e] border-t border-slate-300 dark:border-slate-700 rounded-t-2xl shadow-2xl flex flex-col">
            <div className="px-5 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between shrink-0">
              <span className="text-sm font-bold text-slate-950 dark:text-white">Panel de análisis</span>
              <button
                onClick={() => setIsMobileSheetOpen(false)}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                aria-label="Cerrar panel"
              >
                <X size={18} />
              </button>
            </div>
            <div className="p-5 overflow-y-auto flex-1">{renderAnalysisContent('mobile')}</div>
          </div>
        )}
      </div>

      {/* In-app Criteria Guide Modal */}
      <CriteriaGuide
        isOpen={isGuideOpen}
        onClose={() => setIsGuideOpen(false)}
        isDarkMode={isDarkMode}
      />
    </div>
  );
};

export default App;
