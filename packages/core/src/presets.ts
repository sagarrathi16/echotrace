
/**
 * Editable starter code and real profile data for the 3 Acoustic Bug Hunts (REQ-01.4). Code hunts are
 * source strings that are really traced; Hunt 3 is a real V8 `.cpuprofile`. There are no canned trace
 * trees anywhere in this module.
 */

import { HUNT3_CPUPROFILE_JSON } from './hunt3-cpuprofile.js';

export { HUNT3_CPUPROFILE_JSON };

/** Hunt 1, Run A: N+1 cart lookup (a linear scan per cart item). */
export const HUNT1_RUN_A_SOURCE = `const products = [];
for (let i = 0; i < 6; i++) products.push({ id: i, price: i + 1 });

function findProduct(id) {
  for (const p of products) {
    if (p.id === id) return p;
  }
  return null;
}

function priceCart(ids) {
  let total = 0;
  for (const id of ids) {
    total += findProduct(id).price;
  }
  return total;
}

priceCart([0, 1, 2, 3, 4, 5]);
`;

/** Hunt 1, Run B: patched with a Map index. */
export const HUNT1_RUN_B_SOURCE = `const products = [];
for (let i = 0; i < 6; i++) products.push({ id: i, price: i + 1 });
const index = new Map(products.map((p) => [p.id, p]));

function findProduct(id) {
  return index.get(id) ?? null;
}

function priceCart(ids) {
  let total = 0;
  for (const id of ids) {
    total += findProduct(id).price;
  }
  return total;
}

priceCart([0, 1, 2, 3, 4, 5]);
`;

/** Hunt 2: Python infinite spiral, halted by the sys.settrace step guard. */
export const HUNT2_PYTHON_SPIRAL_SOURCE = `def loop(n):
    return loop(n + 1)

loop(0)
`;

/** Healthy TypeScript sample (annotations only, no leading type-only declarations). */
export const TS_HEALTHY_SOURCE = `function add(a: number, b: number): number {
  return a + b;
}

function total(values: number[]): number {
  let sum: number = 0;
  for (const v of values) sum = add(sum, v);
  return sum;
}

total([1, 2, 3]);
`;

export type HuntLanguage = 'javascript' | 'typescript' | 'python' | 'cpuprofile';

export interface AcousticBugHunt {
  id: 'hunt1' | 'hunt2' | 'hunt3';
  number: 1 | 2 | 3;
  title: string;
  /** `code` hunts are traced live; `profile` hunts are parsed from real profile data. */
  kind: 'code' | 'profile';
  language: HuntLanguage;
  /** Editable source (Run A for Hunt 1) or the raw `.cpuprofile` JSON for Hunt 3. */
  source: string;
  /** Hunt 1 only: the patched Map-lookup source played as Run B. */
  patchedSource?: string;
  /** One-sentence brief shown next to the hunt picker. */
  brief: string;
}

/** The 3 Acoustic Bug Hunts (REQ-01.4), in display order. */
export const ACOUSTIC_BUG_HUNTS: readonly AcousticBugHunt[] = Object.freeze([
  {
    id: 'hunt1',
    number: 1,
    title: 'JS N+1 cart lookup: blindfold Run A vs. patched Map Run B',
    kind: 'code',
    language: 'javascript',
    source: HUNT1_RUN_A_SOURCE,
    patchedSource: HUNT1_RUN_B_SOURCE,
    brief: 'findProduct scans the whole catalogue once per cart item. Listen for the sawtooth stutter, then play the Map fix.',
  },
  {
    id: 'hunt2',
    number: 2,
    title: 'Python sys.settrace infinite spiral',
    kind: 'code',
    language: 'python',
    source: HUNT2_PYTHON_SPIRAL_SOURCE,
    brief: 'Unbounded recursion climbs the scale until the circuit breaker halts it with a descending chime.',
  },
  {
    id: 'hunt3',
    number: 3,
    title: 'Real V8 .cpuprofile: slow checkout trace',
    kind: 'profile',
    language: 'cpuprofile',
    source: HUNT3_CPUPROFILE_JSON,
    brief: 'A recorded node --cpu-prof run. The dominant frame becomes the hotspot you can hear.',
  },
]);
