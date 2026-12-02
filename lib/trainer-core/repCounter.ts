import { averageVisibility, jointAngleDeg } from './angles';
import { CueEngine, DEFAULT_CUE_MIN_GAP_MS } from './cueEngine';
import type {
  Clock,
  EngineEvent,
  ExerciseDef,
  PhaseName,
  RepCounterSample,
  SensorQuality,
} from './types';

/** Bad tracking must persist this long before a non-ok quality is REPORTED. */
export const DEFAULT_QUALITY_DEBOUNCE_MS = 500;
/** Unobserved time beyond which an in-progress rep is discarded. */
export const DEFAULT_MAX_TRACKING_GAP_MS = 300;
/** Unobserved time beyond which a hold stops crediting the interval. */
export const DEFAULT_MAX_HOLD_TRACKING_GAP_MS = 1000;
const RECENT_DEPTHS_KEPT = 5;
/** Longest gap between samples still attributed to the tracking state of the later sample. */
const QUALITY_STAT_MAX_DT_MS = 500;

export interface TrainerEngineOptions {
  targetReps?: number;
  /** Starting values, not validated against real camera data. */
  qualityDebounceMs?: number;
  cueMinGapMs?: number;
}

/**
 * The rep/hold counter. This is a state machine over joint angles, not a
 * model — it is deterministic, explainable, and unit-testable frame by frame.
 *
 * Hard rules encoded here (do not relax these without updating the tests):
 *  - Never counts a rep or accrues hold time while sensor quality is not 'ok'.
 *  - Never completes a rep from movement it did not observe: if the person is
 *    unseen for longer than maxTrackingGapMs, the rep in progress is discarded.
 *  - Never counts while counting is switched off (pause, calibration).
 *  - Reports a degraded sensor only after it has persisted for
 *    qualityDebounceMs, so one dropped frame never looks like "tracking lost".
 *  - Emits at most one cue per sample, and at most one per cueMinGapMs overall.
 *
 * Time is always the sample timestamp. The `clock` argument is retained only
 * for API compatibility and is not read.
 */
export class TrainerEngine {
  private phase: PhaseName;
  private reachedBottom = false;
  private repCount = 0;
  private lastRepAt = -Infinity;
  private phaseStartedAt: number | null = null;
  private heldMs = 0;
  private reportedQuality: SensorQuality = 'lost';
  private badSince: number | null = null;
  private lastTrackedAt: number | null = null;
  private counting = true;
  private needsRealign = false;
  private repMinAngle: number | null = null;
  private recentDepths: number[] = [];
  private descentStartedAt: number | null = null;
  private lastDescentMs: number | null = null;
  private outOfBandSince: number | null = null;
  private observedMs = 0;
  private trackedMs = 0;
  private lastStatAt: number | null = null;
  private cueEngine: CueEngine;
  private qualityDebounceMs: number;

  constructor(
    private exercise: ExerciseDef,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    private clock: Clock,
    private options: TrainerEngineOptions = {},
  ) {
    this.phase = exercise.kind === 'hold' ? 'hold' : 'standing';
    this.qualityDebounceMs = options.qualityDebounceMs ?? DEFAULT_QUALITY_DEBOUNCE_MS;
    this.cueEngine = new CueEngine(exercise.cues, { minGapMs: options.cueMinGapMs ?? DEFAULT_CUE_MIN_GAP_MS });
  }

  get reps(): number {
    return this.repCount;
  }

  get heldMillis(): number {
    return this.heldMs;
  }

  get currentPhase(): PhaseName {
    return this.phase;
  }

  get sensorQuality(): SensorQuality {
    return this.reportedQuality;
  }

  /**
   * Time-weighted tracking quality over the time counting was on. An interval
   * between two samples counts as tracked only if the later sample was tracked
   * AND the gap was at most 500ms; a longer gap (a stalled source) is counted
   * as untracked, never silently dropped, so a stall cannot raise the figure.
   * Uses the raw per-frame quality, not the debounced reported quality.
   */
  get qualityStats(): { trackedMs: number; observedMs: number } {
    return { trackedMs: this.trackedMs, observedMs: this.observedMs };
  }

