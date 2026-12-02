import { validateCondition } from './conditions';
import type { AssetRef, CatalogueExercise, SchemaError, SchemaErrorCode, TrackSpec } from './types';
import { SCHEMA_VERSION } from './types';
import { ASSET_KINDS, ASSET_STATUSES, AUTOMATION_LEVELS, CAMERA_VIEWS, CATEGORIES, COMBAT_DISCIPLINES, COUNTING_METHODS, DIFFICULTIES, DISCIPLINES, ENGINE_REP_PHASES, EQUIPMENT, FRAMINGS, JOINTS, LANDMARK_NAMES, MOVEMENT_SPEEDS, MUSCLE_GROUPS } from './vocab';

export type ValidationResult<T> = { ok: true; value: T; errors: [] } | { ok: false; errors: SchemaError[] };
export const ID_PATTERN = /^[a-z][a-z0-9_]{2,63}$/;
const SLUG = /^[a-z][a-z0-9_]*$/;
const ASSET_ID = /^[a-z0-9][a-z0-9_.:-]{2,95}$/;
const CONTROL = /[\u0000-\u001f\u007f]/;
const SAFE_URI = /^(https:\/\/[^\s]+|assets\/[A-Za-z0-9_./-]+)$/;
const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

class Check {
  errors: SchemaError[] = [];
  err(path: string, code: SchemaErrorCode, message: string) { this.errors.push({ path, code, message }); }
  keys(o: Record<string, unknown>, req: readonly string[], opt: readonly string[], path: string) {
    for (const k of req) if (!(k in o) || o[k] === undefined) this.err(`${path}.${k}`, 'required', 'is required');
    for (const k of Object.keys(o)) if (!req.includes(k) && !opt.includes(k)) this.err(`${path}.${k}`, 'unknown_key', 'is not a recognised field');
  }
  text(v: unknown, path: string, max = 300): v is string {
    if (typeof v !== 'string') return this.err(path, 'type', 'must be a string'), false;
    if (v.trim().length === 0) return this.err(path, 'required', 'must not be empty'), false;
    if (v.length > max) return this.err(path, 'range', `must be at most ${max} characters`), false;
    if (CONTROL.test(v)) return this.err(path, 'format', 'must not contain control characters'), false;
    return true;
  }
  oneOf<T extends string>(v: unknown, list: readonly T[], path: string): v is T {
    if (typeof v !== 'string' || !list.includes(v as T)) return this.err(path, 'enum', `must be one of: ${list.join(', ')}`), false;
    return true;
  }
  num(v: unknown, path: string, min: number, max: number, int = false): v is number {
    if (typeof v !== 'number' || !Number.isFinite(v)) return this.err(path, 'type', 'must be a finite number'), false;
    if (int && !Number.isInteger(v)) return this.err(path, 'type', 'must be a whole number'), false;
    if (v < min || v > max) return this.err(path, 'range', `must be between ${min} and ${max}`), false;
    return true;
  }
  list(v: unknown, path: string, min: number, max: number): v is unknown[] {
    if (!Array.isArray(v)) return this.err(path, 'type', 'must be a list'), false;
    if (v.length < min || v.length > max) return this.err(path, 'range', `must have ${min} to ${max} items`), false;
    return true;
  }
  unique(items: readonly string[], path: string, what: string) {
    const seen = new Set<string>();
    items.forEach((x, i) => { if (seen.has(x)) this.err(`${path}[${i}]`, 'duplicate', `duplicate ${what} "${x}"`); seen.add(x); });
  }
  enumList<T extends string>(v: unknown, list: readonly T[], path: string, min: number, max: number): T[] {
    if (!this.list(v, path, min, max)) return [];
    const ok: T[] = [];
    v.forEach((x, i) => { if (this.oneOf(x, list, `${path}[${i}]`)) ok.push(x); });
    this.unique(ok, path, 'value');
    return ok;
  }
  textList(v: unknown, path: string, min: number, max: number, itemMax: number) {
    if (!this.list(v, path, min, max)) return;
    v.forEach((x, i) => this.text(x, `${path}[${i}]`, itemMax));
  }
}

const REQ = ['schemaVersion', 'id', 'name', 'description', 'origin', 'discipline', 'category', 'difficulty', 'muscleGroups', 'equipment', 'startingPosition', 'camera', 'requiredLandmarks', 'movement', 'phases', 'counting', 'tempo', 'tracking', 'confidence', 'formCues', 'safety', 'variations', 'assets', 'automation'] as const;

