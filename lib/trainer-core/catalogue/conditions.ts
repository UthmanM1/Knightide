import type { CueContext } from '../types';
import type { BooleanFact, CompareOp, Condition, NumericFact, SchemaError } from './types';

export const NUMERIC_FACTS: readonly NumericFact[] = ['angleDeg', 'repsSoFar', 'targetReps', 'tempoMsInPhase', 'lastDescentMs', 'outOfBandMs', 'holdMinDeg'];
export const BOOLEAN_FACTS: readonly BooleanFact[] = ['repJustCompleted', 'phaseJustEntered'];
export const COMPARE_OPS: readonly CompareOp[] = ['<', '<=', '>', '>=', '=='];
const PHASES = ['standing', 'descending', 'bottom', 'ascending', 'hold'] as const;
const REP_ONLY_NUMERIC: readonly NumericFact[] = ['repsSoFar', 'targetReps', 'lastDescentMs'];
const HOLD_ONLY_NUMERIC: readonly NumericFact[] = ['outOfBandMs', 'holdMinDeg'];
export const MAX_CONDITION_DEPTH = 6;
export const MAX_CONDITION_NODES = 40;
export const MAX_CHILDREN = 8;
type Kind = 'reps' | 'hold';
const OPERATORS = ['all', 'any', 'not', 'is', 'phase', 'compare', 'compareFacts', 'recentDepths', 'halfwayOfTarget'] as const;
const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/** Validates a condition tree for an exercise of `kind`, returning every problem. A cue may not read a fact its exercise cannot produce. */
export function validateCondition(raw: unknown, kind: Kind, path: string): SchemaError[] {
  const errors: SchemaError[] = [];
  let nodes = 0;
  const err = (p: string, code: SchemaError['code'], message: string) => errors.push({ path: p, code, message });
  const numericOk = (fact: unknown, p: string) => {
    if (typeof fact !== 'string' || !NUMERIC_FACTS.includes(fact as NumericFact)) return void err(p, 'enum', `unknown numeric fact ${JSON.stringify(fact)}`);
    const wrong = kind === 'hold' ? REP_ONLY_NUMERIC.includes(fact as NumericFact) : HOLD_ONLY_NUMERIC.includes(fact as NumericFact);
    if (wrong) err(p, 'forbidden', `fact "${fact}" is not available for a ${kind} exercise`);
  };
  const opOk = (op: unknown, p: string) => {
    if (typeof op !== 'string' || !COMPARE_OPS.includes(op as CompareOp)) err(p, 'enum', `operator must be one of ${COMPARE_OPS.join(' ')}`);
  };
  const numOk = (v: unknown, p: string) => {
    if (typeof v !== 'number' || !Number.isFinite(v)) err(p, 'type', 'must be a finite number');
  };
  const walk = (node: unknown, p: string, depth: number) => {
    nodes += 1;
    if (nodes > MAX_CONDITION_NODES) return void (nodes === MAX_CONDITION_NODES + 1 && err(p, 'range', `a cue rule may have at most ${MAX_CONDITION_NODES} conditions`));
    if (depth > MAX_CONDITION_DEPTH) return void err(p, 'range', `conditions may nest at most ${MAX_CONDITION_DEPTH} deep`);
    if (!isRecord(node)) return void err(p, 'type', 'a condition must be an object');
    const keys = Object.keys(node);
    if (keys.length !== 1) return void err(p, 'format', `a condition has exactly one operator key, found ${keys.length}`);
    const op = keys[0]!;
    const body = node[op];
    const here = `${p}.${op}`;
    switch (op) {
      case 'all':
      case 'any':
        if (!Array.isArray(body) || body.length === 0 || body.length > MAX_CHILDREN) return void err(here, 'range', `must be a list of 1 to ${MAX_CHILDREN} conditions`);
        return void body.forEach((c, i) => walk(c, `${here}[${i}]`, depth + 1));
      case 'not':
        return walk(body, here, depth + 1);
      case 'is':
        if (typeof body !== 'string' || !BOOLEAN_FACTS.includes(body as BooleanFact)) return void err(here, 'enum', `must be one of ${BOOLEAN_FACTS.join(', ')}`);
        if (kind === 'hold' && body === 'repJustCompleted') err(here, 'forbidden', 'fact "repJustCompleted" is not available for a hold exercise');
        return;
      case 'phase':
        if (typeof body !== 'string' || !PHASES.includes(body as (typeof PHASES)[number])) return void err(here, 'enum', `must be one of ${PHASES.join(', ')}`);
        if ((kind === 'hold') !== (body === 'hold')) err(here, 'forbidden', `phase "${body}" does not occur in a ${kind} exercise`);
        return;
      case 'compare':
        if (!isRecord(body)) return void err(here, 'type', 'must be an object');
        numericOk(body.fact, `${here}.fact`); opOk(body.op, `${here}.op`); numOk(body.value, `${here}.value`);
        return;
      case 'compareFacts':
        if (!isRecord(body)) return void err(here, 'type', 'must be an object');
        numericOk(body.left, `${here}.left`); opOk(body.op, `${here}.op`); numericOk(body.right, `${here}.right`);
        return;
      case 'recentDepths':
        if (kind !== 'reps') return void err(here, 'forbidden', 'recentDepths needs a rep exercise');
        if (!isRecord(body)) return void err(here, 'type', 'must be an object');
        if (!Number.isInteger(body.count) || (body.count as number) < 1 || (body.count as number) > 5) err(`${here}.count`, 'range', 'must be an integer from 1 to 5 (the engine keeps the last 5 reps)');
        opOk(body.op, `${here}.op`); numOk(body.value, `${here}.value`);
        return;
      case 'halfwayOfTarget':
        if (kind !== 'reps') err(here, 'forbidden', 'halfwayOfTarget needs a rep exercise');
        if (body !== true) err(here, 'type', 'must be true');
        return;
      default:
        return void err(here, 'unknown_key', `unknown operator "${op}". Known: ${OPERATORS.join(', ')}`);
    }
  };
  walk(raw, path, 1);
  return errors;
}

