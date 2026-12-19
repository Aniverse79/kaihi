import Link from "next/link";
import { ArrowUpRight, Dices, Flag, Gamepad2, LayoutGrid, ListTree, Timer, Disc3 } from "lucide-react";
import { useI18n } from "./I18nProvider";
import { seatLabels } from "@/lib/seatLabels";
import { SLOT_DICTIONARIES } from "@/lib/slotI18n";

import { ladderLabels } from "./LadderDraw";

export function EventTools({ id, admin }: { id: string; admin: boolean }) {
  const { locale, t } = useI18n();
  const s = seatLabels(locale);
  const slot = SLOT_DICTIONARIES[locale];
  const tools = [
    { category: "ops", path: "seating", title: s.seating, description: s.intro,
      icon: LayoutGrid, tone: "bg-teal-100 text-teal-800" },
    { category: "games", path: "roulette", title: t.gameCardTitle, description: t.gameCardButton,
      icon: Dices, tone: "bg-violet-100 text-violet-700" },
    { category: "games", path: "wheel", title: {ko:"원판 룰렛",ja:"名前ルーレット",en:"Name Wheel"}[locale],
      description: {ko:"이름 원판을 돌려 한 명씩 추첨",ja:"名前の入ったルーレットで一人ずつ抽選",en:"Spin to pick one player at a time"}[locale],
      icon: Disc3, tone: "bg-amber-100 text-amber-800" },
    { category: "games", path: "slot", title: slot.cardTitle, description: slot.cardDesc,
      icon: Gamepad2, tone: "bg-rose-100 text-rose-700" },
    { category: "games", path: "ladder", title: ladderLabels[locale].title, description: ladderLabels[locale].desc,
      icon: ListTree, tone: "bg-sky-100 text-sky-700" },
    { category: "games", path: "race", title: {ko:"달리기",ja:"かけっこ",en:"Sprint"}[locale],
      description: {ko:"전원 동시 출발 · 실시간 순위",ja:"一斉スタート・リアルタイム順位",en:"Mass start · Live standings"}[locale],
      icon: Timer, tone: "bg-emerald-100 text-emerald-800" },
    { category: "games", path: "roulette?mode=all", title: "FREE FOR ALL", description: s.race,
      icon: Flag, tone: "bg-orange-100 text-orange-700" },
  ] as const;
  return (["ops", "games"] as const).filter(category => admin || category !== "ops").map(category => (
    <div key={category} className="mt-5">
      <h3 className="mb-2 text-xs font-bold text-slate-600">{s[category]}</h3>
      <div className="grid gap-3 min-[480px]:grid-cols-2 md:grid-cols-3">
        {tools.filter(tool => tool.category === category).map(({ path, title, description, icon: Icon, tone }) => (
          <Link prefetch={false} key={path} href={`/e/${id}/${path}`} className="group min-w-0 rounded-2xl border border-slate-200 bg-gradient-to-br from-white to-slate-50 p-4 shadow-sm transition hover:-translate-y-1 hover:border-indigo-300 hover:shadow-lg">
            <div className="mb-3 flex items-start justify-between">
              <span className={`rounded-2xl p-3 shadow-sm transition-transform group-hover:rotate-6 ${tone}`}><Icon size={19} /></span>
              <ArrowUpRight size={16} className="text-slate-400 group-hover:text-indigo-600" />
            </div>
            <strong className="block text-base font-black text-slate-900">{title}</strong>
            <p className="mt-1 text-xs leading-5 text-slate-500">{description}</p>
          </Link>
        ))}
      </div>
    </div>
  ));
}
