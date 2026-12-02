/**
 * Editable starter code for the Acoustic Bug Hunts. These are source strings
 * that are really traced; no canned trace trees. (Wave 0 subset: Hunt 1 A/B and
 * Hunt 2. Hunt 3 uses a real .cpuprofile in Wave 1.)
 */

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