  /**
   * false = observe only: tracking quality is still reported, but no reps,
   * hold time, phases or cues are produced (calibration, pause). Switching
   * either way discards any rep in progress, because the movement between the
   * two states was not counted.
   */
  setCounting(on: boolean): void {
    if (on === this.counting) return;
    this.counting = on;
    this.needsRealign = true;
    this.lastStatAt = null;
  }

  reset(): void {
    this.phase = this.exercise.kind === 'hold' ? 'hold' : 'standing';
    this.reachedBottom = false;
    this.repCount = 0;
    this.lastRepAt = -Infinity;
    this.phaseStartedAt = null;
    this.heldMs = 0;
    this.reportedQuality = 'lost';
    this.badSince = null;
    this.lastTrackedAt = null;
    this.counting = true;
    this.needsRealign = false;
    this.repMinAngle = null;
    this.recentDepths = [];
    this.descentStartedAt = null;
    this.lastDescentMs = null;
    this.outOfBandSince = null;
    this.observedMs = 0;
    this.trackedMs = 0;
    this.lastStatAt = null;
    this.cueEngine.reset();
  }

  ingest(sample: RepCounterSample): EngineEvent[] {
    const events: EngineEvent[] = [];
    const now = sample.timestampMs;
    const ex = this.exercise;

    let rawQuality: SensorQuality;
    let angleDeg: number | null = null;

    if (!sample.pose) {
      rawQuality = sample.sensorHint ?? 'lost';
    } else {
      const vis = averageVisibility(sample.pose, ex.requiredJoints);
      angleDeg = jointAngleDeg(sample.pose, ex.primaryAngle, sample.aspect);
      rawQuality = vis < ex.minVisibility || angleDeg === null ? (sample.sensorHint ?? 'out_of_frame') : 'ok';
    }

    this.reportQuality(rawQuality, now, events);

    if (this.counting) {
      if (this.lastStatAt !== null) {
        const gap = Math.max(0, now - this.lastStatAt);
        this.observedMs += gap;
        if (rawQuality === 'ok' && gap <= QUALITY_STAT_MAX_DT_MS) this.trackedMs += gap;
      }
      this.lastStatAt = now;
    } else {
      this.lastStatAt = null;
    }

    if (rawQuality !== 'ok' || angleDeg === null) {
      // No progress while untracked; the unobserved time is measured from lastTrackedAt.
      if (ex.kind === 'hold' && this.counting) {
        events.push({ type: 'hold_tick', heldMs: this.heldMs, inRange: false, timestampMs: now });
      }
      return events;
    }

    const gapMs = this.lastTrackedAt === null ? 0 : now - this.lastTrackedAt;
    const maxGap =
      ex.maxTrackingGapMs ?? (ex.kind === 'reps' ? DEFAULT_MAX_TRACKING_GAP_MS : DEFAULT_MAX_HOLD_TRACKING_GAP_MS);
    const unobserved = this.lastTrackedAt !== null && gapMs > maxGap;
    const previousTrackedAt = this.lastTrackedAt;
    this.lastTrackedAt = now;

    if (!this.counting) return events;

    if (this.phaseStartedAt === null) this.phaseStartedAt = now;
    const lostTrack = this.needsRealign || unobserved;
    this.needsRealign = false;

    if (ex.kind === 'reps') {
      const prevPhase = this.phase;
      let repJustCompleted = false;

      if (lostTrack) {
        // Whatever happened while unobserved cannot be credited as a rep.
        this.reachedBottom = false;
        this.repMinAngle = null;
        this.descentStartedAt = null;
        this.lastDescentMs = null;
        this.phase = 'standing';
      }

      if (angleDeg <= ex.downThresholdDeg) {
        if (this.phase !== 'bottom') {
          this.lastDescentMs =
            this.descentStartedAt !== null
              ? now - this.descentStartedAt
              : previousTrackedAt !== null && !lostTrack
                ? now - previousTrackedAt
                : null;
        }
        this.phase = 'bottom';
        this.reachedBottom = true;
        this.repMinAngle = this.repMinAngle === null ? angleDeg : Math.min(this.repMinAngle, angleDeg);
      } else if (angleDeg >= ex.upThresholdDeg) {
        if (this.reachedBottom && now - this.lastRepAt >= ex.minRepIntervalMs) {
          this.lastRepAt = now;
          this.repCount += 1;
          repJustCompleted = true;
          if (this.repMinAngle !== null) {
            this.recentDepths.push(this.repMinAngle);
            if (this.recentDepths.length > RECENT_DEPTHS_KEPT) this.recentDepths.shift();
          }
          events.push({ type: 'rep_counted', count: this.repCount, timestampMs: now });
        }
        this.phase = 'standing';
        this.reachedBottom = false;
        this.repMinAngle = null;
        this.descentStartedAt = null;
      } else {
        this.phase = this.reachedBottom ? 'ascending' : 'descending';
        if (this.phase === 'descending' && this.descentStartedAt === null) {
          this.descentStartedAt = now;
          this.lastDescentMs = null;
        }
      }

      const phaseJustEntered = this.phase !== prevPhase;
      if (phaseJustEntered) {
        this.phaseStartedAt = now;
        events.push({ type: 'phase_changed', phase: this.phase, timestampMs: now });
      }

      const cue = this.cueEngine.next(
        {
          phase: this.phase,
          angleDeg,
          tempoMsInPhase: now - (this.phaseStartedAt ?? now),
          repsSoFar: this.repCount,
          targetReps: this.options.targetReps,
          phaseJustEntered,
          repJustCompleted,
          recentRepDepthsDeg: this.recentDepths,
          lastDescentMs: this.lastDescentMs,
          outOfBandMs: 0,
        },
        now,
      );
      if (cue) events.push(cue);
    } else {
      const inRange = angleDeg >= ex.minDeg && angleDeg <= ex.maxDeg;
      // Credit only the interval between two consecutive tracked samples, and
      // never an interval the engine could not observe.
      const delta = previousTrackedAt !== null && !lostTrack ? now - previousTrackedAt : 0;
      if (inRange && delta > 0) this.heldMs += delta;
      if (inRange) this.outOfBandSince = null;
      else if (this.outOfBandSince === null || lostTrack) this.outOfBandSince = now;
      events.push({ type: 'hold_tick', heldMs: this.heldMs, inRange, timestampMs: now });

      const cue = this.cueEngine.next(
        {
          phase: 'hold',
          angleDeg,
          tempoMsInPhase: this.heldMs,
          repsSoFar: 0,
          phaseJustEntered: false,
          repJustCompleted: false,
          recentRepDepthsDeg: this.recentDepths,
          lastDescentMs: null,
          holdMinDeg: ex.minDeg,
          outOfBandMs: this.outOfBandSince === null ? 0 : now - this.outOfBandSince,
        },
        now,
      );
      if (cue) events.push(cue);
    }

    return events;
  }

  /** Reports quality changes: recovery to 'ok' immediately, degradation only once it has persisted. */
  private reportQuality(raw: SensorQuality, now: number, events: EngineEvent[]): void {
    if (raw === 'ok') {
      this.badSince = null;
      if (this.reportedQuality !== 'ok') {
        this.reportedQuality = 'ok';
        events.push({ type: 'sensor_quality_changed', quality: 'ok', timestampMs: now });
      }
      return;
    }
    if (this.badSince === null) this.badSince = now;
    if (raw !== this.reportedQuality && now - this.badSince >= this.qualityDebounceMs) {
      this.reportedQuality = raw;
      events.push({ type: 'sensor_quality_changed', quality: raw, timestampMs: now });
    }
  }
}
