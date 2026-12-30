import React, { useState } from 'react';
import { X } from 'lucide-react';

interface CriteriaGuideProps {
  isOpen: boolean;
  onClose: () => void;
  isDarkMode?: boolean;
}

interface CriterionCardData {
  code: string;
  name: string;
  description: string;
  rule: string;
  diagram: 'LLL' | 'LAL' | 'ALA' | 'AA';
  kind: 'congruencia' | 'semejanza';
}

const CONGRUENCE_CRITERIA: CriterionCardData[] = [
  {
    code: 'LLL',
    name: 'Lado – Lado – Lado',
    description: 'Si los tres lados de un triángulo miden exactamente igual que los tres lados del otro, ambos son congruentes.',
    rule: 'a = a′ · b = b′ · c = c′',
    diagram: 'LLL',
    kind: 'congruencia',
  },
  {
    code: 'LAL',
    name: 'Lado – Ángulo – Lado',
    description: 'Dos lados y el ángulo comprendido exactamente entre ellos coinciden en medida.',
    rule: 'a = a′ · ∠C = ∠C′ · b = b′',
    diagram: 'LAL',
    kind: 'congruencia',
  },
  {
    code: 'ALA',
    name: 'Ángulo – Lado – Ángulo',
    description: 'Dos ángulos y el lado que comparten entre ambos son idénticos en medida.',
    rule: '∠A = ∠A′ · c = c′ · ∠B = ∠B′',
    diagram: 'ALA',
    kind: 'congruencia',
  },
];

const SIMILARITY_CRITERIA: CriterionCardData[] = [
  {
    code: 'AA',
    name: 'Ángulo – Ángulo',
    description: 'Con dos pares de ángulos iguales el tercero también coincide, garantizando la misma forma.',
    rule: '∠A = ∠A′ · ∠B = ∠B′',
    diagram: 'AA',
    kind: 'semejanza',
  },
  {
    code: 'LLL',
    name: 'Lado – Lado – Lado',
    description: 'Los tres pares de lados correspondientes guardan la misma razón constante k.',
    rule: 'a′/a = b′/b = c′/c = k',
    diagram: 'LLL',
    kind: 'semejanza',
  },
  {
    code: 'LAL',
    name: 'Lado – Ángulo – Lado',
    description: 'Dos lados proporcionales con la misma razón k y el ángulo comprendido entre ellos igual.',
    rule: 'a′/a = b′/b = k · ∠C = ∠C′',
    diagram: 'LAL',
    kind: 'semejanza',
  },
];

const MiniTriangleDiagram: React.FC<{
  diagram: CriterionCardData['diagram'];
  isSimilar: boolean;
  isDarkMode: boolean;
}> = ({ diagram, isSimilar, isDarkMode }) => {
  const showAllSides = diagram === 'LLL';
  const showTwoSides = diagram === 'LAL';
  const showBaseSide = diagram === 'ALA';
  const showTopAngle = diagram === 'LAL';
  const showBaseAngles = diagram === 'ALA' || diagram === 'AA';

  const colorA = isDarkMode ? '#38bdf8' : '#0369a1';
  const fillA = isDarkMode ? 'rgba(56,189,248,0.18)' : 'rgba(2,132,199,0.16)';
  const colorB = isDarkMode ? '#fb923c' : '#c2410c';
  const fillB = isDarkMode ? 'rgba(251,146,60,0.18)' : 'rgba(234,88,12,0.16)';
  const angleStroke = isDarkMode ? '#fde047' : '#6d28d9';
  const angleFill = isDarkMode ? 'rgba(251,191,36,0.45)' : 'rgba(139,92,246,0.35)';

  const drawTri = (xOffset: number, scale: number, strokeColor: string, fillColor: string) => {
    const p1 = { x: -34 * scale, y: 24 * scale };
    const p2 = { x: 34 * scale, y: 24 * scale };
    const p3 = { x: -6 * scale, y: -28 * scale };

    return (
      <g transform={`translate(${xOffset}, ${36 + (1 - scale) * 14})`}>
        <polygon
          points={`${p1.x},${p1.y} ${p2.x},${p2.y} ${p3.x},${p3.y}`}
          fill={fillColor}
          stroke={strokeColor}
          strokeWidth="1.6"
          strokeLinejoin="round"
        />

        {(showAllSides || showBaseSide) && (
          <line x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke={strokeColor} strokeWidth="3.8" strokeLinecap="round" />
        )}
        {(showAllSides || showTwoSides) && (
          <>
            <line x1={p1.x} y1={p1.y} x2={p3.x} y2={p3.y} stroke={strokeColor} strokeWidth="3.8" strokeLinecap="round" />
            <line x1={p2.x} y1={p2.y} x2={p3.x} y2={p3.y} stroke={strokeColor} strokeWidth="3.8" strokeLinecap="round" />
          </>
        )}

        {showTopAngle && (
          <circle cx={p3.x} cy={p3.y + 7 * scale} r={5 * scale} fill={angleFill} stroke={angleStroke} strokeWidth="1.4" />
        )}
        {showBaseAngles && (
          <>
            <circle cx={p1.x + 8 * scale} cy={p1.y - 4 * scale} r={4.8 * scale} fill={angleFill} stroke={angleStroke} strokeWidth="1.4" />
            <circle cx={p2.x - 10 * scale} cy={p2.y - 4 * scale} r={4.8 * scale} fill={angleFill} stroke={angleStroke} strokeWidth="1.4" />
          </>
        )}
      </g>
    );
  };

  return (
    <svg
      viewBox="0 0 180 76"
      className="w-full h-[78px] bg-[#eef4fc] dark:bg-[#0b1224] rounded-lg border border-slate-200 dark:border-slate-700/80"
    >
      {drawTri(46, isSimilar ? 0.78 : 0.96, colorA, fillA)}
      <text
        x="90"
        y="42"
        textAnchor="middle"
        fill={isDarkMode ? '#cbd5e1' : '#334155'}
        className="text-[12px] font-mono font-bold"
      >
        {isSimilar ? '~' : '≅'}
      </text>
      {drawTri(134, 1.0, colorB, fillB)}
    </svg>
  );
};

