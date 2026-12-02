import { TrainerEngine, type TrainerEngineOptions } from './repCounter';
import { initialSessionState, transition, type SessionEvent, type SessionPhase, type SessionState } from './sessionMachine';
import { buildSessionSummary, type SessionSummary } from './summary';
import type { Clock, CueEvent, ExerciseDef, PhaseName, Pose, SensorQuality } from './types';

/** One landmark frame as delivered by any pose source. */
export interface FrameInput {
  timestampMs: number;
  pose: Pose | null;
  hint?: SensorQuality | null;
  /** Frame width / height. Real camera sources must supply it (see jointAngleDeg). */
  aspect?: number;
}

export interface SessionSnapshot {
  session: SessionState;
  reps: number;
  heldMs: number;
  phase: PhaseName;
  sensorQuality: SensorQuality | null;
  lastCue: CueEvent | null;
  /** True while the session is in 'recovery': tracking has been unavailable
   * for longer than the engine's debounce and no rep or hold time is being
   * added. Derived from session state, so it can never go stale. */
  trackingPausedForRecovery: boolean;
}

const COUNTING_PHASES: ReadonlySet<SessionPhase> = new Set(['live', 'recovery']);
const FRAME_PHASES: ReadonlySet<SessionPhase> = new Set(['calibration', 'live', 'paused', 'recovery']);

/**
 * Owns the engine + session state machine and the rules that connect them,
 * with no React and no I/O, so every one of those rules is unit-testable:
 *  - frames are only accepted while the camera is enabled and the session is
 *    in a phase that can use them (late frames after Stop are dropped);
 *  - counting is on only in 'live' and 'recovery'; calibration and pause are
 *    observe-only (quality still reported, nothing counted);
 *  - sensor-quality events from the engine drive the session reducer.
 * Shape matches React's useSyncExternalStore (subscribe / getSnapshot).
 */
export class TrainerSessionController {
  private engine: TrainerEngine;
  private session: SessionState = initialSessionState();
  private listeners = new Set<() => void>();
  private snapshot: SessionSnapshot;

  constructor(private exercise: ExerciseDef, private clock: Clock, engineOptions: TrainerEngineOptions = {}) {
    this.engine = new TrainerEngine(exercise, clock, engineOptions);
    this.engine.setCounting(false);
    this.snapshot = {
      session: this.session,
      reps: 0,
      heldMs: 0,
      phase: this.exercise.kind === 'hold' ? 'hold' : 'standing',
      sensorQuality: null,
      lastCue: null,
      trackingPausedForRecovery: false,
    };
  }

  getSnapshot = (): SessionSnapshot => this.snapshot;

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  /** Apply a session-level intent (start, pause, stop, ...). */
  send(event: SessionEvent): void {
    this.applySession(transition(this.session, event, this.clock));
    this.publish({});
  }

  /** Feed one landmark frame. Ignored unless the session can use it. */
  ingest(frame: FrameInput): void {
    if (!this.session.cameraEnabled || !FRAME_PHASES.has(this.session.phase)) return;

    const events = this.engine.ingest({
      timestampMs: frame.timestampMs,
      pose: frame.pose,
      sensorHint: frame.hint,
      aspect: frame.aspect,
    });

    const patch: Partial<SessionSnapshot> = {};
    for (const e of events) {
      if (e.type === 'rep_counted') patch.reps = e.count;
      else if (e.type === 'hold_tick') patch.heldMs = e.heldMs;
      else if (e.type === 'phase_changed') patch.phase = e.phase;
      else if (e.type === 'cue') patch.lastCue = e;
      else if (e.type === 'sensor_quality_changed') {
        patch.sensorQuality = e.quality;
        this.applySession(transition(this.session, { type: 'SENSOR_QUALITY', quality: e.quality }, this.clock));
      }
    }
    this.publish(patch);
  }

  /**
   * Aggregate summary of the session so far (normally called once it has
   * ended). `manualAdjustment` is the member's net rep correction; it is kept
   * separate from the engine count so the two are never confused.
   */
  summarize(manualAdjustment = 0): SessionSummary {
    return buildSessionSummary({
      exercise: this.exercise,
      session: this.session,
      reps: this.snapshot.reps,
      heldMs: this.snapshot.heldMs,
      stats: this.engine.qualityStats,
      manualAdjustment,
    });
  }

  private applySession(next: SessionState): void {
    this.session = next;
    this.engine.setCounting(COUNTING_PHASES.has(next.phase));
  }

  private publish(patch: Partial<SessionSnapshot>): void {
    const prev = this.snapshot;
    const merged: SessionSnapshot = {
      ...prev,
      ...patch,
      session: this.session,
      trackingPausedForRecovery: this.session.phase === 'recovery',
    };
    const changed =
      merged.session !== prev.session ||
      merged.reps !== prev.reps ||
      merged.heldMs !== prev.heldMs ||
      merged.phase !== prev.phase ||
      merged.sensorQuality !== prev.sensorQuality ||
      merged.lastCue !== prev.lastCue ||
      merged.trackingPausedForRecovery !== prev.trackingPausedForRecovery;
    if (!changed) return;
    this.snapshot = merged;
    this.listeners.forEach((l) => l());
  }
}
