import { CATALOGUE } from '../catalogue/builtin';
import type { ExerciseDef } from '../types';

/**
 * The six original exercises. Their definitions now live in the exercise catalogue as DATA (catalogue/data/exercises.ts)
 * and are compiled here; catalogue/migration.test.ts pins their behaviour to the frozen originals. The list is fixed on
 * purpose, so apps that iterate EXERCISES see no change as the catalogue grows. Use CATALOGUE to browse everything.
 */
export const LEGACY_EXERCISE_IDS = ['bodyweight_squat', 'seated_squat', 'pushup', 'incline_pushup', 'plank', 'knee_plank'] as const;
export const EXERCISES: Record<string, ExerciseDef> = Object.fromEntries(
  LEGACY_EXERCISE_IDS.map((id) => {
    const def = CATALOGUE.compile(id);
    if (!def) throw new Error(`Built-in exercise "${id}" is missing from the catalogue`);
    return [id, def];
  }),
);
/** The engine definition for an exercise: the six originals and any other TRACKED catalogue exercise. Demonstration-only and manual exercises are not found here. */
export function getExercise(id: string): ExerciseDef {
  const def = EXERCISES[id] ?? CATALOGUE.compile(id);
  if (!def) throw new Error(`Unknown exercise id: ${id}`);
  return def;
}
