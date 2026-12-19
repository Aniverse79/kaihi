import test from "node:test";
import assert from "node:assert/strict";
import { movedGuests, floorGrid, moveSeats, rotateSeats, arrange, blank, dimensions, validPlan } from "../src/lib/seating.ts";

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

test("seat rotation preserves occupancy, moves exact counts, and respects fixed and linked pairs", () => {
  const tables = [[1,2,3,4,5],[6,7,8,9],[10,11,12,13,14],[15,16,17,18]];
  const pairs = [[1,2],[6,7],[10,11],[15,16]];
  const before = JSON.stringify(tables);
  for (const fixed of [true,false]) for (const together of [true,false]) {
    for (const random of [true,false]) for (let count=1; count <= (fixed?2:4); count++) {
      for (let attempt=0; attempt<50; attempt++) {
        const result = rotateSeats({...blank,tables,pairs,together},count,random,fixed);
        assert.ok(result);
        assert.equal(result.moves.length, count*tables.length);
        assert.deepEqual(result.tables.map(r=>r.length),tables.map(r=>r.length));
        assert.deepEqual(result.tables.flat().sort(),tables.flat().sort());
        for (const [i,row] of tables.entries()) {
          assert.equal(result.moves.filter(m=>m.from===i).length,count);
          assert.equal(row.filter(id=>!result.tables[i].includes(id)).length,count);
        }
        for (const {id,from,to} of result.moves) {
          assert.notEqual(from,to);
          assert.ok(tables[from].includes(id) && result.tables[to].includes(id));
          if (!random) assert.equal(to,(from+1)%tables.length);
          if (fixed) assert.ok(!pairs.flat().includes(id));
        }
        if (together) for (const [a,b] of pairs) {
          assert.ok(result.tables.some(row=>row.includes(a)&&row.includes(b)));
        }
        assert.equal(JSON.stringify(tables),before);
      }
    }
  }
});

test("infeasible rotations never partially move people", () => {
  const p = {...blank,tables:[[1,2],[3,4]],pairs:[[1,2]]};
  for (const count of [0,-1,1.5,3,NaN]) assert.equal(rotateSeats(p,count,true,false),null);
  assert.equal(rotateSeats(p,1,true,false),null);
  assert.equal(rotateSeats(p,2,true,true),null);
  assert.equal(rotateSeats({...p,tables:[[1,2]]},1,false,false),null);
  assert.ok(rotateSeats({...p,together:false},1,true,false));
});

test("move whole tables, combine groups and swap people without mutating the original plan", () => {
  const p = {...blank,tables:[[1,2,3],[4,5],[6,7,8]],pairs:[[1,2]]};
  const move = (a,b,cap=4) => moveSeats(p,cap,a,b);
  assert.deepEqual(move({table:0},{table:1}),[[4,5],[1,2,3],[6,7,8]]);
  assert.deepEqual(move({table:0},{table:1},5),[[],[4,5,1,2,3],[6,7,8]]);
  assert.deepEqual(move({table:0,person:3},{table:1}),[[1,2],[4,5,3],[6,7,8]]);
  assert.deepEqual(move({table:0,person:3},{table:2,person:7}),[[1,2,7],[4,5],[6,3,8]]);
  assert.deepEqual(move({table:0,person:2},{table:1}),[[3],[4,5,1,2],[6,7,8]]);
  assert.equal(move({table:0,person:1},{table:2}),null);
  assert.equal(move({table:0,person:3},{table:2},3),null);
  assert.deepEqual(move({table:2,person:6},{table:2,person:8}),[[1,2,3],[4,5],[8,7,6]]);
  assert.deepEqual(p.tables,[[1,2,3],[4,5],[6,7,8]]);
});

