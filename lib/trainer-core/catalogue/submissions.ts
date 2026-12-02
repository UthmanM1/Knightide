import type { Category, Difficulty, Discipline, Equipment } from './vocab';
import { CATEGORIES, DIFFICULTIES, DISCIPLINES, EQUIPMENT } from './vocab';

/**
 * Community exercise submissions: types, validation and the review state machine as pure functions. There is no backend
 * yet; this fixes the rules a backend must enforce. A submission is a DESCRIPTION with media: it is never converted into
 * tracking logic, an exercise that comes out of review is at most demonstration-only, nothing is published without a
 * reviewer's decision AND a separate publish step, and reviewers cannot review their own submissions.
 */
export const SUBMISSION_STATES = ['draft', 'submitted', 'under_review', 'approved', 'rejected', 'published'] as const;
export type SubmissionState = (typeof SUBMISSION_STATES)[number];
export type SubmissionAction = 'submit' | 'withdraw' | 'start_review' | 'approve' | 'reject' | 'revise' | 'publish';
export type ActorRole = 'author' | 'reviewer' | 'publisher';
export const ALLOWED_MEDIA_TYPES = { image: ['image/png', 'image/jpeg', 'image/webp'], video: ['video/mp4', 'video/webm'] } as const;
export const MAX_MEDIA_BYTES = { image: 10 * 1024 * 1024, video: 100 * 1024 * 1024 } as const;
export const MAX_MEDIA_ITEMS = 6;

export interface SubmissionMedia { kind: 'image' | 'video'; mimeType: string; sizeBytes: number; uri: string; alt: string }
export interface SubmissionContent {
  name: string; description: string; discipline: Discipline; category: Category; suggestedDifficulty: Difficulty;
  equipment: Equipment[]; instructions: string[]; safetyInformation: string[]; media: SubmissionMedia[];
}
export interface SubmissionTransition { action: SubmissionAction; by: string; role: ActorRole; at: string; from: SubmissionState; to: SubmissionState; reason?: string }
export interface Submission {
  id: string; authorId: string; state: SubmissionState; content: Partial<SubmissionContent>; createdAt: string; updatedAt: string;
  reviewerId?: string; rejectionReason?: string; history: SubmissionTransition[];
}
export interface FieldProblem { field: string; message: string }

const CONTROL = /[\u0000-\u001f\u007f]/;
const SAFE_URI = /^(https:\/\/[^\s]+|assets\/[A-Za-z0-9_./-]+)$/;
const text = (v: unknown, max: number) => typeof v === 'string' && v.trim().length > 0 && v.length <= max && !CONTROL.test(v);
const inList = (list: readonly string[], v: unknown) => typeof v === 'string' && list.includes(v);

/** A draft may be incomplete (what is present must be valid); a submission for review must be complete, with safety information and media. */
export function validateSubmissionContent(c: Partial<SubmissionContent>, mode: 'draft' | 'submit'): FieldProblem[] {
  const p: FieldProblem[] = [];
  const need = (field: keyof SubmissionContent, ok: boolean, message: string) => {
    if (c[field] === undefined) { if (mode === 'submit') p.push({ field, message: 'is required before submitting' }); }
    else if (!ok) p.push({ field, message });
  };
  need('name', text(c.name, 80), 'must be 1 to 80 characters of plain text');
  need('description', text(c.description, 600), 'must be 1 to 600 characters of plain text');
  need('discipline', inList(DISCIPLINES, c.discipline), 'must be a known discipline');
  need('category', inList(CATEGORIES, c.category), 'must be a known category');
  need('suggestedDifficulty', inList(DIFFICULTIES, c.suggestedDifficulty), 'must be beginner, intermediate or advanced');
  need('equipment', Array.isArray(c.equipment) && c.equipment.length > 0 && c.equipment.every((e) => inList(EQUIPMENT, e)), 'must list known equipment (use "none" if none is needed)');
  need('instructions', Array.isArray(c.instructions) && c.instructions.length <= 12 && c.instructions.every((s) => text(s, 300)), 'must be up to 12 short plain-text steps');
  need('safetyInformation', Array.isArray(c.safetyInformation) && c.safetyInformation.length >= 1 && c.safetyInformation.length <= 8 && c.safetyInformation.every((s) => text(s, 300)), 'must give at least one safety note');
  const m = c.media;
  if (m === undefined) { if (mode === 'submit') p.push({ field: 'media', message: 'is required before submitting' }); }
  else if (!Array.isArray(m) || m.length < 1 || m.length > MAX_MEDIA_ITEMS) p.push({ field: 'media', message: `must include 1 to ${MAX_MEDIA_ITEMS} images or videos` });
  else m.forEach((x, i) => {
    const at = `media[${i}]`;
    const kinds = ALLOWED_MEDIA_TYPES[x?.kind as 'image' | 'video'] as readonly string[] | undefined;
    if (!kinds) return void p.push({ field: at, message: 'kind must be image or video' });
    if (!kinds.includes(x.mimeType)) p.push({ field: `${at}.mimeType`, message: `must be one of ${kinds.join(', ')}` });
    if (!Number.isFinite(x.sizeBytes) || x.sizeBytes <= 0 || x.sizeBytes > MAX_MEDIA_BYTES[x.kind]) p.push({ field: `${at}.sizeBytes`, message: `must be between 1 byte and ${MAX_MEDIA_BYTES[x.kind]} bytes` });
    if (typeof x.uri !== 'string' || !SAFE_URI.test(x.uri)) p.push({ field: `${at}.uri`, message: 'must be an https:// URL or an assets/ path' });
    if (!text(x.alt, 200)) p.push({ field: `${at}.alt`, message: 'needs a short description for people who cannot see it' });
  });
  return p;
}

