import type { SessionState } from './sessionMachine';
import type { ExerciseDef } from './types';

/**
 * Aggregate-only description of one finished session: the only thing that is
 * ever intended to leave the device (with a consent record). It contains no
 * frames, landmarks or images, and every figure is something the engine
 * actually measured. Things the engine does not model yet (sets, tempo,
 * consistency) are deliberately absent rather than estimated.
 */
export interface SessionSummary {
  exerciseId: string;
  /** 'camera' if any tracked time was observed, otherwise 'no_camera'. */
  mode: 'camera' | 'no_camera';
  startedAtMs: number | null;
  endedAtMs: number | null;
  /** Wall time from going live to ending, including any pauses. */
  durationMs: number | null;
  /** Engine-counted reps (rep exercises only). */
  reps: number | null;
  /** Net member correction. In a no-camera session this is the whole count. */
  manualAdjustment: number;
  /** reps + manualAdjustment, never below 0 (rep exercises only). */
  totalReps: number | null;
  /** Time held in range (hold exercises only). */
  heldMs: number | null;
  /** Share of observed time with usable tracking, 0..100. Null with no camera data. */
  trackingQualityPct: number | null;
  painReported: boolean;
}

export interface SummaryInput {
  exercise: ExerciseDef;
  session: SessionState;
  reps: number;
  heldMs: number;
  stats: { trackedMs: number; observedMs: number };
  manualAdjustment?: number;
}

export function buildSessionSummary(input: SummaryInput): SessionSummary {
  const { exercise, session, stats } = input;
  const adjustment = Math.trunc(input.manualAdjustment ?? 0);
  const isReps = exercise.kind === 'reps';
  const hasCameraData = stats.observedMs > 0;
  const startedAtMs = session.startedAt;
  const endedAtMs = session.endedAt;

  return {
    exerciseId: exercise.id,
    mode: hasCameraData ? 'camera' : 'no_camera',
    startedAtMs,
    endedAtMs,
    durationMs: startedAtMs !== null && endedAtMs !== null ? Math.max(0, endedAtMs - startedAtMs) : null,
    reps: isReps ? input.reps : null,
    manualAdjustment: adjustment,
    totalReps: isReps ? Math.max(0, input.reps + adjustment) : null,
    heldMs: isReps ? null : input.heldMs,
    trackingQualityPct: hasCameraData ? Math.round((100 * stats.trackedMs) / stats.observedMs) : null,
    painReported: session.painFlagged,
  };
}
