export type SeatGender = "male" | "female" | "unknown";
export interface Person {
  id: number;
  name: string;
  gender: SeatGender;
  pairId: number | null;
}
export interface Plan {
  size: number;
  byCount: boolean;
  together: boolean;
  balance: boolean;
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

export function arrange(people: Person[], plan: Plan): number[][] | null {
  const units = shuffle(groupPeople(people, plan.together));
  if (units.some(u => u.length > 2)) return null;
  const pairs = units.filter(u => u.length === 2);
  const dims = dimensions(people.length, pairs.length, plan);
  if (!dims) return null;
  const tables = Array.from({ length: dims.count }, () => ({ ids: [] as number[], diff: 0 }));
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
      if (size + unit.length > dims.capacity) continue;
      // Keep pairs spread evenly so single seats never block a later pair.
      const cost = size * (unit.length === 2 ? 100 : 3)
        + (plan.balance ? 2 * table.diff * change : 0) + Math.random();
      if (cost < score) { best = table; score = cost; }
    }
    if (!best) return null;
    best.ids.push(...unit.map(p => p.id));
    best.diff += change;
  }
  return shuffle(tables).map(t => t.ids);
}

export function validPlan(p: Plan, ids: number[]) {
  if (!p || !Array.isArray(p.tables) || !Array.isArray(p.pairs) ||
      !p.genders || typeof p.genders !== "object" || Array.isArray(p.genders) ||
      [p.balance,p.together,p.byCount].some(v => typeof v !== "boolean")) return false;
  const dims = dimensions(ids.length, p.pairs.length, p);
  if (!dims || p.tables.length !== dims.count) return false;
  const roster = new Set(ids);
  const seats = new Map<number, number>();
  for (const [i, table] of p.tables.entries()) {
    if (!Array.isArray(table) || table.length > dims.capacity) return false;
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
    String(Number(id)) === id && roster.has(Number(id)) && ["male","female","unknown"].includes(g));
}
