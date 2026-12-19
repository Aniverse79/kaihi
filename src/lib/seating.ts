export type SeatGender = "male" | "female" | "unknown";
export interface Person {
  id: number;
  name: string;
  gender: SeatGender;
  pairId: number | null;
}
export interface Plan {
  excluded?: number[];
  clusterPairs?: boolean;
  layout?: FloorLayout;
  size: number;
  byCount: boolean;
  together: boolean;
  balance: boolean;
  capacities?: number[];
  tables: number[][];
  pairs: number[][];
  genders: Record<number, SeatGender>;
}
export const blank: Plan = {
  size: 8, byCount: false, together: true, balance: true, tables: [], pairs: [], genders: {}
};

export function dimensions(n: number, pairs: number, p: Plan) {
  if (!Number.isSafeInteger(p.size) || p.size < 1 || p.size > 9999 || !n) return null;
  const k = p.together ? pairs : 0;
  if (p.byCount) {
    if (p.size > n - k) return null;
    return { count: p.size, capacity: Math.max(Math.ceil(n / p.size), 2 * Math.ceil(k / p.size)) };
  }
  if (p.size === 1 && k) return null;
  return {
    count: Math.max(Math.ceil(n / p.size), k ? Math.ceil(k / Math.floor(p.size / 2)) : 0),
    capacity: p.size
  };
}

