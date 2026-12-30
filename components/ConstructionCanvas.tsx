
import React, { useState, useRef, useEffect } from 'react';
import { MousePointer2, Circle as CircleIcon, Trash2, Ruler, Triangle as TriangleIcon, MoveUpRight } from 'lucide-react';
// Import Point to fix "Cannot find name 'Point'" error
import { Point, ConstructionPoint, ConstructionElement } from '../types';
import { getDistance, getCircleIntersection, getLineIntersection, getRayCircleIntersection } from '../utils/geometry';

const ConstructionCanvas: React.FC = () => {
  const [points, setPoints] = useState<ConstructionPoint[]>([]);
  const [elements, setElements] = useState<ConstructionElement[]>([]);
  const [tool, setTool] = useState<'point' | 'segment' | 'circle' | 'angle'>('point');
  const [angles, setAngles] = useState<{[key: string]: number}>({});
  const canvasRef = useRef<SVGSVGElement>(null);

  // Sistema de detección de cierres de triángulo (LLL, LAL, ALA)
  useEffect(() => {
    if (points.length < 2 || points.length >= 3) return;
    const pA = points[0];
    const pB = points[1];
    
    const circles = elements.filter(e => e.type === 'circle');
    const angleKeys = Object.keys(angles);
    
    // Fix: Point type is now correctly imported
    let intersection: Point | null = null;

    // Caso LLL: Dos círculos
    if (circles.length >= 2) {
      const c1 = circles[0];
      const c2 = circles[1];
      const p1 = points.find(p => p.id === c1.points[0]);
      const p2 = points.find(p => p.id === c2.points[0]);
      if (p1 && p2 && c1.radius && c2.radius) {
        intersection = getCircleIntersection(p1, c1.radius, p2, c2.radius);
      }
    } 
    // Caso ALA: Dos ángulos
    else if (angleKeys.length >= 2) {
      intersection = getLineIntersection(pA, angles[pA.id], pB, angles[pB.id]);
    }
    // Caso LAL: Un ángulo y un círculo en el otro punto
    else if (angleKeys.length === 1 && circles.length === 1) {
      const pAng = points.find(p => p.id === angleKeys[0])!;
      const c = circles[0];
      const pCirc = points.find(p => p.id === c.points[0])!;
      
      // Si el círculo está en el mismo punto que el ángulo (LAL clásico)
      if (pAng.id === pCirc.id && c.radius) {
         intersection = getRayCircleIntersection(pCirc, c.radius, pAng, angles[pAng.id]);
      }
    }

    if (intersection) {
      const id = `p-auto-${Date.now()}`;
      const newPoint = { ...intersection, id, label: 'C' };
      setPoints(prev => [...prev, newPoint]);
      setElements(prev => [
        ...prev,
        { id: `s-ac-${Date.now()}`, type: 'segment', points: [pA.id, id], color: '#4f46e5' },
        { id: `s-bc-${Date.now()}`, type: 'segment', points: [pB.id, id], color: '#4f46e5' }
      ]);
    }
  }, [elements, points, angles]);

  const addPoint = (x: number, y: number) => {
    if (points.length >= 3) return;
    const id = `p-${Date.now()}`;
    const label = points.length === 0 ? 'A' : (points.length === 1 ? 'B' : 'C');
    setPoints([...points, { id, x, y, label }]);
  };

  const handleCanvasClick = (e: React.MouseEvent) => {
    if (tool !== 'point' || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    addPoint(e.clientX - rect.left, e.clientY - rect.top);
  };

  const handlePointClick = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (tool === 'point') return;

    if (tool === 'segment') {
      const sizeStr = prompt("Longitud del segmento (base):", "6");
      if (sizeStr) {
        const size = parseFloat(sizeStr);
        const p1 = points.find(p => p.id === id)!;
        const p2Id = `p-b-${Date.now()}`;
        const p2 = { x: p1.x + size * 30, y: p1.y, id: p2Id, label: 'B' };
        setPoints(prev => [...prev, p2]);
        setElements(prev => [...prev, { id: `s-base-${Date.now()}`, type: 'segment', points: [id, p2Id], color: '#4f46e5' }]);
      }
    } else if (tool === 'circle') {
      const radiusStr = prompt("Radio (lado):", "5");
      if (radiusStr) {
        const radius = parseFloat(radiusStr) * 30;
        setElements(prev => [...prev, { id: `c-${Date.now()}`, type: 'circle', points: [id], radius, color: '#0ea5e9' }]);
      }
    } else if (tool === 'angle') {
      const angStr = prompt("Ángulo en grados (ej: 60):", "60");
      if (angStr) {
        setAngles(prev => ({ ...prev, [id]: parseFloat(angStr) }));
      }
    }
  };

  return (
    <div className="flex flex-col h-full bg-white rounded-[2.5rem] overflow-hidden shadow-xl border border-slate-200">
      <div className="bg-slate-900 p-3 flex justify-around border-b border-slate-800">
        <button onClick={() => setTool('point')} title="Punto" className={`p-4 rounded-2xl transition-all ${tool === 'point' ? 'bg-indigo-600 text-white' : 'text-slate-400'}`}>
          <MousePointer2 size={22} />
        </button>
        <button onClick={() => setTool('segment')} title="Segmento Base" className={`p-4 rounded-2xl transition-all ${tool === 'segment' ? 'bg-indigo-600 text-white' : 'text-slate-400'}`}>
          <Ruler size={22} />
        </button>
        <button onClick={() => setTool('circle')} title="Circunferencia (Lado)" className={`p-4 rounded-2xl transition-all ${tool === 'circle' ? 'bg-indigo-600 text-white' : 'text-slate-400'}`}>
          <CircleIcon size={22} />
        </button>
        <button onClick={() => setTool('angle')} title="Ángulo" className={`p-4 rounded-2xl transition-all ${tool === 'angle' ? 'bg-indigo-600 text-white' : 'text-slate-400'}`}>
          <MoveUpRight size={22} />
        </button>
        <button onClick={() => {setPoints([]); setElements([]); setAngles({});}} className="p-4 text-rose-400"><Trash2 size={22} /></button>
      </div>

      <div className="flex-1 relative bg-slate-50 overflow-hidden">
        <div className="absolute top-4 left-6 z-10 pointer-events-none">
           <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-1">Laboratorio de Construcción</h3>
           <p className="text-[11px] text-slate-800 font-bold bg-white/80 backdrop-blur-sm p-2 rounded-lg border border-slate-100 shadow-sm max-w-[200px]">
             {points.length === 0 && "1. Toca para colocar el punto A."}
             {points.length === 1 && "2. Usa Regla para el segmento AB."}
             {points.length === 2 && "3. Usa Círculos (LLL), Ángulos (ALA) o ambos (LAL) para hallar C."}
           </p>
        </div>

        <svg ref={canvasRef} className="w-full h-full" onClick={handleCanvasClick}>
          {/* Guías de ángulos (Rayos) */}
          {Object.entries(angles).map(([pId, angleValue]) => {
            const p = points.find(pt => pt.id === pId);
            if (!p) return null;
            // Ensure the angle value is explicitly treated as a number for arithmetic operations on line 138/139
            const angle = Number(angleValue);
            const r = angle * (Math.PI / 180);
            const isLeft = p.label === 'B';
            const dx = Math.cos(isLeft ? Math.PI - r : r) * 1000;
            const dy = -Math.sin(isLeft ? Math.PI - r : r) * 1000;
            return (
              <g key={`ang-${pId}`}>
                {/* Ensure coordinates are treated as numbers to satisfy TypeScript's arithmetic requirements */}
                <line x1={Number(p.x)} y1={Number(p.y)} x2={Number(p.x) + dx} y2={Number(p.y) + dy} stroke="#f59e0b" strokeWidth="1" strokeDasharray="4" opacity="0.5" />
                <text x={Number(p.x) + (isLeft ? -25 : 25)} y={Number(p.y) - 10} textAnchor="middle" className="text-[10px] font-black fill-amber-600">{angle}°</text>
              </g>
            );
          })}

          {elements.map(el => {
            if (el.type === 'segment') {
              const p1 = points.find(p => p.id === el.points[0])!;
              const p2 = points.find(p => p.id === el.points[1])!;
              if (!p1 || !p2) return null;
              
              // Use Number() to explicitly convert coordinates to numbers and fix potential type errors on line 139
              const midX = (Number(p1.x) + Number(p2.x)) / 2;
              const midY = (Number(p1.y) + Number(p2.y)) / 2;
              const segmentLength = getDistance(p1, p2) / 30;

              return (
                <g key={el.id}>
                  <line x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke={el.color} strokeWidth="4" strokeLinecap="round" />
                  <text x={midX} y={midY - 10} textAnchor="middle" className="text-[10px] font-black fill-indigo-600">
                    {segmentLength.toFixed(1)}
                  </text>
                </g>
              );
            }
            if (el.type === 'circle') {
              const center = points.find(p => p.id === el.points[0])!;
              if (!center) return null;
              return <circle key={el.id} cx={center.x} cy={center.y} r={el.radius} fill="none" stroke={el.color} strokeWidth="2" strokeDasharray="6" opacity="0.3" />;
            }
            return null;
          })}
          
          {points.map(p => (
            <g key={p.id} onClick={(e) => handlePointClick(e, p.id)} className="cursor-pointer group">
              <circle cx={p.x} cy={p.y} r="20" fill="transparent" />
              <circle cx={p.x} cy={p.y} r="6" className="fill-slate-800 group-hover:fill-indigo-600 transition-colors" />
              <text x={p.x + 12} y={p.y - 12} className="text-[12px] font-black fill-slate-900 drop-shadow-sm">{p.label}</text>
            </g>
          ))}
        </svg>

        {points.length === 3 && (
          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 bg-emerald-500 text-white px-6 py-4 rounded-3xl font-black text-xs shadow-2xl flex items-center gap-3 animate-in zoom-in-50">
            <div className="bg-white/20 p-2 rounded-xl"><TriangleIcon size={18} /></div>
            <span>¡TRIÁNGULO CONSTRUIDO CON ÉXITO!</span>
          </div>
        )}
      </div>
    </div>
  );
};

export default ConstructionCanvas;
