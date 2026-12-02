import { compileExercise } from './compile';
import type { AssetRef, CatalogueExercise, SchemaErrorCode, TrackSpec } from './types';
import { validateAsset, validateExercise, validateTrack } from './validate';
import type { ExerciseDef } from '../types';
import { AUTOMATION_LEVELS, CATEGORIES, DIFFICULTIES, DISCIPLINES, type AutomationLevel, type Category, type Difficulty, type Discipline, type Equipment, type MuscleGroup, type Side } from './vocab';

export interface CatalogueQuery {
  text?: string; discipline?: Discipline; category?: Category; difficulty?: Difficulty; automation?: AutomationLevel | AutomationLevel[];
  /** The equipment the member has: an exercise matches if it needs nothing that is not listed. */
  availableEquipment?: Equipment[]; track?: string; muscleGroup?: MuscleGroup;
}
export interface CatalogueSummary {
  total: number; byAutomation: Record<AutomationLevel, number>; byDiscipline: Record<Discipline, number>; byCategory: Record<Category, number>; byDifficulty: Record<Difficulty, number>;
  tracked: number; trackedUnvalidated: number;
}
export interface Catalogue {
  readonly exercises: readonly CatalogueExercise[]; readonly assets: readonly AssetRef[]; readonly tracks: readonly TrackSpec[];
  get(id: string): CatalogueExercise | undefined;
  asset(id: string): AssetRef | undefined;
  compile(id: string, side?: Side): ExerciseDef | null;
  query(q?: CatalogueQuery): CatalogueExercise[];
  /** Assets that are still placeholders: the media that has to be supplied. */
  missingAssets(): AssetRef[];
  summary(): CatalogueSummary;
}
export interface LoadError { source: 'exercise' | 'asset' | 'track' | 'catalogue'; id?: string; path: string; code: SchemaErrorCode; message: string }
export interface CatalogueInput { exercises: unknown[]; assets: unknown[]; tracks: unknown[] }
const zeroed = <T extends string>(keys: readonly T[]) => Object.fromEntries(keys.map((k) => [k, 0])) as Record<T, number>;

export function createCatalogue(exercises: CatalogueExercise[], assets: AssetRef[], tracks: TrackSpec[]): Catalogue {
  const byId = new Map(exercises.map((e) => [e.id, e]));
  const assetsById = new Map(assets.map((a) => [a.id, a]));
  const trackedIds: ReadonlySet<string> = new Set(exercises.filter((e) => e.tracking !== null).map((e) => e.id));
  const matches = (e: CatalogueExercise, q: CatalogueQuery) => {
    if (q.discipline && e.discipline !== q.discipline && !(e.alsoUsedIn ?? []).includes(q.discipline)) return false;
    if (q.category && e.category !== q.category) return false;
    if (q.difficulty && e.difficulty !== q.difficulty) return false;
    if (q.automation && !(Array.isArray(q.automation) ? q.automation : [q.automation]).includes(e.automation.level)) return false;
    if (q.availableEquipment) { const have = new Set<string>([...q.availableEquipment, 'none']); if (!e.equipment.every((x) => have.has(x))) return false; }
    if (q.track && !(e.tracks ?? []).includes(q.track)) return false;
    if (q.muscleGroup && !e.muscleGroups.includes(q.muscleGroup)) return false;
    if (q.text) {
      const hay = [e.id, e.name, e.description, e.discipline, ...(e.alsoUsedIn ?? []), e.category, ...e.muscleGroups, ...(e.tracks ?? []), ...e.equipment].join(' ').toLowerCase().replace(/_/g, ' ');
      if (!q.text.toLowerCase().replace(/_/g, ' ').split(/\s+/).filter(Boolean).every((w) => hay.includes(w))) return false;
    }
    return true;
  };
  return {
    exercises, assets, tracks,
    get: (id) => byId.get(id), asset: (id) => assetsById.get(id),
    compile(id, side) { const e = byId.get(id); return e ? compileExercise(e, { side, trackedIds }) : null; },
    query: (q = {}) => exercises.filter((e) => matches(e, q)),
    missingAssets() { const used = new Set(exercises.flatMap((e) => e.assets)); return assets.filter((a) => a.status === 'placeholder' && used.has(a.id)); },
    summary() {
      const s: CatalogueSummary = { total: exercises.length, byAutomation: zeroed(AUTOMATION_LEVELS), byDiscipline: zeroed(DISCIPLINES), byCategory: zeroed(CATEGORIES), byDifficulty: zeroed(DIFFICULTIES), tracked: 0, trackedUnvalidated: 0 };
      for (const e of exercises) {
        s.byAutomation[e.automation.level]++; s.byDiscipline[e.discipline]++; s.byCategory[e.category]++; s.byDifficulty[e.difficulty]++;
        if (e.tracking) { s.tracked++; if (e.automation.validation.status === 'unvalidated') s.trackedUnvalidated++; }
      }
      return s;
    },
  };
}

