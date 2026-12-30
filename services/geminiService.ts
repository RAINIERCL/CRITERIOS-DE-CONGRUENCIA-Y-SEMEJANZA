
import { ExerciseType, Criterion } from "../types";

/**
 * Motor de lógica pedagógica local.
 * Proporciona explicaciones matemáticas precisas sin necesidad de API ni internet.
 */
const getLocalExplanation = (type: ExerciseType, criterion: Criterion, isCorrect: boolean): string => {
  if (!isCorrect) {
    return `Análisis incorrecto. Revisa si los elementos marcados (lados o ángulos) coinciden con el criterio seleccionado. ¡Usa el Scanner para comparar las medidas!`;
  }

  const explanations: Record<string, string> = {
    "LLL": "Los tres pares de lados correspondientes coinciden en medida o proporción.",
    "LAL": "Dos lados y el ángulo comprendido entre ellos garantizan la forma del triángulo.",
    "ALA": "Un lado y sus dos ángulos adyacentes definen un triángulo único.",
    "AA": "Con dos ángulos iguales, el tercero también lo es, asegurando que tengan la misma forma."
  };

  // Extraer la sigla del criterio (ej: LLL de LLL (Lado-Lado-Lado))
  const key = criterion.split(' ')[0];
  const baseText = explanations[key] || "Los elementos analizados confirman la relación geométrica.";

  return `¡Análisis correcto! ${baseText} Esto demuestra la ${type} entre las figuras.`;
};

/**
 * Retorna la explicación de forma asíncrona para mantener compatibilidad con la interfaz,
 * pero ya no realiza ninguna llamada de red.
 */
export const getExplanation = async (
  type: ExerciseType, 
  criterion: Criterion, 
  isCorrect: boolean
): Promise<string> => {
  // Simulamos un breve retardo para la sensación de "procesamiento" pero 100% local
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve(getLocalExplanation(type, criterion, isCorrect));
    }, 400);
  });
};
