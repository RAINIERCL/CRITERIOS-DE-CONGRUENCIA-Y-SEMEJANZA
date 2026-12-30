import { ExerciseType, Criterion } from '../types';

const getLocalExplanation = (
  type: ExerciseType,
  criterion: Criterion,
  isCorrect: boolean,
  actualType?: ExerciseType,
  actualCriterion?: Criterion
): string => {
  const key = criterion.split(' ')[0];

  if (!isCorrect) {
    if (actualType && actualType !== type) {
      return `Revisa si los lados correspondientes mantienen la misma medida (congruencia, k = 1) o si están escalados por una razón constante (semejanza, k ≠ 1). Puedes comprobarlo en la vista Proporciones.`;
    }
    const visibleHint: Record<string, string> = {
      LLL: 'se conocen los tres pares de lados',
      LAL: 'se conocen dos lados y el ángulo comprendido entre ellos',
      ALA: 'se conocen dos ángulos y el lado comprendido entre ambos',
      AA: 'se conocen únicamente dos pares de ángulos',
    };
    const actualKey = actualCriterion?.split(' ')[0];
    if (actualKey && visibleHint[actualKey]) {
      return `La relación sí es ${type.toLowerCase()}, pero los datos visibles no corresponden a ${key}. Observa qué elementos están marcados en las figuras.`;
    }
    return 'Revisa tanto la relación entre tamaños como los elementos visibles marcados en ambos triángulos.';
  }

  const explanations: Record<string, string> = {
    LLL:
      type === ExerciseType.CONGRUENCE
        ? 'Los tres pares de lados correspondientes tienen exactamente la misma medida (k = 1).'
        : 'Los tres pares de lados correspondientes guardan la misma razón constante de semejanza.',
    LAL:
      type === ExerciseType.CONGRUENCE
        ? 'Dos lados correspondientes y el ángulo comprendido entre ellos tienen medidas idénticas.'
        : 'Dos lados correspondientes son proporcionales y el ángulo comprendido entre ellos es igual.',
    ALA: 'Un lado correspondiente y sus dos ángulos adyacentes coinciden, fijando la misma forma y tamaño.',
    AA: 'Dos pares de ángulos iguales implican que el tercer ángulo también es igual, asegurando la misma forma.',
  };

  return `${explanations[key] || 'Los elementos analizados confirman la relación geométrica.'} Esto demuestra ${type.toLowerCase()} por el criterio ${key}.`;
};

export const getExplanation = async (
  type: ExerciseType,
  criterion: Criterion,
  isCorrect: boolean,
  actualType?: ExerciseType,
  actualCriterion?: Criterion
): Promise<string> => {
  return getLocalExplanation(type, criterion, isCorrect, actualType, actualCriterion);
};
