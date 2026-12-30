import React, { useState } from 'react';
import { X, Delete } from 'lucide-react';

interface CalculatorProps {
  onClose: () => void;
}

const Calculator: React.FC<CalculatorProps> = ({ onClose }) => {
  const [display, setDisplay] = useState('0');
  const [equation, setEquation] = useState('');
  const [shouldReset, setShouldReset] = useState(false);

  const handleDigit = (digit: string) => {
    if (display === 'Error') {
      setDisplay(digit === '.' ? '0.' : digit);
      setShouldReset(false);
      return;
    }
    if (digit === '.') {
      if (shouldReset) {
        setDisplay('0.');
        setShouldReset(false);
        return;
      }
      if (!display.includes('.')) {
        setDisplay((prev) => prev + '.');
      }
      return;
    }
    if (shouldReset || display === '0') {
      setDisplay(digit);
      setShouldReset(false);
    } else {
      setDisplay((prev) => prev + digit);
    }
  };

  const evaluate = (firstStr: string, op: string, secondStr: string): number | null => {
    const num1 = parseFloat(firstStr);
    const num2 = parseFloat(secondStr);
    if (Number.isNaN(num1) || Number.isNaN(num2)) return null;
    if (op === '÷') {
      if (num2 === 0) return null;
      return num1 / num2;
    }
    if (op === '×') return num1 * num2;
    if (op === '+') return num1 + num2;
    if (op === '-') return num1 - num2;
    return num2;
  };

  const handleOp = (op: string) => {
    if (display === 'Error') return;
    if (equation && !shouldReset) {
      const [firstStr, prevOp] = equation.trim().split(' ');
      const res = evaluate(firstStr, prevOp, display);
      if (res === null) {
        setDisplay('Error');
        setEquation('');
        setShouldReset(true);
        return;
      }
      const rounded = Number(res.toFixed(4)).toString();
      setDisplay(rounded);
      setEquation(`${rounded} ${op} `);
    } else {
      setEquation(`${display} ${op} `);
    }
    setShouldReset(true);
  };

  const calculate = () => {
    if (!equation) return;
    const [firstStr, op] = equation.trim().split(' ');
    const res = evaluate(firstStr, op, display);
    if (res === null) {
      setDisplay('Error');
      setEquation('');
      setShouldReset(true);
      return;
    }
    setDisplay(Number(res.toFixed(4)).toString());
    setEquation('');
    setShouldReset(true);
  };

  const clear = () => {
    setDisplay('0');
    setEquation('');
    setShouldReset(false);
  };

  const backspace = () => {
    if (shouldReset || display === 'Error') {
      setDisplay('0');
      setShouldReset(false);
      return;
    }
    setDisplay((prev) => (prev.length > 1 ? prev.slice(0, -1) : '0'));
  };

  const btnBase =
    'h-11 rounded-lg text-sm font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500';

  return (
    <div
      className="bg-white dark:bg-[#131e36] text-slate-900 dark:text-slate-100 p-4 rounded-2xl shadow-2xl border border-slate-300 dark:border-slate-700/90 w-[272px] select-none"
      role="region"
      aria-label="Calculadora"
    >
      <div className="flex justify-between items-center mb-3">
        <span className="text-xs font-bold text-slate-700 dark:text-slate-300">Calculadora</span>
        <button
          onClick={onClose}
          className="w-7 h-7 rounded-md flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          aria-label="Cerrar calculadora"
        >
          <X size={15} />
        </button>
      </div>

      <div className="bg-slate-100 dark:bg-[#0b1224] border border-slate-300 dark:border-slate-700/80 px-3.5 py-3 rounded-xl mb-3 text-right overflow-hidden">
        <div className="text-[11px] text-slate-600 dark:text-slate-400 font-mono h-4 truncate tabular-nums">
          {equation}
        </div>
        <div className="text-2xl font-bold font-mono text-slate-950 dark:text-white truncate tabular-nums">
          {display}
        </div>
      </div>

      <div className="grid grid-cols-4 gap-1.5">
        <button
          onClick={clear}
          className={`${btnBase} col-span-2 bg-rose-100 dark:bg-rose-500/15 text-rose-800 dark:text-rose-300 hover:bg-rose-200 dark:hover:bg-rose-500/25 border border-rose-300 dark:border-rose-500/30`}
        >
          Limpiar
        </button>
        <button
          onClick={backspace}
          className={`${btnBase} bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 flex items-center justify-center border border-slate-300 dark:border-slate-700`}
          aria-label="Borrar último dígito"
        >
          <Delete size={16} />
        </button>
        <button
          onClick={() => handleOp('÷')}
          className={`${btnBase} bg-sky-100 dark:bg-sky-500/20 text-sky-900 dark:text-sky-300 hover:bg-sky-200 dark:hover:bg-sky-500/30 border border-sky-300 dark:border-sky-400/30 text-base font-mono font-bold`}
        >
          ÷
        </button>

        {['7', '8', '9'].map((d) => (
          <button
            key={d}
            onClick={() => handleDigit(d)}
            className={`${btnBase} bg-slate-50 dark:bg-slate-800/80 border border-slate-300 dark:border-slate-700/80 hover:bg-slate-200/70 dark:hover:bg-slate-700 text-slate-950 dark:text-white font-mono tabular-nums`}
          >
            {d}
          </button>
        ))}
        <button
          onClick={() => handleOp('×')}
          className={`${btnBase} bg-sky-100 dark:bg-sky-500/20 text-sky-900 dark:text-sky-300 hover:bg-sky-200 dark:hover:bg-sky-500/30 border border-sky-300 dark:border-sky-400/30 text-base font-mono font-bold`}
        >
          ×
        </button>

        {['4', '5', '6'].map((d) => (
          <button
            key={d}
            onClick={() => handleDigit(d)}
            className={`${btnBase} bg-slate-50 dark:bg-slate-800/80 border border-slate-300 dark:border-slate-700/80 hover:bg-slate-200/70 dark:hover:bg-slate-700 text-slate-950 dark:text-white font-mono tabular-nums`}
          >
            {d}
          </button>
        ))}
        <button
          onClick={() => handleOp('-')}
          className={`${btnBase} bg-sky-100 dark:bg-sky-500/20 text-sky-900 dark:text-sky-300 hover:bg-sky-200 dark:hover:bg-sky-500/30 border border-sky-300 dark:border-sky-400/30 text-base font-mono font-bold`}
        >
          −
        </button>

        {['1', '2', '3'].map((d) => (
          <button
            key={d}
            onClick={() => handleDigit(d)}
            className={`${btnBase} bg-slate-50 dark:bg-slate-800/80 border border-slate-300 dark:border-slate-700/80 hover:bg-slate-200/70 dark:hover:bg-slate-700 text-slate-950 dark:text-white font-mono tabular-nums`}
          >
            {d}
          </button>
        ))}
        <button
          onClick={() => handleOp('+')}
          className={`${btnBase} bg-sky-100 dark:bg-sky-500/20 text-sky-900 dark:text-sky-300 hover:bg-sky-200 dark:hover:bg-sky-500/30 border border-sky-300 dark:border-sky-400/30 text-base font-mono font-bold`}
        >
          +
        </button>

        <button
          onClick={() => handleDigit('0')}
          className={`${btnBase} col-span-2 bg-slate-50 dark:bg-slate-800/80 border border-slate-300 dark:border-slate-700/80 hover:bg-slate-200/70 dark:hover:bg-slate-700 text-slate-950 dark:text-white font-mono tabular-nums`}
        >
          0
        </button>
        <button
          onClick={() => handleDigit('.')}
          className={`${btnBase} bg-slate-50 dark:bg-slate-800/80 border border-slate-300 dark:border-slate-700/80 hover:bg-slate-200/70 dark:hover:bg-slate-700 text-slate-950 dark:text-white font-mono`}
        >
          .
        </button>
        <button
          onClick={calculate}
          className={`${btnBase} bg-emerald-600 dark:bg-emerald-500 text-white dark:text-slate-950 hover:bg-emerald-700 dark:hover:bg-emerald-400 font-mono text-base font-bold`}
        >
          =
        </button>
      </div>
    </div>
  );
};

export default Calculator;