function shuffle<T>(items: T[]) {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function groupPeople(people: Person[], together: boolean) {
  const groups = new Map<number, Person[]>();
  for (const person of people) {
    const key = together && person.pairId !== null ? -person.pairId : person.id;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(person);
  }
  return [...groups.values()];
}

const delta = (p: Person) => p.gender === "male" ? 1 : p.gender === "female" ? -1 : 0;

function validCapacities(plan: Plan, count: number) {
  const limits = plan.capacities;
  return limits === undefined || (Array.isArray(limits) && limits.length === count &&
    limits.every(n => Number.isSafeInteger(n) && n >= 1 && n <= 9999));
}

export function arrange(people: Person[], plan: Plan): number[][] | null {
  const excluded = new Set(plan.excluded);
  people = people.filter(p => !excluded.has(p.id));
  const units = shuffle(groupPeople(people, plan.together));
  if (units.some(u => u.length > 2)) return null;
  const pairs = units.filter(u => u.length === 2);
  const dims = dimensions(people.length, pairs.length, plan);
  if (!dims || !validCapacities(plan,dims.count)) return null;
  const tables = Array.from({ length: dims.count }, (_,i) => ({ limit: plan.capacities?.[i] ?? dims.capacity, ids: [] as number[], diff: 0 }));
  const singles = units.filter(u => u.length === 1).flat();
  // Place same-gender pairs before neutral pairs so opposite groups can cancel out.
  if (plan.balance) {
    const weight = (group: Person[]) => Math.abs(group.reduce((sum,p) => sum + delta(p), 0));
    pairs.sort((a,b) => weight(b) - weight(a));
  }
  const order = [...pairs];
  if (plan.balance) {
    const men = singles.filter(p => p.gender === "male");
    const women = singles.filter(p => p.gender === "female");
    const first = Math.random() < .5 ? men : women;
    const second = first === men ? women : men;
    for (let i = 0; i < Math.max(first.length, second.length); i++) {
      if (first[i]) order.push([first[i]]);
      if (second[i]) order.push([second[i]]);
    }
    for (const p of singles) if (p.gender === "unknown") order.push([p]);
  } else {
    for (const p of singles) order.push([p]);
  }
  for (const unit of order) {
    const change = unit.reduce((s, p) => s + delta(p), 0);
    let best: typeof tables[number] | undefined;
    let score = Infinity;
    for (const table of tables) {
      const size = table.ids.length;
      if (size + unit.length > table.limit) continue;
      // Keep pairs spread evenly so single seats never block a later pair.
      const cluster = plan.clusterPairs && unit.length === 2;
      const cost = cluster ? -size * 100 - table.limit + Math.random() : size * (unit.length === 2 ? 100 : 3)
        + (plan.balance ? 2 * table.diff * change : 0) + Math.random();
      if (cost < score) { best = table; score = cost; }
    }
    if (!best) return null;
    best.ids.push(...unit.map(p => p.id));
    best.diff += change;
  }
  return (plan.capacities ? tables : shuffle(tables)).map(t => t.ids);
}

export function validPlan(p: Plan, ids: number[]) {
  if (!p || !Array.isArray(p.tables) || !Array.isArray(p.pairs) ||
      !p.genders || typeof p.genders !== "object" || Array.isArray(p.genders) ||
      [p.balance,p.together,p.byCount].some(v => typeof v !== "boolean")) return false;
  if (p.layout !== undefined && (!p.layout || !["rows","columns"].includes(p.layout.axis) ||
      !Number.isSafeInteger(p.layout.count) || p.layout.count<1 || p.layout.count>9999)) return false;
  if (p.clusterPairs !== undefined && typeof p.clusterPairs !== "boolean") return false;
  if (p.excluded !== undefined && !Array.isArray(p.excluded)) return false;
  const all = new Set(ids);
  const excluded = new Set(p.excluded);
  if (excluded.size !== (p.excluded?.length ?? 0) || p.excluded?.some(id => !all.has(id))) return false;
  ids = ids.filter(id => !excluded.has(id));
  const dims = dimensions(ids.length, p.pairs.length, p);
  if (!dims || p.tables.length !== dims.count || !validCapacities(p,dims.count)) return false;
  const roster = new Set(ids);
  const seats = new Map<number, number>();
  for (const [i, table] of p.tables.entries()) {
    if (!Array.isArray(table) || table.length > (p.capacities?.[i] ?? dims.capacity)) return false;
    for (const id of table) {
      if (!roster.has(id) || seats.has(id)) return false;
      seats.set(id, i);
    }
  }
  const paired = new Set<number>();
  for (const pair of p.pairs) {
    if (!Array.isArray(pair) || pair.length !== 2) return false;
    for (const id of pair) {
      if (!roster.has(id) || paired.has(id)) return false;
      paired.add(id);
    }
    if (p.together && seats.get(pair[0]) !== seats.get(pair[1])) return false;
  }
  return seats.size === ids.length && Object.entries(p.genders).every(([id,g]) =>
    String(Number(id)) === id && all.has(Number(id)) && ["male","female","unknown"].includes(g));
}

export interface SeatMove { id: number; from: number; to: number }

export function rotateSeats(plan: Plan, count: number, random: boolean, fixed: boolean) {
  const n = plan.tables.length;
  if (n < 2 || !Number.isSafeInteger(count) || count < 1) return null;
  const partners = new Map<number, number>();
  for (const [a,b] of plan.pairs) {
    partners.set(a,b);
    partners.set(b,a);
  }
  const order = plan.tables.map((_,i) => i);
  const cycle = random ? shuffle(order) : order;
  const groups: { ids: number[]; from: number; to: number }[] = [];
  for (const [index,from] of cycle.entries()) {
    const row = plan.tables[from];
    const singles: number[] = [];
    const doubles: number[][] = [];
    for (const id of row) {
      const partner = partners.get(id);
      if (partner === undefined) singles.push(id);
      else if (!fixed) {
        if (!plan.together) singles.push(id);
        else if (id < partner) doubles.push([id,partner]);
      }
    }
    // Choose a feasible number of whole pairs without repeated random draws.
    const min = Math.max(0, Math.ceil((count - singles.length) / 2));
    const max = Math.min(doubles.length, Math.floor(count / 2));
    if (min > max) return null;
    const k = min + Math.floor(Math.random() * (max - min + 1));
    const chosen = [...shuffle(doubles).slice(0,k),
      ...shuffle(singles).slice(0,count - 2*k).map(id => [id])];
    const to = cycle[(index + 1) % n];
    for (const ids of chosen) groups.push({ids,from,to});
  }
  // A cycle guarantees a valid starting assignment. Mix equal-size groups
  // without changing table occupancy or returning anyone to their source.
  if (random) {
    for (const width of [1,2]) {
      const pool = groups.filter(g => g.ids.length === width);
      const buckets = cycle.map(from => pool.filter(g => g.from === from));
      const layers = Math.min(...buckets.map(bucket => bucket.length));
      for (let layer = 0; layer < layers; layer++) {
        const offset = 1 + Math.floor(Math.random() * (n-1));
        buckets.forEach((bucket,i) => { bucket[layer].to = cycle[(i+offset)%n]; });
      }
      for (let i = 0; i < pool.length * 6; i++) {
        const a = pool[i % pool.length];
        const b = pool[Math.floor(Math.random() * pool.length)];
        if (a.from !== b.to && b.from !== a.to) [a.to,b.to] = [b.to,a.to];
      }
    }
  }
  const moves: SeatMove[] = groups.flatMap(g => g.ids.map(id => ({id,from:g.from,to:g.to})));
  const leaving = new Set(moves.map(m => m.id));
  const tables = plan.tables.map(row => row.filter(id => !leaving.has(id)));
  for (const {id,to} of moves) tables[to].push(id);
  return {tables, moves: moves.sort((a,b) => a.from - b.from)};
}

export type SeatTarget = { table: number; person?: number };

export function moveSeats(plan: Plan, capacity: number, source: SeatTarget, dest: SeatTarget) {
  const { tables, pairs, together } = plan;
  const a = tables[source.table], b = tables[dest.table];
  if (!a || !b || !a.length || capacity < 1) return null;
  const unit = (id:number) => (together && pairs.find(pair => pair.includes(id))) || [id];
  const sourceLimit = plan.capacities?.[source.table] ?? capacity;
  const targetLimit = plan.capacities?.[dest.table] ?? capacity;
  const moving = source.person === undefined ? a : unit(source.person);
  if (!moving.every(id => a.includes(id))) return null;
  const next = tables.slice();
  if (source.person === undefined) {
    if (a === b) return null;
    const exchange = a.length + b.length > targetLimit;
    if (exchange && (a.length > targetLimit || b.length > sourceLimit)) return null;
    next[source.table] = exchange ? b : [];
    next[dest.table] = exchange ? a : [...b, ...a];
    return next;
  }
  const receiving = dest.person === undefined ? [] : unit(dest.person);
  if (!receiving.every(id => b.includes(id))) return null;
  if (a === b) {
    if (!receiving.length || moving.some(id => receiving.includes(id))) return null;
    const swap = (id:number) => moving.includes(id) ? (id === moving[0] ? receiving : [])
      : receiving.includes(id) ? (id === receiving[0] ? moving : []) : [id];
    next[source.table] = a.flatMap(swap);
    return next;
  }
  // A linked pair can trade places with two unpaired guests, keeping the other pair intact.
  if (moving.length === 2 && receiving.length < 2 && b.length+2-receiving.length > targetLimit) {
    const keepPair = b.some(id => unit(id).length === 2);
    if (dest.person !== undefined || keepPair) {
      const needed = b.length+2-targetLimit-receiving.length;
      const singles = b.filter(id => unit(id).length === 1 && !receiving.includes(id));
      receiving.push(...singles.slice(0,needed));
    }
  }
  const replace = (row:number[], remove:number[], add:number[]) => {
    if (!remove.length) return [...row,...add];
    return row.flatMap(id => id === remove[0] ? add : remove.includes(id) ? [] : [id]);
  };
  next[source.table] = replace(a,moving,receiving);
  next[dest.table] = replace(b,receiving,moving);
  return next[source.table].length <= sourceLimit && next[dest.table].length <= targetLimit ? next : null;
}

export type FloorLayout = { axis: "rows" | "columns"; count: number };

export function floorGrid(total: number, layout: FloorLayout) {
  const count = Math.max(1, Math.min(total,layout.count));
  const rows = layout.axis === "rows" ? count : Math.ceil(total/count);
  const columns = layout.axis === "columns" ? count : Math.ceil(total/count);
  const positions: {gridRow:number; gridColumn:number}[] = [];
  for (let row=0; row<rows; row++) {
    const width = layout.axis === "columns" ? Math.min(columns,total-positions.length)
      : Math.floor(total/rows) + (row < total%rows ? 1 : 0);
    for (let col=0; col<width; col++) positions.push({gridRow:row+1,gridColumn:col+1});
  }
  return {rows, columns, positions};
}

export function movedGuests(previous: number[][] | null, current: number[][]) {
  const changed = new Set<number>();
  if (!previous) return changed;
  const now = new Map(current.flatMap((row,i) => row.map(id => [id,i] as const)));
  previous.forEach((row,i) => {
    for (const id of row) if (now.has(id) && now.get(id)!==i) changed.add(id);
  });
  return changed;
}