/**
 * Validates one catalogue exercise, reporting every problem with its path. Beyond shape it enforces the honesty rules:
 * tracking exists exactly when the level is full or partial; fast/ballistic movement is never tracked; combat
 * disciplines are never automated and a combat technique is demonstration-only; cue rules exist only where tracking
 * does and "full" means at least one real rule; "validated" needs evidence.
 */
export function validateExercise(raw: unknown): ValidationResult<CatalogueExercise> {
  const c = new Check();
  if (!isRecord(raw)) return { ok: false, errors: [{ path: '$', code: 'type', message: 'an exercise must be an object' }] };
  c.keys(raw, REQ, ['alsoUsedIn', 'tracks'], '$');
  if (raw.schemaVersion !== SCHEMA_VERSION) c.err('$.schemaVersion', 'enum', `must be ${SCHEMA_VERSION}`);
  if (typeof raw.id !== 'string' || !ID_PATTERN.test(raw.id)) c.err('$.id', 'format', 'must be lowercase letters, digits and underscores, starting with a letter (3 to 64 characters)');
  c.text(raw.name, '$.name', 80);
  c.text(raw.description, '$.description', 400);
  if (raw.origin !== 'knightide_official') c.err('$.origin', 'enum', 'must be "knightide_official"');
  const discipline = c.oneOf(raw.discipline, DISCIPLINES, '$.discipline') ? raw.discipline : null;
  c.oneOf(raw.category, CATEGORIES, '$.category');
  c.oneOf(raw.difficulty, DIFFICULTIES, '$.difficulty');
  c.enumList(raw.muscleGroups, MUSCLE_GROUPS, '$.muscleGroups', 1, 6);
  const alsoUsed = raw.alsoUsedIn === undefined ? [] : c.enumList(raw.alsoUsedIn, DISCIPLINES, '$.alsoUsedIn', 1, 7);
  if (discipline && alsoUsed.includes(discipline)) c.err('$.alsoUsedIn', 'inconsistent', 'must not repeat the primary discipline');
  const equipment = c.enumList(raw.equipment, EQUIPMENT, '$.equipment', 1, 5);
  if (equipment.includes('none') && equipment.length > 1) c.err('$.equipment', 'inconsistent', '"none" cannot be combined with other equipment');
  if (raw.tracks !== undefined && c.list(raw.tracks, '$.tracks', 1, 8)) {
    const ids = raw.tracks.filter((t): t is string => typeof t === 'string' && SLUG.test(t));
    if (ids.length !== raw.tracks.length) c.err('$.tracks', 'format', 'each track id must be a lowercase slug');
    c.unique(ids, '$.tracks', 'track');
  }
  c.text(raw.startingPosition, '$.startingPosition', 300);

  if (isRecord(raw.camera)) {
    c.keys(raw.camera, ['view', 'distanceMeters', 'framing', 'instructions'], [], '$.camera');
    c.oneOf(raw.camera.view, CAMERA_VIEWS, '$.camera.view');
    c.oneOf(raw.camera.framing, FRAMINGS, '$.camera.framing');
    c.text(raw.camera.instructions, '$.camera.instructions', 300);
    const d = raw.camera.distanceMeters;
    if (isRecord(d)) {
      c.keys(d, ['min', 'max'], [], '$.camera.distanceMeters');
      const a = c.num(d.min, '$.camera.distanceMeters.min', 0.5, 8), b = c.num(d.max, '$.camera.distanceMeters.max', 0.5, 8);
      if (a && b && (d.min as number) >= (d.max as number)) c.err('$.camera.distanceMeters', 'inconsistent', 'min must be less than max');
    } else c.err('$.camera.distanceMeters', 'type', 'must be an object');
  } else c.err('$.camera', 'type', 'must be an object');
  const landmarks = c.enumList(raw.requiredLandmarks, LANDMARK_NAMES, '$.requiredLandmarks', 1, 7);

  let speed: string | null = null, combatTechnique = false;
  if (isRecord(raw.movement)) {
    c.keys(raw.movement, ['speed', 'combatTechnique'], [], '$.movement');
    if (c.oneOf(raw.movement.speed, MOVEMENT_SPEEDS, '$.movement.speed')) speed = raw.movement.speed;
    if (typeof raw.movement.combatTechnique !== 'boolean') c.err('$.movement.combatTechnique', 'type', 'must be true or false');
    else combatTechnique = raw.movement.combatTechnique;
  } else c.err('$.movement', 'type', 'must be an object');

  let kind: 'reps' | 'hold' | null = null;
  let joints: string[] = [];
  if (raw.tracking !== null) {
    if (isRecord(raw.tracking)) {
      const t = raw.tracking;
      if (t.kind !== 'reps' && t.kind !== 'hold') c.err('$.tracking.kind', 'enum', 'must be "reps" or "hold"');
      else {
        kind = t.kind;
        if (kind === 'reps') c.keys(t, ['kind', 'angle', 'downThresholdDeg', 'upThresholdDeg', 'minRepIntervalMs'], ['requiredJoints', 'maxTrackingGapMs'], '$.tracking');
        else c.keys(t, ['kind', 'angle', 'minDeg', 'maxDeg'], ['requiredJoints', 'maxTrackingGapMs'], '$.tracking');
        if (isRecord(t.angle)) {
          c.keys(t.angle, ['from', 'at', 'to'], [], '$.tracking.angle');
          const a = t.angle;
          const oks = (['from', 'at', 'to'] as const).map((k) => c.oneOf(a[k], JOINTS, `$.tracking.angle.${k}`));
          if (oks.every(Boolean)) {
            if (new Set([a.from, a.at, a.to]).size !== 3) c.err('$.tracking.angle', 'inconsistent', 'from, at and to must be three different joints');
            joints = [a.from, a.at, a.to] as string[];
          }
        } else c.err('$.tracking.angle', 'type', 'must be an object');
        if (t.requiredJoints !== undefined) {
          const rj = c.enumList(t.requiredJoints, JOINTS, '$.tracking.requiredJoints', 3, 6);
          for (const j of joints) if (rj.length && !rj.includes(j as (typeof JOINTS)[number])) c.err('$.tracking.requiredJoints', 'inconsistent', `must include the angle's joint "${j}"`);
          if (rj.length) joints = [...new Set([...joints, ...rj])];
        }
        if (t.maxTrackingGapMs !== undefined) c.num(t.maxTrackingGapMs, '$.tracking.maxTrackingGapMs', 100, 5000, true);
        if (kind === 'reps') {
          const d = c.num(t.downThresholdDeg, '$.tracking.downThresholdDeg', 20, 175), u = c.num(t.upThresholdDeg, '$.tracking.upThresholdDeg', 30, 180);
          if (d && u && (t.upThresholdDeg as number) - (t.downThresholdDeg as number) < 10) c.err('$.tracking', 'inconsistent', 'upThresholdDeg must exceed downThresholdDeg by at least 10 degrees (the gap prevents double counts)');
          c.num(t.minRepIntervalMs, '$.tracking.minRepIntervalMs', 200, 5000, true);
        } else {
          const a = c.num(t.minDeg, '$.tracking.minDeg', 0, 179), b = c.num(t.maxDeg, '$.tracking.maxDeg', 1, 180);
          if (a && b && (t.maxDeg as number) - (t.minDeg as number) < 5) c.err('$.tracking', 'inconsistent', 'maxDeg must exceed minDeg by at least 5 degrees');
        }
      }
    } else c.err('$.tracking', 'type', 'must be an object, or null when the exercise is not tracked');
  }
  for (const j of joints) if (!landmarks.includes(j as (typeof LANDMARK_NAMES)[number])) c.err('$.requiredLandmarks', 'inconsistent', `must include the tracked joint "${j}"`);

  if (isRecord(raw.confidence)) {
    c.keys(raw.confidence, ['minVisibility'], ['notes'], '$.confidence');
    c.num(raw.confidence.minVisibility, '$.confidence.minVisibility', 0.1, 1);
    if (raw.confidence.notes !== undefined) c.text(raw.confidence.notes, '$.confidence.notes', 300);
  } else c.err('$.confidence', 'type', 'must be an object');

  if (c.list(raw.phases, '$.phases', 1, 8)) {
    const ids: string[] = [];
    raw.phases.forEach((p, i) => {
      const at = `$.phases[${i}]`;
      if (!isRecord(p)) return void c.err(at, 'type', 'must be an object');
      c.keys(p, ['id', 'name', 'description'], [], at);
      if (typeof p.id !== 'string' || !SLUG.test(p.id)) c.err(`${at}.id`, 'format', 'must be a lowercase slug'); else ids.push(p.id);
      c.text(p.name, `${at}.name`, 60); c.text(p.description, `${at}.description`, 240);
    });
    c.unique(ids, '$.phases', 'phase id');
    if (kind === 'reps') {
      const order = ids.map((id) => (ENGINE_REP_PHASES as readonly string[]).indexOf(id));
      if (order.some((o) => o < 0)) c.err('$.phases', 'inconsistent', `a rep-tracked exercise may only use the engine's phases: ${ENGINE_REP_PHASES.join(', ')}`);
      else if (order.some((o, i) => i > 0 && o <= (order[i - 1] as number))) c.err('$.phases', 'inconsistent', 'phases must be in the engine order: standing, descending, bottom, ascending');
      if (!ids.includes('standing') || !ids.includes('bottom')) c.err('$.phases', 'inconsistent', 'a rep-tracked exercise needs at least "standing" and "bottom"');
    }
    if (kind === 'hold' && !(ids.length === 1 && ids[0] === 'hold')) c.err('$.phases', 'inconsistent', 'a hold-tracked exercise has exactly one phase, "hold"');
  }

  let method: string | null = null;
  if (isRecord(raw.counting)) {
    c.keys(raw.counting, ['method'], ['target', 'notes'], '$.counting');
    if (c.oneOf(raw.counting.method, COUNTING_METHODS, '$.counting.method')) method = raw.counting.method;
    if (raw.counting.notes !== undefined) c.text(raw.counting.notes, '$.counting.notes', 300);
    const tg = raw.counting.target;
    if (tg !== undefined) {
      if (isRecord(tg)) {
        c.keys(tg, [], ['reps', 'holdSeconds', 'durationSeconds'], '$.counting.target');
        if (Object.keys(tg).length === 0) c.err('$.counting.target', 'required', 'must set at least one target');
        if (tg.reps !== undefined) c.num(tg.reps, '$.counting.target.reps', 1, 200, true);
        if (tg.holdSeconds !== undefined) c.num(tg.holdSeconds, '$.counting.target.holdSeconds', 1, 600, true);
        if (tg.durationSeconds !== undefined) c.num(tg.durationSeconds, '$.counting.target.durationSeconds', 5, 3600, true);
      } else c.err('$.counting.target', 'type', 'must be an object');
    }
  } else c.err('$.counting', 'type', 'must be an object');
  if (isRecord(raw.tempo)) {
    c.keys(raw.tempo, ['guidance'], ['minDescentMs'], '$.tempo');
    c.text(raw.tempo.guidance, '$.tempo.guidance', 300);
    if (raw.tempo.minDescentMs !== undefined) c.num(raw.tempo.minDescentMs, '$.tempo.minDescentMs', 50, 10000, true);
  } else c.err('$.tempo', 'type', 'must be an object');

  let rules = 0;
  if (c.list(raw.formCues, '$.formCues', 0, 12)) {
    const ids: string[] = [];
    raw.formCues.forEach((cue, i) => {
      const at = `$.formCues[${i}]`;
      if (!isRecord(cue)) return void c.err(at, 'type', 'must be an object');
      c.keys(cue, ['id', 'text'], ['rule'], at);
      if (typeof cue.id !== 'string' || !SLUG.test(cue.id)) c.err(`${at}.id`, 'format', 'must be a lowercase slug'); else ids.push(cue.id);
      c.text(cue.text, `${at}.text`, 200);
      if (cue.rule !== undefined) {
        rules += 1;
        if (kind === null) c.err(`${at}.rule`, 'forbidden', 'a form cue can only be evaluated for an exercise that is tracked: remove the rule (it stays as a coaching point)');
        if (isRecord(cue.rule)) {
          c.keys(cue.rule, ['cooldownMs', 'when'], ['priority'], `${at}.rule`);
          c.num(cue.rule.cooldownMs, `${at}.rule.cooldownMs`, 0, 600000, true);
          if (cue.rule.priority !== undefined) c.num(cue.rule.priority, `${at}.rule.priority`, -10, 10, true);
          if (kind) c.errors.push(...validateCondition(cue.rule.when, kind, `${at}.rule.when`));
        } else c.err(`${at}.rule`, 'type', 'must be an object');
      }
    });
    c.unique(ids, '$.formCues', 'cue id');
  }

  if (isRecord(raw.safety)) {
    c.keys(raw.safety, ['instructions', 'contraindications', 'stopIf'], [], '$.safety');
    c.textList(raw.safety.instructions, '$.safety.instructions', 1, 8, 240);
    c.textList(raw.safety.contraindications, '$.safety.contraindications', 1, 6, 240);
    c.textList(raw.safety.stopIf, '$.safety.stopIf', 1, 6, 200);
  } else c.err('$.safety', 'type', 'must be an object');

  if (isRecord(raw.variations)) {
    c.keys(raw.variations, ['easier', 'harder'], [], '$.variations');
    const lists: Record<'easier' | 'harder', string[]> = { easier: [], harder: [] };
    for (const k of ['easier', 'harder'] as const) {
      if (!c.list(raw.variations[k], `$.variations.${k}`, 0, 6)) continue;
      (raw.variations[k] as unknown[]).forEach((v, i) => {
        if (typeof v !== 'string' || !ID_PATTERN.test(v)) return void c.err(`$.variations.${k}[${i}]`, 'format', 'must be an exercise id');
        lists[k].push(v);
        if (v === raw.id) c.err(`$.variations.${k}[${i}]`, 'inconsistent', 'an exercise cannot be its own variation');
      });
      c.unique(lists[k], `$.variations.${k}`, 'variation');
    }
    for (const id of lists.easier) if (lists.harder.includes(id)) c.err('$.variations', 'inconsistent', `"${id}" cannot be both easier and harder`);
  } else c.err('$.variations', 'type', 'must be an object');

  if (c.list(raw.assets, '$.assets', 1, 12)) {
    const ids: string[] = [];
    raw.assets.forEach((a, i) => { if (typeof a !== 'string' || !ASSET_ID.test(a)) c.err(`$.assets[${i}]`, 'format', 'must be an asset id'); else ids.push(a); });
    c.unique(ids, '$.assets', 'asset');
  }

  let level: string | null = null;
  if (isRecord(raw.automation)) {
    const a = raw.automation;
    c.keys(a, ['level', 'rationale', 'limitations', 'validation'], [], '$.automation');
    if (c.oneOf(a.level, AUTOMATION_LEVELS, '$.automation.level')) level = a.level;
    c.text(a.rationale, '$.automation.rationale', 400);
    c.textList(a.limitations, '$.automation.limitations', 1, 8, 300);
    if (isRecord(a.validation)) {
      c.keys(a.validation, ['status'], ['evidence'], '$.automation.validation');
      if (a.validation.status !== 'unvalidated' && a.validation.status !== 'validated') c.err('$.automation.validation.status', 'enum', 'must be "unvalidated" or "validated"');
      else if (a.validation.status === 'validated') {
        if (!(typeof a.validation.evidence === 'string' && a.validation.evidence.trim())) c.err('$.automation.validation.evidence', 'required', 'a validated exercise must say what it was validated against');
        if (level === 'demonstration_only' || level === 'manual') c.err('$.automation.validation.status', 'inconsistent', 'only an automated exercise can be validated');
      }
      if (a.validation.evidence !== undefined) c.text(a.validation.evidence, '$.automation.validation.evidence', 300);
    } else c.err('$.automation.validation', 'type', 'must be an object');
  } else c.err('$.automation', 'type', 'must be an object');

  const tracked = level === 'full' || level === 'partial';
  if (level && tracked && kind === null) c.err('$.tracking', 'inconsistent', `a ${level} exercise needs tracking`);
  if (level && !tracked && kind !== null) c.err('$.automation.level', 'inconsistent', `a ${level} exercise must not have tracking: tracking means the engine counts it (partial or full)`);
  if (level === 'full' && rules === 0) c.err('$.formCues', 'inconsistent', '"full" means counting plus real form feedback: it needs at least one cue with a rule (otherwise classify it "partial")');
  if (level === 'partial' && rules > 0) c.err('$.formCues', 'inconsistent', '"partial" means counting or hold detection only: cue rules make it "full"');
  if (kind === 'reps' && method && method !== 'reps_by_joint_angle') c.err('$.counting.method', 'inconsistent', 'a rep-tracked exercise counts by reps_by_joint_angle');
  if (kind === 'hold' && method && method !== 'hold_by_joint_angle') c.err('$.counting.method', 'inconsistent', 'a hold-tracked exercise counts by hold_by_joint_angle');
  if (level === 'demonstration_only' && method && method !== 'none') c.err('$.counting.method', 'inconsistent', 'a demonstration-only exercise has no counting (method "none")');
  if (level === 'manual' && method && method !== 'timed' && method !== 'manual_reps') c.err('$.counting.method', 'inconsistent', 'a manual exercise is counted by the member: "timed" or "manual_reps"');
  if ((speed === 'fast' || speed === 'ballistic') && tracked) c.err('$.automation.level', 'forbidden', `a ${speed} movement cannot be tracked: the pose pipeline is not validated for it (use "manual" or "demonstration_only")`);
  const combat = (discipline && COMBAT_DISCIPLINES.includes(discipline)) || alsoUsed.some((d) => COMBAT_DISCIPLINES.includes(d));
  if (combat && tracked) c.err('$.automation.level', 'forbidden', 'combat-sport movements are never automatically assessed: use "demonstration_only" or "manual"');
  if (combatTechnique && level && level !== 'demonstration_only') c.err('$.automation.level', 'forbidden', 'a combat technique must be "demonstration_only"');
  return c.errors.length === 0 ? { ok: true, value: raw as unknown as CatalogueExercise, errors: [] } : { ok: false, errors: c.errors };
}

