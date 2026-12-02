import { MEDIAPIPE_LANDMARK } from '../types';
import type { CueRule, ExerciseDef, HoldExerciseDef, RepExerciseDef } from '../types';
import { compileCondition } from './conditions';
import type { CatalogueExercise } from './types';
import type { Joint, Side } from './vocab';

export function landmarkIndex(joint: Joint, side: Side): number {
  return MEDIAPIPE_LANDMARK[`${side}${joint.charAt(0).toUpperCase()}${joint.slice(1)}` as keyof typeof MEDIAPIPE_LANDMARK];
}
export interface CompileOptions {
  /** Which side of the body the engine watches. Default 'left', which the original exercises used. */
  side?: Side;
  /** Exercises the engine can run: lowImpactVariantId is only set to an easier variation in this set. */
  trackedIds?: ReadonlySet<string>;
}
/** The engine's ExerciseDef for a catalogue exercise, or null when it is not tracked. The entry must have passed validateExercise. */
export function compileExercise(entry: CatalogueExercise, options: CompileOptions = {}): ExerciseDef | null {
  const t = entry.tracking;
  if (!t) return null;
  const idx = (j: Joint) => landmarkIndex(j, options.side ?? 'left');
  const cues: CueRule[] = entry.formCues.filter((c) => c.rule).map((c) => ({
    id: c.id, cooldownMs: c.rule!.cooldownMs, text: c.text, when: compileCondition(c.rule!.when),
    ...(c.rule!.priority !== undefined ? { priority: c.rule!.priority } : {}),
  }));
  const lowImpact = entry.variations.easier.find((id) => options.trackedIds?.has(id));
  const common = {
    id: entry.id, name: entry.name,
    primaryAngle: { from: idx(t.angle.from), at: idx(t.angle.at), to: idx(t.angle.to) },
    requiredJoints: (t.requiredJoints ?? [t.angle.from, t.angle.at, t.angle.to]).map(idx),
    minVisibility: entry.confidence.minVisibility,
    ...(t.maxTrackingGapMs !== undefined ? { maxTrackingGapMs: t.maxTrackingGapMs } : {}),
    ...(lowImpact !== undefined ? { lowImpactVariantId: lowImpact } : {}),
    cues,
  };
  if (t.kind === 'reps') return { kind: 'reps', ...common, downThresholdDeg: t.downThresholdDeg, upThresholdDeg: t.upThresholdDeg, minRepIntervalMs: t.minRepIntervalMs } satisfies RepExerciseDef;
  return { kind: 'hold', ...common, minDeg: t.minDeg, maxDeg: t.maxDeg } satisfies HoldExerciseDef;
}
