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

export interface MemberDTO {
  id: number;
  eventId: string;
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
  description: string;
  theme: EventTheme;
  currency: CurrencyCode;
  defaultAmount: number;
  bankInfo: string;
  paypayInfo: string;
  paymentNote: string;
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
