import React, { useState } from 'react';
import { ArrowRight, BookOpen, Maximize2, Minimize2, Sun, Moon } from 'lucide-react';

interface WelcomeScreenProps {
  onStart: () => void;
  onOpenGuide: () => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  isDarkMode: boolean;
  onToggleDarkMode: () => void;
  savedStats: { score: number; level: number; completed: number };
}

const WelcomeScreen: React.FC<WelcomeScreenProps> = ({
  onStart,
  onOpenGuide,
  isFullscreen,
  onToggleFullscreen,
  isDarkMode,
  onToggleDarkMode,
  savedStats,
}) => {
  const [previewMode, setPreviewMode] = useState<'congruencia' | 'semejanza'>('semejanza');

  const isSimilar = previewMode === 'semejanza';
  const scaleB = isSimilar ? 1.38 : 1;

  const triA = [
    { x: -64, y: 42 },
    { x: 64, y: 42 },
    { x: -18, y: -48 },
  ];

  const triB = triA.map((p) => ({
    x: p.x * scaleB,
    y: p.y * scaleB,
  }));

  const toPoints = (pts: { x: number; y: number }[]) =>
    pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

  const strokeA = isDarkMode ? '#38bdf8' : '#0369a1';
  const fillA = isDarkMode ? 'rgba(56, 189, 248, 0.2)' : 'rgba(2, 132, 199, 0.16)';
  const textA = isDarkMode ? '#bae6fd' : '#0c4a6e';

  const strokeB = isDarkMode ? '#fb923c' : '#c2410c';
  const fillB = isDarkMode ? 'rgba(251, 146, 60, 0.2)' : 'rgba(234, 88, 12, 0.16)';
  const textB = isDarkMode ? '#fed7aa' : '#7c2d12';

  const nodeBg = isDarkMode ? '#0b1224' : '#ffffff';
  const gridAxis = isDarkMode ? '#334155' : '#94a3b8';

  return (
    <div className="min-h-screen w-full hero-backdrop flex flex-col">
      {/* Clean 3-zone top bar */}
      <header className="h-16 px-6 lg:px-12 flex items-center justify-between gap-6 border-b border-slate-300/80 dark:border-slate-800/90 bg-white/90 dark:bg-[#0b1224]/85 backdrop-blur-md">
        <span className="text-lg font-bold tracking-tight text-slate-950 dark:text-white whitespace-nowrap shrink-0 font-display">
          Geométrate
        </span>

        <nav className="hidden sm:flex items-center gap-6 text-sm font-medium text-slate-700 dark:text-slate-300">
          <button
            onClick={onStart}
            className="hover:text-slate-950 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Práctica
          </button>
          <button
            onClick={onOpenGuide}
            className="hover:text-slate-950 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Guía de criterios
          </button>
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={onToggleDarkMode}
            className="w-9 h-9 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#131e36] text-slate-700 dark:text-slate-200 hover:border-sky-600 dark:hover:border-sky-400 flex items-center justify-center transition-colors cursor-pointer"
            title={isDarkMode ? 'Cambiar a modo claro (proyector)' : 'Cambiar a modo oscuro'}
            aria-label={isDarkMode ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
          >
            {isDarkMode ? <Sun size={16} /> : <Moon size={16} />}
          </button>
          <button
            onClick={onToggleFullscreen}
            className="w-9 h-9 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#131e36] text-slate-700 dark:text-slate-200 hover:border-sky-600 dark:hover:border-sky-400 flex items-center justify-center transition-colors cursor-pointer"
            title={isFullscreen ? 'Salir de pantalla completa' : 'Proyectar en pantalla completa'}
            aria-label={isFullscreen ? 'Salir de pantalla completa' : 'Proyectar en pantalla completa'}
          >
            {isFullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
          </button>
          <button
            onClick={onStart}
            className="px-4 py-2 bg-sky-700 dark:bg-sky-500 text-white dark:text-slate-950 text-sm font-bold rounded-lg hover:bg-sky-800 dark:hover:bg-sky-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
          >
            {savedStats.completed > 0 ? 'Continuar' : 'Empezar'}
          </button>
        </div>
      </header>

      {/* Balanced 2-column hero */}
      <main className="flex-1 flex items-center justify-center px-6 py-10 lg:px-12 lg:py-14">
        <div className="w-full max-w-6xl grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-stretch">
          {/* Left editorial column */}
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-xs font-bold text-sky-700 dark:text-sky-400 tracking-wide mb-4">
              Laboratorio interactivo de geometría
            </p>

            <h1 className="text-[clamp(2.25rem,4.2vw,3.5rem)] leading-[1.08] font-bold tracking-tight text-slate-950 dark:text-white text-balance mb-5">
              Comprende congruencia y semejanza manipulando triángulos
            </h1>

            <p className="text-base leading-relaxed text-slate-700 dark:text-slate-300 max-w-xl mb-8">
              Arrastra, rota y refleja figuras sobre un plano de alto contraste listo para proyectar en clase, iPad o celular. Compara ángulos, comprueba razones e identifica el criterio exacto.
            </p>

            <div className="flex flex-wrap items-center gap-3 mb-10">
              <button
                onClick={onStart}
                className="inline-flex items-center gap-2.5 px-6 py-3.5 bg-sky-700 dark:bg-sky-500 text-white dark:text-slate-950 text-sm font-bold rounded-lg hover:bg-sky-800 dark:hover:bg-sky-400 transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
              >
                <span>{savedStats.completed > 0 ? 'Continuar práctica' : 'Comenzar práctica'}</span>
                <ArrowRight size={17} />
              </button>

              <button
                onClick={onOpenGuide}
                className="inline-flex items-center gap-2 px-5 py-3.5 bg-white dark:bg-[#131e36] text-slate-900 dark:text-slate-100 text-sm font-semibold rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-[#1a2947] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <BookOpen size={16} className="text-violet-700 dark:text-amber-400" />
                <span>Ver criterios</span>
              </button>
            </div>

            <div className="pt-6 border-t border-slate-300/80 dark:border-slate-800 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-slate-600 dark:text-slate-400 font-medium">
              <span>Criterios LLL, LAL, ALA y AA</span>
              <span aria-hidden="true" className="text-slate-400 dark:text-slate-700">·</span>
              <span>Verificador de proporciones</span>
              <span aria-hidden="true" className="text-slate-400 dark:text-slate-700">·</span>
              <span>
                {savedStats.completed > 0
                  ? `Progreso: ${savedStats.completed} ${savedStats.completed === 1 ? 'reto' : 'retos'} · ${savedStats.score} pts`
                  : 'Optimizado para proyector'}
              </span>
            </div>
          </div>

          {/* Right live interactive preview */}
          <div className="lg:col-span-6 flex">
            <div className="w-full bg-white dark:bg-[#131e36] rounded-2xl border border-slate-300 dark:border-slate-700/80 shadow-xl flex flex-col overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-700/80 flex items-center justify-between gap-4">
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Vista previa conceptual
                </span>
                <div className="inline-flex items-center p-1 bg-slate-100 dark:bg-[#0b1224] rounded-lg border border-slate-200 dark:border-slate-700/70">
                  <button
                    onClick={() => setPreviewMode('congruencia')}
                    className={`px-3 py-1.5 text-xs font-bold rounded-md transition-all whitespace-nowrap cursor-pointer ${
                      !isSimilar
                        ? 'bg-sky-700 dark:bg-sky-500 text-white dark:text-slate-950 shadow-sm'
                        : 'text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
                    }`}
                  >
                    Congruencia
                  </button>
                  <button
                    onClick={() => setPreviewMode('semejanza')}
                    className={`px-3 py-1.5 text-xs font-bold rounded-md transition-all whitespace-nowrap cursor-pointer ${
                      isSimilar
                        ? 'bg-orange-600 dark:bg-orange-400 text-white dark:text-slate-950 shadow-sm'
                        : 'text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
                    }`}
                  >
                    Semejanza
                  </button>
                </div>
              </div>

              <div className="relative flex-1 min-h-[320px] drafting-grid flex items-center justify-center p-4">
                <svg
                  viewBox="0 0 460 280"
                  className="w-full h-full max-h-[310px]"
                  aria-label="Comparación visual entre Triángulo A y Triángulo B"
                >
                  <line x1="230" y1="20" x2="230" y2="260" stroke={gridAxis} strokeWidth="1" strokeDasharray="4 4" opacity="0.6" />
                  <line x1="20" y1="145" x2="440" y2="145" stroke={gridAxis} strokeWidth="1" strokeDasharray="4 4" opacity="0.6" />

                  {isSimilar && (
                    <g opacity="0.55">
                      <line x1="128" y1="145" x2="320" y2="145" stroke="#64748b" strokeWidth="1" strokeDasharray="3 4" />
                      <line x1="128" y1="100" x2="320" y2="80" stroke="#64748b" strokeWidth="1" strokeDasharray="3 4" />
                    </g>
                  )}

                  {/* Triangle A */}
                  <g transform="translate(132, 152)">
                    <polygon
                      points={toPoints(triA)}
                      fill={fillA}
                      stroke={strokeA}
                      strokeWidth="2.8"
                      strokeLinejoin="round"
                    />
                    {triA.map((pt, i) => (
                      <circle key={i} cx={pt.x} cy={pt.y} r="4" fill={nodeBg} stroke={strokeA} strokeWidth="2.2" />
                    ))}
                    <text x="0" y="62" textAnchor="middle" fill={textA} className="text-[12px] font-bold font-mono tabular-nums">
                      6
                    </text>
                    <text x="-54" y="-6" textAnchor="end" fill={textA} className="text-[12px] font-bold font-mono tabular-nums">
                      5
                    </text>
                    <text x="36" y="-8" textAnchor="start" fill={textA} className="text-[12px] font-bold font-mono tabular-nums">
                      5,4
                    </text>
                    <text x="0" y="18" textAnchor="middle" fill={strokeA} className="text-[13px] font-bold">
                      A
                    </text>
                  </g>

                  {/* Triangle B */}
                  <g
                    transform={`translate(326, 152) ${isSimilar ? '' : 'rotate(180)'}`}
                    style={{ transition: 'transform 350ms cubic-bezier(0.16, 1, 0.3, 1)' }}
                  >
                    <polygon
                      points={toPoints(triB)}
                      fill={fillB}
                      stroke={strokeB}
                      strokeWidth="2.8"
                      strokeLinejoin="round"
                    />
                    {triB.map((pt, i) => (
                      <circle key={i} cx={pt.x} cy={pt.y} r="4" fill={nodeBg} stroke={strokeB} strokeWidth="2.2" />
                    ))}
                    <g transform={isSimilar ? undefined : 'rotate(-180)'}>
                      <text
                        x="0"
                        y={isSimilar ? 78 : -54}
                        textAnchor="middle"
                        fill={textB}
                        className="text-[12px] font-bold font-mono tabular-nums"
                      >
                        {isSimilar ? '8,3' : '6'}
                      </text>
                      <text
                        x={isSimilar ? -72 : 52}
                        y={isSimilar ? -10 : 14}
                        textAnchor={isSimilar ? 'end' : 'start'}
                        fill={textB}
                        className="text-[12px] font-bold font-mono tabular-nums"
                      >
                        {isSimilar ? '6,9' : '5'}
                      </text>
                      <text
                        x={isSimilar ? 50 : -36}
                        y={isSimilar ? -14 : 16}
                        textAnchor={isSimilar ? 'start' : 'end'}
                        fill={textB}
                        className="text-[12px] font-bold font-mono tabular-nums"
                      >
                        {isSimilar ? '7,5' : '5,4'}
                      </text>
                      <text x="0" y={isSimilar ? 20 : -8} textAnchor="middle" fill={strokeB} className="text-[13px] font-bold">
                        B
                      </text>
                    </g>
                  </g>
                </svg>
              </div>

              <div className="px-5 py-4 border-t border-slate-200 dark:border-slate-700/80 flex items-center justify-between gap-4 bg-slate-50 dark:bg-[#0e172d]">
                <div className="text-xs text-slate-700 dark:text-slate-300">
                  {isSimilar ? (
                    <span>Misma forma, lados multiplicados por <strong className="font-mono text-slate-950 dark:text-white">1,38</strong></span>
                  ) : (
                    <span>Misma forma y tamaño aunque B esté rotado <strong className="font-mono text-slate-950 dark:text-white">180°</strong></span>
                  )}
                </div>
                <span className="font-mono text-xs font-bold text-violet-800 dark:text-amber-300 tabular-nums shrink-0">
                  {isSimilar ? 'k = 1,38' : 'k = 1,00'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default WelcomeScreen;
