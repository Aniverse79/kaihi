import test from "node:test";
import assert from "node:assert/strict";
import { arrange, blank, dimensions, validPlan } from "../src/lib/seating.ts";

function roster(n, pairs) {
  return Array.from({length:n}, (_, i) => ({
    id: i + 1, name: "Guest " + i, gender: i % 2 ? "female" : "male",
    pairId: i < 2 * pairs ? 2 * Math.floor(i / 2) + 1 : null,
  }));
}

test("capacity and fixed-table modes preserve every guest and all required pairs", () => {
  for (let n = 1; n <= 48; n++) {
    for (let k = 0; k <= Math.floor(n / 2); k += Math.max(1, Math.floor(n / 8))) {
      const people = roster(n,k);
      const pairs = Array.from({length:k}, (_,i) => [2*i+1, 2*i+2]);
      for (let size = 1; size <= 10; size++) {
        for (const byCount of [true,false]) {
          for (const together of [true,false]) {
            const plan = {...blank, together, byCount, size, pairs};
            const tables = arrange(people, plan);
            const impossible = byCount ? size > n - (together ? k : 0) : size === 1 && together && k > 0;
            if (impossible) {
              assert.equal(tables, null);
              continue;
            }
            assert.ok(tables);
            assert.ok(validPlan({...plan,tables},people.map(p => p.id)));
            for (const row of tables) {
              assert.ok(Math.abs(row.reduce((sum,id) => sum + (id % 2 ? 1 : -1),0)) <= 1);
            }
          }
        }
      }
    }
  }
});

test("odd capacities, unknown genders and manual moves", () => {
  const plan = {...blank, size:3, pairs:[[1,2],[3,4],[5,6]]};
  assert.deepEqual(dimensions(6,3,plan), {count:3,capacity:3});
  const people = roster(6,3).map(p => ({...p,gender:"unknown"}));
  const ids = people.map(p => p.id);
  assert.ok(validPlan({...plan,tables:arrange(people,plan)},ids));
  assert.ok(!validPlan({...plan,tables:[[1,3],[2,4],[5,6]]},ids));
  assert.ok(!validPlan({...plan,tables:[[1,2],[3,4],[5,5]]},ids));
  assert.ok(!validPlan({...plan,tables:[[1,2],[3,4],[5,7]]},ids));
  assert.ok(validPlan({...plan,together:false,tables:[[1,3,5],[2,4,6]]},ids));
  assert.equal(arrange(people,{...plan,size:0}),null);
  assert.equal(arrange([],plan),null);
});
