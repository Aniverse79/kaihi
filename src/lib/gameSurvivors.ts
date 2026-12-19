/**
 * Shared hand-off of "survivors" (winners / top N) between party mini-games.
 * Stored in sessionStorage per event, so the next game can start with only these people.
 */
const key = (eventId: string) => `kaihi-survivors-${eventId}`;

export function saveSurvivors(eventId: string, names: string[]) {
  try {
    window.sessionStorage.setItem(key(eventId), JSON.stringify(names));
  } catch {
    // ignore
  }
}

export function loadSurvivors(eventId: string): string[] | null {
  try {
    const raw = window.sessionStorage.getItem(key(eventId));
    if (!raw) return null;
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr.filter((x) => typeof x === "string") : null;
  } catch {
    return null;
  }
}

export function clearSurvivors(eventId: string) {
  try {
    window.sessionStorage.removeItem(key(eventId));
  } catch {
    // ignore
  }
}
