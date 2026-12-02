import type { CueContext, CueEvent, CueId, CueRule } from './types';

/** Default minimum time between ANY two cues ("max one spoken cue per few seconds"). */
export const DEFAULT_CUE_MIN_GAP_MS = 4000;

export interface CueEngineOptions {
  /** Minimum time between any two emitted cues, across all rules. */
  minGapMs?: number;
}

/**
 * Chooses at most one cue per sample, from the cues that are eligible RIGHT
 * NOW. There is deliberately no queue:
 *  - a cue that is no longer true by the time its turn comes must not be
 *    spoken late (stale coaching is worse than none), and
 *  - a cue held back by the global rate limit must not burn its own cooldown
 *    without ever being heard.
 * Time is the sample timestamp passed in, never a wall clock, so replays and
 * tests are deterministic.
 */
export class CueEngine {
  private lastFiredAt = new Map<CueId, number>();
  private lastAnyAt = -Infinity;
  private minGapMs: number;

  constructor(private rules: CueRule[], opts: CueEngineOptions = {}) {
    this.minGapMs = opts.minGapMs ?? DEFAULT_CUE_MIN_GAP_MS;
  }

  next(ctx: CueContext, nowMs: number): CueEvent | null {
    if (nowMs - this.lastAnyAt < this.minGapMs) return null;

    let best: CueRule | null = null;
    for (const rule of this.rules) {
      const last = this.lastFiredAt.get(rule.id);
      if (last !== undefined && nowMs - last < rule.cooldownMs) continue;
      if (!rule.when(ctx)) continue;
      if (best === null || (rule.priority ?? 0) > (best.priority ?? 0)) best = rule;
    }
    if (best === null) return null;

    this.lastFiredAt.set(best.id, nowMs);
    this.lastAnyAt = nowMs;
    return { type: 'cue', cueId: best.id, text: best.text, timestampMs: nowMs };
  }

  reset(): void {
    this.lastFiredAt.clear();
    this.lastAnyAt = -Infinity;
  }
}