/**
 * Validates raw catalogue data and cross-checks it (unique ids; variation, asset and track references resolve; every asset
 * belongs to a real exercise). Entries with problems are left out and reported, so the catalogue always satisfies its invariants.
 */
export function loadCatalogue(input: CatalogueInput): { catalogue: Catalogue; errors: LoadError[] } {
  const errors: LoadError[] = [];
  const push = (source: LoadError['source'], id: string | undefined, path: string, code: SchemaErrorCode, message: string) => errors.push({ source, id, path, code, message });
  const idOf = (r: unknown) => (typeof r === 'object' && r !== null && typeof (r as { id?: unknown }).id === 'string' ? (r as { id: string }).id : undefined);
  const takeValid = <T,>(list: unknown[], source: LoadError['source'], validate: (r: unknown) => { ok: boolean; value?: T; errors: { path: string; code: SchemaErrorCode; message: string }[] }): T[] => {
    const seen = new Set<string>(), out: T[] = [];
    list.forEach((raw, i) => {
      const id = idOf(raw), res = validate(raw);
      if (!res.ok) return void res.errors.forEach((e) => push(source, id, `${source}s[${i}]${e.path.slice(1)}`, e.code, e.message));
      if (id !== undefined) { if (seen.has(id)) return void push(source, id, `${source}s[${i}].id`, 'duplicate', `duplicate ${source} id "${id}"`); seen.add(id); }
      out.push(res.value as T);
    });
    return out;
  };
  const tracks = takeValid<TrackSpec>(input.tracks, 'track', validateTrack);
  let assets = takeValid<AssetRef>(input.assets, 'asset', validateAsset);
  let exercises = takeValid<CatalogueExercise>(input.exercises, 'exercise', validateExercise);
  for (let pass = 0; pass < 6; pass++) { // dropping one exercise can orphan another's variation: repeat until stable
    const exIds = new Set(exercises.map((e) => e.id)), assetIds = new Set(assets.map((a) => a.id)), trackIds = new Set(tracks.map((t) => t.id));
    const owner = new Map(assets.map((a) => [a.id, a.exerciseId]));
    const before = exercises.length + assets.length, failed = new Set<string>();
    for (const e of exercises) {
      const bad = (path: string, code: SchemaErrorCode, msg: string) => { failed.add(e.id); push('exercise', e.id, `exercises(${e.id})${path}`, code, msg); };
      for (const v of [...e.variations.easier, ...e.variations.harder]) if (!exIds.has(v)) bad('.variations', 'reference', `unknown variation "${v}"`);
      for (const a of e.assets) { if (!assetIds.has(a)) bad('.assets', 'reference', `unknown asset "${a}"`); else if (owner.get(a) !== e.id) bad('.assets', 'inconsistent', `asset "${a}" belongs to "${owner.get(a)}", not "${e.id}"`); }
      for (const t of e.tracks ?? []) if (!trackIds.has(t)) bad('.tracks', 'reference', `unknown track "${t}"`);
    }
    exercises = exercises.filter((e) => !failed.has(e.id));
    const kept = new Set(exercises.map((e) => e.id));
    assets = assets.filter((a) => { if (kept.has(a.exerciseId)) return true; if (!exIds.has(a.exerciseId)) push('asset', a.id, `assets(${a.id}).exerciseId`, 'reference', `asset belongs to unknown exercise "${a.exerciseId}"`); return false; });
    if (exercises.length + assets.length === before) break;
  }
  return { catalogue: createCatalogue(exercises, assets, tracks), errors };
}
export class CatalogueLoadError extends Error {
  constructor(readonly errors: LoadError[]) {
    super(`The exercise catalogue is invalid (${errors.length} problem${errors.length === 1 ? '' : 's'}):\n${errors.slice(0, 20).map((e) => `  ${e.path}: ${e.message}`).join('\n')}`);
    this.name = 'CatalogueLoadError';
  }
}
/** Throws if anything is wrong: the built-in catalogue must never ship partly invalid. */
export function loadCatalogueOrThrow(input: CatalogueInput): Catalogue {
  const { catalogue, errors } = loadCatalogue(input);
  if (errors.length > 0) throw new CatalogueLoadError(errors);
  return catalogue;
}
