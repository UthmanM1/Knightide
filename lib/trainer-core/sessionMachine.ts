import type { Clock, SensorQuality } from './types';

export type SessionPhase =
  | 'setup'
  | 'calibration'
  | 'live'
  | 'paused'
  | 'recovery'
  | 'summary';

export interface SessionState {
  phase: SessionPhase;
  cameraEnabled: boolean;
  /** Present once the state machine has entered 'live' at least once. */
  startedAt: number | null;
  endedAt: number | null;
  /** True once the pain/discomfort button has been pressed this session. */
  painFlagged: boolean;
  lastSensorQuality: SensorQuality | null;
}

export type SessionEvent =
  | { type: 'START'; cameraEnabled: boolean }
  | { type: 'CALIBRATION_PASSED' }
  | { type: 'CALIBRATION_FAILED' }
  | { type: 'SENSOR_QUALITY'; quality: SensorQuality }
  | { type: 'RECALIBRATE' }
  | { type: 'SWITCH_TO_NO_CAMERA' }
  | { type: 'PAUSE' }
  | { type: 'RESUME' }
  | { type: 'PAIN' }
  | { type: 'STOP_SAFELY' }
  | { type: 'END' };

export function initialSessionState(): SessionState {
  return {
    phase: 'setup',
    cameraEnabled: false,
    startedAt: null,
    endedAt: null,
    painFlagged: false,
    lastSensorQuality: null,
  };
}

/**
 * Pure reducer: (state, event) -> next state. No timers, no I/O — callers
 * (the mobile/desktop/web hook) own scheduling and call this synchronously.
 * A no-camera session skips calibration entirely, per the brief: every
 * no-camera mode (timer, audio-only, manual tap, seated demo) uses this same
 * machine with the perception layer simply never producing SENSOR_QUALITY events.
 */
export function transition(state: SessionState, event: SessionEvent, clock: Clock): SessionState {
  const now = clock();

  switch (event.type) {
    case 'START': {
      if (state.phase !== 'setup') return state;
      if (!event.cameraEnabled) {
        return { ...state, phase: 'live', cameraEnabled: false, startedAt: now };
      }
      return { ...state, phase: 'calibration', cameraEnabled: true };
    }

    case 'CALIBRATION_PASSED': {
      if (state.phase !== 'calibration') return state;
      return { ...state, phase: 'live', startedAt: state.startedAt ?? now };
    }

    case 'CALIBRATION_FAILED': {
      // Stay in calibration; the UI shows retry / continue camera-free / accessible alternatives.
      return state;
    }

    case 'SWITCH_TO_NO_CAMERA': {
      if (state.phase !== 'calibration' && state.phase !== 'recovery') return state;
      return { ...state, phase: 'live', cameraEnabled: false, startedAt: state.startedAt ?? now };
    }

    case 'SENSOR_QUALITY': {
      const next = { ...state, lastSensorQuality: event.quality };
      if (!state.cameraEnabled) return next;
      if (event.quality === 'ok') {
        // Recovering from a lost/degraded signal returns to live.
        return state.phase === 'recovery' ? { ...next, phase: 'live' } : next;
      }
      // The engine only reports a non-ok quality after it has persisted
      // (TrainerEngine qualityDebounceMs), so a single dropped frame never
      // reaches this reducer. Any reported non-ok quality while live moves to
      // recovery; the engine itself never counts while quality is not ok.
      if (state.phase === 'live') return { ...next, phase: 'recovery' };
      return next;
    }

    case 'RECALIBRATE': {
      if (state.phase !== 'recovery') return state;
      return { ...state, phase: 'calibration' };
    }

    case 'PAUSE': {
      if (state.phase !== 'live') return state;
      return { ...state, phase: 'paused' };
    }

    case 'RESUME': {
      if (state.phase !== 'paused') return state;
      return { ...state, phase: 'live' };
    }

    case 'PAIN': {
      // Pain always stops the set immediately, regardless of current phase.
      // cameraEnabled goes false so the consumer's frame subscription is torn
      // down and the camera is released, per "Stop releases the camera".
      return { ...state, phase: 'summary', painFlagged: true, endedAt: now, cameraEnabled: false };
    }

    case 'STOP_SAFELY':
    case 'END': {
      return { ...state, phase: 'summary', endedAt: now, cameraEnabled: false };
    }

    default:
      return state;
  }
}
