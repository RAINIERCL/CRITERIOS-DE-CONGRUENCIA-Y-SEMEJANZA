
export enum ExerciseType {
  CONGRUENCE = 'Congruencia',
  SIMILARITY = 'Semejanza'
}

export enum Criterion {
  SSS = 'LLL (Lado-Lado-Lado)',
  SAS = 'LAL (Lado-Ángulo-Lado)',
  ASA = 'ALA (Ángulo-Lado-Ángulo)',
  AA = 'AA (Ángulo-Ángulo)'
}

export enum AppMode {
  CHALLENGE = 'Retos',
  PRACTICE = 'Construcción'
}

export interface Point {
  x: number;
  y: number;
}

export interface TriangleData {
  id: string;
  basePoints: Point[];
  position: Point;
  rotation: number;
  isReflected: boolean;
  color: string;
  sideLabels: number[];
  angleLabels: number[];
}

export interface Exercise {
  type: ExerciseType;
  criterion: Criterion;
  triangles: TriangleData[];
}

export interface ConstructionElement {
  id: string;
  type: 'point' | 'segment' | 'circle';
  points: string[]; // IDs de puntos relacionados
  radius?: number; // Para círculos
  centerId?: string; // Para círculos
  color: string;
}

export interface ConstructionPoint extends Point {
  id: string;
  label: string;
}