type Predicate = (ctx: CueContext) => boolean;
function fact(ctx: CueContext, f: NumericFact): number | null {
  const v = f === 'angleDeg' ? ctx.angleDeg : f === 'repsSoFar' ? ctx.repsSoFar : f === 'targetReps' ? ctx.targetReps : f === 'tempoMsInPhase' ? ctx.tempoMsInPhase : f === 'lastDescentMs' ? ctx.lastDescentMs : f === 'outOfBandMs' ? ctx.outOfBandMs : ctx.holdMinDeg;
  return typeof v === 'number' && Number.isFinite(v) ? v : null;
}
function cmp(a: number | null, op: CompareOp, b: number | null): boolean {
  if (a === null || b === null) return false;
  return op === '<' ? a < b : op === '<=' ? a <= b : op === '>' ? a > b : op === '>=' ? a >= b : a === b;
}

/** Compiles a VALIDATED condition into a predicate over the engine's cue context. */
export function compileCondition(c: Condition): Predicate {
  if ('all' in c) { const p = c.all.map(compileCondition); return (x) => p.every((f) => f(x)); }
  if ('any' in c) { const p = c.any.map(compileCondition); return (x) => p.some((f) => f(x)); }
  if ('not' in c) { const p = compileCondition(c.not); return (x) => !p(x); }
  if ('is' in c) { const k = c.is; return (x) => x[k] === true; }
  if ('phase' in c) { const ph = c.phase; return (x) => x.phase === ph; }
  if ('compare' in c) { const { fact: f, op, value } = c.compare; return (x) => cmp(fact(x, f), op, value); }
  if ('compareFacts' in c) { const { left, op, right } = c.compareFacts; return (x) => cmp(fact(x, left), op, fact(x, right)); }
  if ('recentDepths' in c) { const { count, op, value } = c.recentDepths; return (x) => x.recentRepDepthsDeg.length >= count && x.recentRepDepthsDeg.slice(-count).every((d) => cmp(d, op, value)); }
  return (x) => x.targetReps !== undefined && x.targetReps >= 2 && x.repsSoFar === Math.floor(x.targetReps / 2);
}
