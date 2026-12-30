
import { Point, TriangleData, ExerciseType, Criterion } from '../types';

export const getVisibleSideIndices = (
  type: ExerciseType,
  criterion: Criterion
): number[] => {
  if (type === ExerciseType.CONGRUENCE) {
    if (criterion.startsWith('LLL')) return [0, 1, 2];
    if (criterion.startsWith('LAL')) return [0, 1];
    if (criterion.startsWith('ALA')) return [2];
  } else {
    if (criterion.startsWith('AA')) return [];
    if (criterion.startsWith('LLL')) return [0, 1, 2];
    if (criterion.startsWith('LAL')) return [0, 1];
  }
  return [];
};

export const getVisibleAngleIndices = (
  type: ExerciseType,
  criterion: Criterion
): number[] => {
  if (type === ExerciseType.CONGRUENCE) {
    if (criterion.startsWith('LLL')) return [];
    if (criterion.startsWith('LAL')) return [2];
    if (criterion.startsWith('ALA')) return [0, 1];
  } else {
    if (criterion.startsWith('AA')) return [0, 1];
    if (criterion.startsWith('LLL')) return [];
    if (criterion.startsWith('LAL')) return [2];
  }
  return [];
};

/**
 * Genera los puntos de un triángulo centrados en su baricentro.
 */
export const generateTrianglePoints = (sides: number[], _angles: number[], scale = 25): Point[] => {
  const a = sides[0];
  const b = sides[1];
  const c = sides[2];

  const cosVal = (b * b + c * c - a * a) / (2 * b * c);
  const cosA = Math.max(-1, Math.min(1, cosVal));
  const sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));

  const v1 = { x: 0, y: 0 };
  const v2 = { x: c * scale, y: 0 };
  const v3 = { x: b * scale * cosA, y: -b * scale * sinA };

  const centerX = (v1.x + v2.x + v3.x) / 3;
  const centerY = (v1.y + v2.y + v3.y) / 3;

  return [
    { x: v1.x - centerX, y: v1.y - centerY },
    { x: v2.x - centerX, y: v2.y - centerY },
    { x: v3.x - centerX, y: v3.y - centerY }
  ];
};

/**
 * Genera un ejercicio aleatorio con valores limpios para evitar errores de redondeo en las razones.
 */
export const getRandomExercise = (): {
  type: ExerciseType;
  criterion: Criterion;
  sides1: number[];
  angles1: number[];
  sides2: number[];
  angles2: number[];
  ratio: number;
  scale: number;
} => {
  const isCongruent = Math.random() > 0.5;
  const ratios = [0.75, 1.25, 1.5, 1.75, 2.0];
  const ratio = isCongruent ? 1 : ratios[Math.floor(Math.random() * ratios.length)];

  // Mantener los lados base generosos para que ambos triángulos se lean bien al proyectar
  const s1_base = ratio >= 1.75 ? 4 + Math.floor(Math.random() * 2) : 5 + Math.floor(Math.random() * 2);
  const s2_base = ratio >= 1.75 ? 4 + Math.floor(Math.random() * 2) : 5 + Math.floor(Math.random() * 2);
  const includedAngleRad = (54 + Math.floor(Math.random() * 22) * 2) * (Math.PI / 180);

  const s3_raw = Math.sqrt(
    s1_base * s1_base +
      s2_base * s2_base -
      2 * s1_base * s2_base * Math.cos(includedAngleRad)
  );

  const sides1 = [s1_base, s2_base, Number(s3_raw.toFixed(1))];
  const sides2 = sides1.map((s) => Number((s * ratio).toFixed(1)));

  const maxSide = Math.max(...sides1, ...sides2);
  const scale = maxSide > 11 ? 21 : 25;

  const getAngle = (a: number, b: number, c: number) => {
    const val = (b * b + c * c - a * a) / (2 * b * c);
    return (Math.acos(Math.max(-1, Math.min(1, val))) * 180) / Math.PI;
  };

  const a1 = getAngle(sides1[0], sides1[1], sides1[2]);
  const a2 = getAngle(sides1[1], sides1[0], sides1[2]);
  const angles1 = [Math.round(a1), Math.round(a2), 180 - Math.round(a1) - Math.round(a2)];
  const angles2 = [...angles1];

  const type = isCongruent ? ExerciseType.CONGRUENCE : ExerciseType.SIMILARITY;
  let criterion: Criterion;
  if (isCongruent) {
    const opts = [Criterion.SSS, Criterion.SAS, Criterion.ASA];
    criterion = opts[Math.floor(Math.random() * opts.length)];
  } else {
    const opts = [Criterion.AA, Criterion.SSS, Criterion.SAS];
    criterion = opts[Math.floor(Math.random() * opts.length)];
  }

  return { type, criterion, sides1, angles1, sides2, angles2, ratio, scale };
};

export const getDistance = (p1: Point, p2: Point): number => Math.sqrt(Math.pow(p1.x - p2.x, 2) + Math.pow(p1.y - p2.y, 2));

/**
 * Calcula la intersección de dos círculos.
 * Usado para cerrar un triángulo por el criterio Lado-Lado-Lado (LLL).
 */
export const getCircleIntersection = (p1: Point, r1: number, p2: Point, r2: number): Point | null => {
  const d = getDistance(p1, p2);
  if (d > r1 + r2 || d < Math.abs(r1 - r2) || d === 0) return null;

  const a = (r1 * r1 - r2 * r2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, r1 * r1 - a * a));
  
  const x2 = p1.x + (a * (p2.x - p1.x)) / d;
  const y2 = p1.y + (a * (p2.y - p1.y)) / d;

  // Retornamos el punto que resulta en un triángulo "orientado hacia arriba"
  return {
    x: x2 - (h * (p2.y - p1.y)) / d,
    y: y2 + (h * (p2.x - p1.x)) / d
  };
};

/**
 * Calcula la intersección de dos rayos (líneas con origen y ángulo).
 * Usado para cerrar un triángulo por el criterio Ángulo-Lado-Ángulo (ALA).
 */
export const getLineIntersection = (pA: Point, angleA: number, pB: Point, angleB: number): Point | null => {
  const radA = angleA * (Math.PI / 180);
  const radB = angleB * (Math.PI / 180);
  
  const dxA = Math.cos(radA);
  const dyA = -Math.sin(radA);
  
  const dxB = Math.cos(Math.PI - radB);
  const dyB = -Math.sin(Math.PI - radB);
  
  const det = dxA * dyB - dyA * dxB;
  if (Math.abs(det) < 0.0001) return null;
  
  const t = ((pB.x - pA.x) * dyB - (pB.y - pA.y) * dxB) / det;
  if (t < 0) return null;
  
  return {
    x: pA.x + t * dxA,
    y: pA.y + t * dyA
  };
};

/**
 * Calcula la posición de un punto en base a un origen, ángulo y distancia (radio).
 * Usado para cerrar un triángulo por el criterio Lado-Ángulo-Lado (LAL).
 */
export const getRayCircleIntersection = (pCirc: Point, radius: number, pAng: Point, angle: number): Point | null => {
  const rad = angle * (Math.PI / 180);
  // Heurística para determinar la dirección según si el punto es A (izq) o B (der)
  const isLeft = pAng.x < 400; 
  const finalRad = isLeft ? rad : Math.PI - rad;
  
  return {
    x: pAng.x + Math.cos(finalRad) * radius,
    y: pAng.y - Math.sin(finalRad) * radius
  };
};