export function createDraft(id: string, authorId: string, now: string, content: Partial<SubmissionContent> = {}): Submission {
  return { id, authorId, state: 'draft', content, createdAt: now, updatedAt: now, history: [] };
}
export type TransitionResult = { ok: true; submission: Submission } | { ok: false; error: string };
const RULES: Record<SubmissionAction, { from: SubmissionState; to: SubmissionState; role: ActorRole }> = {
  submit: { from: 'draft', to: 'submitted', role: 'author' }, withdraw: { from: 'submitted', to: 'draft', role: 'author' },
  start_review: { from: 'submitted', to: 'under_review', role: 'reviewer' }, approve: { from: 'under_review', to: 'approved', role: 'reviewer' },
  reject: { from: 'under_review', to: 'rejected', role: 'reviewer' }, revise: { from: 'rejected', to: 'draft', role: 'author' },
  publish: { from: 'approved', to: 'published', role: 'publisher' },
};
/** Applies one action and returns a NEW submission, or says why it cannot be applied. Pure: it never mutates its input. */
export function applyTransition(s: Submission, action: SubmissionAction, actor: { id: string; role: ActorRole }, now: string, reason?: string): TransitionResult {
  const rule = RULES[action];
  if (!rule) return { ok: false, error: `unknown action "${action}"` };
  if (s.state !== rule.from) return { ok: false, error: `cannot ${action} a submission that is ${s.state}` };
  if (actor.role !== rule.role) return { ok: false, error: `only a ${rule.role} can ${action}` };
  if (rule.role === 'author' && actor.id !== s.authorId) return { ok: false, error: 'only the author can do that to their own submission' };
  if (rule.role !== 'author' && actor.id === s.authorId) return { ok: false, error: 'you cannot review or publish your own submission' };
  if (action === 'submit') {
    const problems = validateSubmissionContent(s.content, 'submit');
    if (problems.length > 0) return { ok: false, error: `incomplete: ${problems.map((x) => `${x.field} ${x.message}`).join('; ')}` };
  }
  if (action === 'reject' && !(typeof reason === 'string' && reason.trim())) return { ok: false, error: 'a rejection needs a reason the author can read' };
  if ((action === 'approve' || action === 'reject') && s.reviewerId && s.reviewerId !== actor.id) return { ok: false, error: 'only the reviewer who started the review can decide it' };
  const next: Submission = { ...s, state: rule.to, updatedAt: now, history: [...s.history, { action, by: actor.id, role: actor.role, at: now, from: s.state, to: rule.to, ...(reason ? { reason } : {}) }] };
  if (action === 'start_review') next.reviewerId = actor.id;
  if (action === 'reject') next.rejectionReason = reason!.trim();
  if (action === 'revise' || action === 'withdraw') { delete next.reviewerId; delete next.rejectionReason; }
  return { ok: true, submission: next };
}

export type ExerciseOrigin = 'private' | 'community' | 'official';
export type ExerciseVisibility = 'private' | 'community_pending' | 'approved' | 'official';
/** The four kinds of exercise, so the library can label and filter them honestly. */
export function exerciseVisibility(origin: ExerciseOrigin, state?: SubmissionState): ExerciseVisibility {
  if (origin === 'official') return 'official';
  if (origin === 'private') return 'private';
  return state === 'submitted' || state === 'under_review' ? 'community_pending' : state === 'approved' || state === 'published' ? 'approved' : 'private';
}
/** Authors always see their own; reviewers and publishers see anything submitted; everyone sees only published ones. */
export function canViewSubmission(s: Submission, viewer: { id: string; roles: ActorRole[] }): boolean {
  if (viewer.id === s.authorId || s.state === 'published') return true;
  return viewer.roles.some((r) => r === 'reviewer' || r === 'publisher') && s.state !== 'draft';
}
/** What a published submission becomes. It is ALWAYS demonstration-only: the type allows nothing else. */
export interface CommunityExercise {
  id: string; origin: 'community'; authorId: string; name: string; description: string; discipline: Discipline; category: Category; difficulty: Difficulty;
  equipment: Equipment[]; instructions: string[]; safety: string[]; media: SubmissionMedia[];
  automation: { level: 'demonstration_only'; rationale: string };
}
export function toCommunityExercise(s: Submission, exerciseId: string): CommunityExercise | null {
  if (s.state !== 'published' || validateSubmissionContent(s.content, 'submit').length > 0) return null;
  const c = s.content as SubmissionContent;
  return { id: exerciseId, origin: 'community', authorId: s.authorId, name: c.name, description: c.description, discipline: c.discipline, category: c.category, difficulty: c.suggestedDifficulty, equipment: c.equipment, instructions: c.instructions, safety: c.safetyInformation, media: c.media,
    automation: { level: 'demonstration_only', rationale: 'A community submission is a description and media only: it is not tracked or scored.' } };
}
