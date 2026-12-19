"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useI18n } from "./I18nProvider";
import { displayGameName } from "@/lib/gameNames";
import { saveSurvivors } from "@/lib/gameSurvivors";
import type { EventDTO } from "@/lib/types";

const labels = {
  ko: { wheel: "원판 룰렛", race: "달리기", share: "당첨자 공유", copy: "명단 복사", copied: "명단을 복사했습니다", failed: "아래 명단을 선택해 복사하세요", next: "다음 게임", go: "명단 보내기", partial: "다음 게임에는 이벤트 등록 참가자만 전달됩니다", slot: "스톱 슬롯", ladder: "사다리 타기", roulette: "마블 룰렛", all: "FREE FOR ALL" },
  ja: { wheel: "名前ルーレット", race: "かけっこ", share: "当選者を共有", copy: "名簿をコピー", copied: "名簿をコピーしました", failed: "下の名簿を選択してコピーしてください", next: "次のゲーム", go: "名簿を引き継ぐ", partial: "イベント登録者のみ次のゲームに引き継がれます", slot: "ストップスロット", ladder: "あみだくじ", roulette: "マーブルルーレット", all: "FREE FOR ALL" },
  en: { wheel: "Name Wheel", race: "Sprint", share: "Share winners", copy: "Copy names", copied: "List copied", failed: "Select and copy the list below", next: "Next game", go: "Send players", partial: "Only registered attendees can advance", slot: "Stop Slot", ladder: "Ladder Draw", roulette: "Marble Roulette", all: "FREE FOR ALL" },
};
const paths = { wheel: "wheel?", race: "race?", slot: "slot?", ladder: "ladder?", roulette: "roulette?", all: "roulette?mode=all&" } as const;
type Game = keyof typeof paths;

export function GameResultActions({ event, game, winners, advancing = winners }: {
  event: EventDTO;
  game: Game;
  winners: string[];
  advancing?: string[];
}) {
  const { locale } = useI18n();
  const t = labels[locale];
  const router = useRouter();
  const options = (Object.keys(paths) as Game[]).filter(option => option !== game);
  const [next, setNext] = useState(options[0]);
  const [status, setStatus] = useState("");
  const [manual, setManual] = useState(false);
  const registered = new Set(event.members.map(member => member.name));
  const valid = [...new Set(advancing.filter(name => registered.has(name)))];
  const text = [event.title, t.share, ...winners.map((name, i) => (i + 1) + ". " + displayGameName(name))].join("\n");

  async function share(copy = false) {
    setStatus("");
    try {
      if (!copy && navigator.share) {
        await navigator.share({ title: event.title, text });
      } else {
        await navigator.clipboard.writeText(text);
        setStatus(t.copied);
      }
      setManual(false);
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") return;
      setStatus(t.failed);
      setManual(true);
    }
  }

  return (
    <div className="mt-3 w-full min-w-0 space-y-2 rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-white p-4 text-sm text-slate-900">
      <div className="max-h-28 overflow-auto break-all text-left font-bold text-indigo-900">🏆 {winners.map(displayGameName).join(" · ")}</div>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => void share()} className="rounded-lg bg-indigo-700 px-3 py-2 font-bold text-white">{t.share}</button>
        <button type="button" onClick={() => void share(true)} className="rounded-lg border px-3 py-2 font-bold">{t.copy}</button>
      </div>
      <p role="status" className="text-xs">{status}</p>
      {manual && <textarea readOnly value={text} aria-label={t.share} className="w-full rounded-lg border p-2" />}
      <div className="flex flex-wrap items-end gap-2">
        <label className="grid gap-1 text-xs font-bold">{t.next}
          <select value={next} onChange={e => setNext(e.target.value as Game)} className="rounded-lg border bg-white p-2 text-sm">
            {options.map(option => <option key={option} value={option}>{t[option]}</option>)}
          </select>
        </label>
        <button type="button" disabled={!valid.length} className="rounded-lg bg-slate-900 px-3 py-2 font-bold text-white disabled:opacity-50" onClick={() => {
          saveSurvivors(event.id, valid);
          router.push("/e/" + event.id + "/" + paths[next] + "from=survivors");
        }}>{t.go} ({valid.length})</button>
      </div>
      {advancing.some(name => !registered.has(name)) && <p className="text-xs text-slate-600">{t.partial}</p>}
    </div>
  );
}
