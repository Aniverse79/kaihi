import { NextResponse } from "next/server";
import { getEventDTO } from "@/lib/db";
import type { Locale, PaymentMethod, PaymentStatus } from "@/lib/types";

const HEADERS: Record<Locale, string[]> = {
  ja: ["名前", "会費", "ステータス", "支払い方法", "コメント", "報告日時", "確認日時"],
  ko: ["이름", "회비", "상태", "송금수단", "코멘트", "신고시각", "확인시각"],
  en: ["Name", "Amount", "Status", "Method", "Comment", "Reported At", "Confirmed At"],
};

const STATUS_LABELS: Record<Locale, Record<PaymentStatus, string>> = {
  ja: { unpaid: "未払い", reported: "送金完了（確認待ち）", confirmed: "確認完了" },
  ko: { unpaid: "미납", reported: "송금 완료 (확인대기)", confirmed: "확인 완료" },
  en: { unpaid: "Unpaid", reported: "Paid (Pending)", confirmed: "Confirmed" },
};

const METHOD_LABELS: Record<Locale, Record<PaymentMethod, string>> = {
  ja: { "": "", paypay: "PayPay", bank: "銀行振込", cash: "現金", other: "その他" },
  ko: { "": "", paypay: "PayPay", bank: "계좌이체", cash: "현금", other: "기타" },
  en: { "": "", paypay: "PayPay", bank: "Bank Transfer", cash: "Cash", other: "Other" },
};

function escapeCsv(value: string | number | null): string {
  const str = value === null ? "" : String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const event = await getEventDTO(id, false);
    if (!event) {
      return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
    }

    const url = new URL(request.url);
    const langParam = url.searchParams.get("lang");
    const lang: Locale =
      langParam === "ko" || langParam === "en" ? langParam : "ja";

    const rows: string[] = [];
    rows.push(HEADERS[lang].map(escapeCsv).join(","));

    for (const m of event.members) {
      rows.push(
        [
          m.name,
          m.amount,
          STATUS_LABELS[lang][m.status],
          METHOD_LABELS[lang][m.paymentMethod],
          m.comment,
          m.reportedAt ?? "",
          m.confirmedAt ?? "",
        ]
          .map(escapeCsv)
          .join(",")
      );
    }

    const csv = "\uFEFF" + rows.join("\r\n");
    const safeTitle = event.title
      .replace(/[\\/:*?"<>|]/g, "_")
      .slice(0, 40) || "kaihi";
    const filename = `kaihi-${safeTitle}-${event.id}.csv`;

    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="kaihi-${event.id}.csv"; filename*=UTF-8''${encodeURIComponent(filename)}`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    console.error("GET /api/events/[id]/csv error:", err);
    return NextResponse.json({ error: "SERVER_ERROR" }, { status: 500 });
  }
}
