import type { RecentEventItem } from "./types";

const RECENT_KEY = "kaihi_recent_events_v1";
const MAX_ITEMS = 8;

export function loadRecentEvents(): RecentEventItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(RECENT_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.slice(0, MAX_ITEMS);
  } catch {
    return [];
  }
}

export function saveRecentEvent(item: RecentEventItem): void {
  if (typeof window === "undefined") return;
  try {
    const existing = loadRecentEvents().filter((e) => e.id !== item.id);
    const next = [item, ...existing].slice(0, MAX_ITEMS);
    window.localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
}

export function removeRecentEvent(id: string): RecentEventItem[] {
  if (typeof window === "undefined") return [];
  try {
    const next = loadRecentEvents().filter((e) => e.id !== id);
    window.localStorage.setItem(RECENT_KEY, JSON.stringify(next));
    return next;
  } catch {
    return [];
  }
}
