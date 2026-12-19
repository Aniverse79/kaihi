export type Gender = "" | "male" | "female";
export function parseGender(value: unknown): Gender {
  return value === "male" || value === "female" ? value : "";
}

export type Locale = "ja" | "ko" | "en";

export type CurrencyCode = "JPY" | "KRW" | "USD";

export type PaymentStatus = "unpaid" | "reported" | "confirmed";

export type PaymentMethod = "" | "paypay" | "bank" | "cash" | "other";

export type EventTheme =
  | "default"
  | "sakura"
  | "ocean"
  | "sunset"
  | "lavender"
  | "sparkle";

export type EventCoverId =
  | "none"
  | "bonenkai"
  | "dinner"
  | "cafe"
  | "bbq"
  | "birthday"
  | "trip";

export type EventSectionKey =
  | "register"
  | "payment"
  | "members"
  | "progress"
  | "line"
  | "game";

export const DEFAULT_SECTION_ORDER: EventSectionKey[] = [
  "register",
  "payment",
  "members",
  "progress",
  "line",
  "game",
];

export interface MemberDTO {
  id: number;
  eventId: string;
  attended?: boolean;
  gender?: Gender;
  name: string;
  amount: number;
  status: PaymentStatus;
  paymentMethod: PaymentMethod;
  comment: string;
  reportedAt: string | null;
  confirmedAt: string | null;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface EventSummary {
  totalAmount: number;
  confirmedAmount: number;
  reportedAmount: number;
  unpaidAmount: number;
  totalCount: number;
  confirmedCount: number;
  reportedCount: number;
  unpaidCount: number;
}

export interface EventDTO {
  id: string;
  title: string;
  eventDate: string;
  eventTime: string;
  location: string;
  locationUrl: string;
  description: string;
  theme: EventTheme;
  coverIcon: EventCoverId;
  customCover: string;
  allowSelfCheckIn: boolean;
  collectGender: boolean;
  hideAmounts: boolean;
  sectionOrder: EventSectionKey[];
  currency: CurrencyCode;
  defaultAmount: number;
  bankInfo: string;
  paypayInfo: string;
  paymentNote: string;
  lineUrl: string;
  lineNote: string;
  createdAt: string;
  updatedAt: string;
  isOrganizer: boolean;
  members: MemberDTO[];
  summary: EventSummary;
}

export interface RecentEventItem {
  id: string;
  title: string;
  eventDate: string;
  currency: CurrencyCode;
  visitedAt: string;
  isCreator?: boolean;
}