test("custom limits stay attached to table numbers through moves and shuffles", () => {
  const p = {...blank,size:4,tables:[[1,2,3,4],[5,6,7,8],[9,10,11,12]],capacities:[5,4,4]};
  const guests=roster(12,0);
  const ids=guests.map(g=>g.id);
  const tables=moveSeats(p,4,{table:1,person:5},{table:0});
  assert.deepEqual(tables[0],[1,2,3,4,5]);
  assert.ok(validPlan({...p,tables},ids));
  assert.equal(moveSeats({...p,tables},4,{table:0},{table:2}),null);
  assert.equal(moveSeats({...p,tables},4,{table:1,person:6},{table:0}),null);
  for (const capacities of [[4,4,4],[5,4],[5,4,-1],[5,4,4.2],[5,4,10000],null]) {
    assert.equal(validPlan({...p,tables,capacities},ids),false);
  }
  for(let i=0;i<50;i++){
    const plan={...p,capacities:[5,3,4]};
    assert.ok(validPlan({...plan,tables:arrange(guests,plan)},ids));
  }
});

test("15 tables fit the selected row count or tables per row in numerical order", () => {
  for (const [count,expected] of [[3,[5,5,5]], [4,[4,4,4,3]], [5,[3,3,3,3,3]], [6,[3,3,3,2,2,2]]]) {
    const grid=floorGrid(15,{axis:"rows",count});
    assert.equal(grid.rows,count);
    assert.deepEqual(expected.flatMap((n,i)=>Array.from({length:n},(_,j)=>({gridRow:i+1,gridColumn:j+1}))),grid.positions);
  }
  assert.equal(floorGrid(15,{axis:"columns",count:3}).rows,5);
  const p={...blank,tables:[[1,2,3]]};
  assert.ok(validPlan({...p,layout:{axis:"rows",count:1}},[1,2,3]));
  for (const layout of [null,{}, {axis:"rows",count:0},{axis:"rows",count:1.5},{axis:"bogus",count:1}])
    assert.equal(validPlan({...p,layout},[1,2,3]),false);
});

test("highlight only people who switched tables, never their stationary neighbors",()=>{
  const original=[[1,2,3],[4,5,6],[7,8,9]];
  assert.deepEqual([...movedGuests(original,[[2,3,9],[5,6,1],[8,7,4]])],[1,4,9]);
  assert.equal(movedGuests(original,original).size,0);
  assert.equal(movedGuests(null,original).size,0);
});

test("exclude organizers from seating while validating against the whole event roster",()=>{
  const guests=roster(9,2);
  const ids=guests.map(g=>g.id);
  const plan={...blank,size:4,excluded:[9],clusterPairs:true,pairs:[[1,2],[3,4]],genders:{9:"male"}};
  const tables=arrange(guests,plan);
  assert.equal(tables.length,2);
  assert.ok(tables.some(row=>[1,2,3,4].every(id=>row.includes(id))));
  assert.ok(validPlan({...plan,tables},ids));
  assert.ok(!tables.flat().includes(9));
  for (const excluded of [[],[9,9],[10],[1],[9,10],null]) {
    assert.ok(!validPlan({...plan,tables,excluded},ids));
  }
  assert.ok(!validPlan({...plan,tables,pairs:[[1,9]]},ids));
});

test("a second couple can join a full table by moving two singles together",()=>{
  const p={...blank,size:4,pairs:[[1,2],[5,6]],tables:[[1,2,3,4],[5,6,7,8]]};
  for(const person of [undefined,7,8]) {
    const tables=moveSeats(p,4,{table:0,person:1},{table:1,person});
    assert.ok(validPlan({...p,tables},p.tables.flat()));
    assert.deepEqual(tables[1].slice().sort(),[1,2,5,6]);
    assert.deepEqual(tables[0].slice().sort(),[3,4,7,8]);
  }
  const next=moveSeats({...p,tables:[[1,2,3,4],[5,6,7]]},4,{table:0,person:1},{table:1});
  assert.deepEqual(next[1],[5,6,1,2]);
});
