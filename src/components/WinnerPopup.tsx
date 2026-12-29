"use client";

import { useEffect, useRef, type ComponentProps } from "react";
import { Crown, X } from "lucide-react";
import { WinnerToggle, type ExclusionState } from "./WinnerSettings";
import { GameResultActions } from "./GameResultActions";
import { useI18n } from "./I18nProvider";
import { displayGameName } from "@/lib/gameNames";

const words = {
  ko: ["당첨자 발표!", "결과 다시 보기", "닫기", "다시 하기", "다음 조", "최종 순위"],
  ja: ["当選者発表！", "結果を見る", "閉じる", "もう一度", "次の組", "最終順位"],
  en: ["Winners!", "View results", "Close", "Play again", "Next group", "Final standings"]
};

export function Fireworks() {
  const layer = useRef<HTMLDivElement>(null);
  useEffect(()=>{
    const host = layer.current;
    if (!host || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const colors = ["#fbbf24","#f472b6","#22d3ee","#a78bfa","#34d399","#fff"];
    const particles: HTMLElement[] = [];
    for (const [x,y,delay] of [[16,32,0],[84,28,150],[49,16,370],[23,65,590],[77,61,740]]) {
      for (let i=0;i<32;i++) {
        const piece = document.createElement("i");
        const angle = Math.PI*2*i/32;
        const radius = 70 + Math.random()*145;
        const dx = Math.cos(angle)*radius;
        const dy = Math.sin(angle)*radius;
        piece.style.cssText = "position:absolute;width:5px;height:11px;border-radius:2px;left:"+x+"%;top:"+y+"%;background:"+colors[i%colors.length];
        host.appendChild(piece);
        particles.push(piece);
        const animation = piece.animate([
          {transform:"scale(.2)",opacity:0},
          {transform:"translate("+dx*.75+"px,"+dy*.75+"px) rotate(180deg)",opacity:1,offset:.28},
          {transform:"translate("+dx+"px,"+(dy+115)+"px) rotate(600deg)",opacity:0}
        ],{duration:1000+Math.random()*500,delay,fill:"both",easing:"ease-out"});
        animation.onfinish = ()=>piece.remove();
      }
    }
    return ()=>particles.forEach(piece=>piece.remove());
  },[]);
  return <div ref={layer} aria-hidden className="pointer-events-none absolute inset-0 z-50 overflow-hidden"/>;
}

type Props = ComponentProps<typeof GameResultActions> & {
  history: ExclusionState;
  standings?: string[];
  replay?: ()=>void;
  nextGroup?: boolean;
};

export function WinnerPopup({history, standings, replay, nextGroup, ...actions}:Props) {
  const {locale} = useI18n();
  const t = words[locale];
  const dialog = useRef<HTMLDialogElement>(null);
  const featured = actions.game==="wheel" ? actions.winners.slice(-1) : actions.winners;
  useEffect(()=>{
    const node = dialog.current!;
    node.showModal();
    return ()=>node.close();
  },[]);
  return <>
    <button type="button" onClick={()=>dialog.current?.showModal()} className="rounded-xl bg-indigo-600 px-4 py-3 text-sm font-bold text-white">🏆 {t[1]}</button>
    <dialog ref={dialog} aria-label={t[0]} className="fixed inset-0 m-auto max-h-none h-dvh w-screen max-w-none overflow-hidden bg-transparent p-0 backdrop:bg-slate-950/80 backdrop:backdrop-blur-sm">
      <Fireworks/>
      <div className="grid h-full place-items-center p-3">
        <section className="winner-sheet relative max-h-[92dvh] w-full min-w-0 max-w-lg overflow-y-auto overscroll-contain rounded-3xl border border-amber-200 bg-white p-4 text-center text-slate-900 shadow-2xl sm:p-6">
          <button type="button" aria-label={t[2]} onClick={()=>dialog.current?.close()} className="absolute right-3 top-3 rounded-full bg-slate-100 p-2"><X size={18}/></button>
          <Crown className="mx-auto rounded-2xl bg-amber-100 p-3 text-amber-600" size={56}/>
          <h2 className="mt-3 text-sm font-black text-indigo-600">{t[0]}</h2>
          <div className="my-3 flex max-h-36 flex-wrap justify-center gap-2 overflow-y-auto">
            {featured.map((name,i)=><strong key={i} className="max-w-full break-all rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2 text-2xl"><span className="mr-2 inline-block size-3 rounded-full bg-emerald-500"/>{displayGameName(name)}</strong>)}
          </div>
          {standings && <div className="rounded-2xl bg-slate-50 p-3 text-left text-sm">
            <h3 className="mb-2 text-xs font-bold text-slate-500">{t[5]}</h3>
            <ol className="max-h-36 overflow-auto">{standings.map((name,i)=><li key={i} className={"mb-1 break-all rounded-lg px-3 py-1.5 "+(i<featured.length?"bg-lime-100 font-bold text-green-900":"bg-white")}>{i+1}. {displayGameName(name)} {i<featured.length && "🏆"}</li>)}</ol>
          </div>}
          <div className="mt-3"><WinnerToggle history={history}/></div>
          <GameResultActions {...actions}/>
          <div className="mt-4 flex gap-2">
            <button type="button" className="flex-1 rounded-xl border py-3 font-bold" onClick={()=>dialog.current?.close()}>{t[2]}</button>
            {replay && <button type="button" className="flex-1 rounded-xl bg-indigo-600 py-3 font-bold text-white" onClick={()=>{dialog.current?.close();replay();}}>▶ {t[nextGroup?4:3]}</button>}
          </div>
        </section>
      </div>
    </dialog>
  </>;
}
