import type { EventCoverId } from "./types";

export interface EventCoverMeta {
  id: EventCoverId;
  imageUrl: string | null;
  emoji: string;
}

export const EVENT_COVERS: Record<EventCoverId, EventCoverMeta> = {
  none: { id: "none", imageUrl: null, emoji: "✨" },
  bonenkai: {
    id: "bonenkai",
    imageUrl: "/event-covers/bonenkai.jpg",
    emoji: "🍻",
  },
  dinner: {
    id: "dinner",
    imageUrl: "/event-covers/dinner.jpg",
    emoji: "🍽️",
  },
  cafe: {
    id: "cafe",
    imageUrl: "/event-covers/cafe.jpg",
    emoji: "☕",
  },
  bbq: {
    id: "bbq",
    imageUrl: "/event-covers/bbq.jpg",
    emoji: "🏕️",
  },
  birthday: {
    id: "birthday",
    imageUrl: "/event-covers/birthday.jpg",
    emoji: "🎂",
  },
  trip: {
    id: "trip",
    imageUrl: "/event-covers/trip.jpg",
    emoji: "🚐",
  },
};

export const COVER_LIST: EventCoverId[] = [
  "none",
  "bonenkai",
  "dinner",
  "cafe",
  "bbq",
  "birthday",
  "trip",
];