export function validateAsset(raw: unknown): ValidationResult<AssetRef> {
  const c = new Check();
  if (!isRecord(raw)) return { ok: false, errors: [{ path: '$', code: 'type', message: 'an asset must be an object' }] };
  c.keys(raw, ['id', 'kind', 'exerciseId', 'status', 'alt'], ['uri', 'brief', 'validatedBy', 'license'], '$');
  if (typeof raw.id !== 'string' || !ASSET_ID.test(raw.id)) c.err('$.id', 'format', 'must be a lowercase asset id');
  c.oneOf(raw.kind, ASSET_KINDS, '$.kind');
  if (typeof raw.exerciseId !== 'string' || !ID_PATTERN.test(raw.exerciseId)) c.err('$.exerciseId', 'format', 'must be an exercise id');
  const status = c.oneOf(raw.status, ASSET_STATUSES, '$.status') ? raw.status : null;
  c.text(raw.alt, '$.alt', 200);
  if (raw.brief !== undefined) c.text(raw.brief, '$.brief', 400);
  if (status === 'placeholder' && raw.uri !== undefined) c.err('$.uri', 'forbidden', 'a placeholder has no media yet');
  if (status && status !== 'placeholder') {
    if (typeof raw.uri !== 'string' || !SAFE_URI.test(raw.uri)) c.err('$.uri', 'format', 'must be an https:// URL or an assets/ path');
    if (!(typeof raw.license === 'string' && raw.license.trim())) c.err('$.license', 'required', 'supplied media must state its licence');
  }
  if (raw.kind === 'correct_vs_incorrect' && status === 'approved' && !(typeof raw.validatedBy === 'string' && raw.validatedBy.trim())) c.err('$.validatedBy', 'required', 'a correct-versus-incorrect comparison can only be approved after a named reviewer has validated it');
  return c.errors.length === 0 ? { ok: true, value: raw as unknown as AssetRef, errors: [] } : { ok: false, errors: c.errors };
}

export function validateTrack(raw: unknown): ValidationResult<TrackSpec> {
  const c = new Check();
  if (!isRecord(raw)) return { ok: false, errors: [{ path: '$', code: 'type', message: 'a track must be an object' }] };
  c.keys(raw, ['id', 'name', 'discipline', 'focus', 'official', 'note'], [], '$');
  if (typeof raw.id !== 'string' || !SLUG.test(raw.id)) c.err('$.id', 'format', 'must be a lowercase slug');
  c.text(raw.name, '$.name', 80);
  c.oneOf(raw.discipline, DISCIPLINES, '$.discipline');
  c.textList(raw.focus, '$.focus', 1, 8, 160);
  if (raw.official !== false) c.err('$.official', 'enum', 'must be false: a track is a training interpretation, never an official rule');
  c.text(raw.note, '$.note', 300);
  return c.errors.length === 0 ? { ok: true, value: raw as unknown as TrackSpec, errors: [] } : { ok: false, errors: c.errors };
}