const CriteriaGuide: React.FC<CriteriaGuideProps> = ({ isOpen, onClose, isDarkMode = false }) => {
  const [tab, setTab] = useState<'congruencia' | 'semejanza'>('congruencia');

  if (!isOpen) return null;

  const list = tab === 'congruencia' ? CONGRUENCE_CRITERIA : SIMILARITY_CRITERIA;

  return (
    <div
      className="fixed inset-0 z-[1000] flex items-center justify-center p-4 bg-slate-950/55 dark:bg-slate-950/75 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="guide-title"
    >
      <div
        className="w-full max-w-2xl bg-white dark:bg-[#131e36] rounded-2xl border border-slate-300 dark:border-slate-700 shadow-2xl overflow-hidden flex flex-col max-h-[88vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-700/80 flex items-center justify-between gap-4">
          <div>
            <h2 id="guide-title" className="text-lg font-bold text-slate-950 dark:text-white">
              Guía de criterios
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Compara las condiciones que garantizan congruencia o semejanza.
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            aria-label="Cerrar guía"
          >
            <X size={18} />
          </button>
        </div>

        <div className="px-6 pt-4 pb-2 flex items-center justify-between gap-4 flex-wrap">
          <div className="inline-flex p-1 bg-slate-100 dark:bg-[#0b1224] rounded-lg border border-slate-200 dark:border-slate-700/80">
            <button
              onClick={() => setTab('congruencia')}
              className={`px-4 py-2 text-xs font-bold rounded-md transition-all cursor-pointer ${
                tab === 'congruencia'
                  ? 'bg-sky-700 dark:bg-sky-500 text-white dark:text-slate-950 shadow-sm'
                  : 'text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
              }`}
            >
              Congruencia (≅)
            </button>
            <button
              onClick={() => setTab('semejanza')}
              className={`px-4 py-2 text-xs font-bold rounded-md transition-all cursor-pointer ${
                tab === 'semejanza'
                  ? 'bg-orange-600 dark:bg-orange-400 text-white dark:text-slate-950 shadow-sm'
                  : 'text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
              }`}
            >
              Semejanza (~)
            </button>
          </div>

          <span className="text-xs font-mono font-semibold text-slate-700 dark:text-slate-300">
            {tab === 'congruencia' ? 'Razón entre lados: k = 1' : 'Razón constante: k ≠ 1'}
          </span>
        </div>

        <div className="px-6 py-4 overflow-y-auto grid grid-cols-1 md:grid-cols-3 gap-4">
          {list.map((item) => (
            <div
              key={`${tab}-${item.code}`}
              className="flex flex-col gap-3 p-4 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-[#182542]"
            >
              <MiniTriangleDiagram
                diagram={item.diagram}
                isSimilar={tab === 'semejanza'}
                isDarkMode={isDarkMode}
              />
              <div>
                <div className="flex items-baseline gap-2 mb-1">
                  <span className="font-mono text-sm font-bold text-slate-950 dark:text-white">{item.code}</span>
                  <span className="text-xs text-slate-600 dark:text-slate-400 truncate">{item.name}</span>
                </div>
                <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300 mb-3">
                  {item.description}
                </p>
              </div>
              <div className="mt-auto pt-2.5 border-t border-slate-200 dark:border-slate-700/80 font-mono text-[11px] font-bold text-violet-800 dark:text-amber-300 tabular-nums">
                {item.rule}
              </div>
            </div>
          ))}
        </div>

        <div className="px-6 py-3.5 bg-slate-100 dark:bg-[#0e172d] border-t border-slate-200 dark:border-slate-700/80 flex items-center justify-between gap-4 text-xs text-slate-700 dark:text-slate-300">
          <span>
            Usa la vista <strong className="text-slate-950 dark:text-white">Proporciones</strong> para comprobar si B / A da el mismo valor k en cada par.
          </span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-sky-700 dark:bg-sky-500 text-white dark:text-slate-950 text-xs font-bold rounded-md hover:bg-sky-800 dark:hover:bg-sky-400 transition-colors cursor-pointer whitespace-nowrap"
          >
            Entendido
          </button>
        </div>
      </div>
    </div>
  );
};

export default CriteriaGuide;
