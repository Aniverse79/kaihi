import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { GripVertical, Undo2 } from "lucide-react";
import { moveSeats, type Plan, type Person, type SeatTarget } from "@/lib/seating";
import { useI18n } from "./I18nProvider";
import { seatLabels } from "@/lib/seatLabels";
import styles from "./SeatDrag.module.css";

type Props = {
  children: ReactNode;
  plan: Plan;
  people: Map<number,Person>;
  capacity: number;
  disabled: boolean;
  apply: (tables:number[][]) => void;
  undo: (() => void) | null;
};

function locate(el: Element | null): SeatTarget | null {
  const row = el?.closest<HTMLElement>("[data-seat-table]");
  if (!row) return null;
  const person = el?.closest<HTMLElement>("[data-seat-person]")?.dataset.seatPerson;
  return {table:Number(row.dataset.seatTable), person:person ? Number(person) : undefined};
}

export function SeatDrag({children,plan,people,capacity,disabled,apply,undo}: Props) {
  const {locale}=useI18n();
  const s=seatLabels(locale);
  const root=useRef<HTMLDivElement>(null);
  const active=useRef<{id:number;start:SeatTarget;x:number;y:number;dragging:boolean}|null>(null);
  const hit=useRef<HTMLElement|null>(null);
  const suppress=useRef(false);
  const [ghost,setGhost]=useState<{x:number;y:number;text:string}|null>(null);
  const [message,setMessage]=useState("");

  function clear() {
    hit.current?.removeAttribute("data-drop");
    hit.current=null;
    active.current=null;
    setGhost(null);
  }
  useEffect(()=>{
    const escape=(e:KeyboardEvent)=>{ if(e.key==="Escape") clear(); };
    window.addEventListener("keydown",escape);
    window.addEventListener("blur",clear);
    return ()=>{window.removeEventListener("keydown",escape);window.removeEventListener("blur",clear);};
  },[]);
  function down(e:PointerEvent<HTMLDivElement>) {
    suppress.current=false;
    if (disabled || e.button!==0 || !e.isPrimary) return;
    const el=e.target as Element;
    if(!el.closest("[data-seat-grip],[data-seat-person]")) return;
    const start=locate(el);
    if (!start || !plan.tables[start.table].length) return;
    el.closest<HTMLElement>("[data-seat-grip],[data-seat-person]")?.setPointerCapture(e.pointerId);
    active.current={id:e.pointerId,start,x:e.clientX,y:e.clientY,dragging:false};
    setMessage("");
  }
  function destination(x:number,y:number) {
    const target=document.elementFromPoint(x,y);
    return target && root.current?.contains(target) ? target : null;
  }
  function move(e:PointerEvent<HTMLDivElement>) {
    const state=active.current;
    if(!state || state.id!==e.pointerId || disabled) return;
    const {clientX:x,clientY:y}=e;
    if(!state.dragging && Math.hypot(x-state.x,y-state.y)<5) return;
    if(!state.dragging) {
      state.dragging=true;
      suppress.current=true;
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    const {start}=state;
    const el=destination(x,y);
    const dest=locate(el);
    hit.current?.removeAttribute("data-drop");
    hit.current=el?.closest<HTMLElement>(start.person && dest?.person ? "[data-seat-person]" : "[data-seat-table]") ?? null;
    const pair=plan.together && plan.pairs.find(group=>group.includes(start.person!));
    const label=start.person ? (pair || [start.person]).map(id=>people.get(id)?.name).join(" ♥ ")
      : "Table "+(start.table+1)+" · "+plan.tables[start.table].length;
    let action="";
    if (dest && (dest.table!==start.table || (start.person && dest.person && dest.person!==start.person))) {
      const next=moveSeats(plan,capacity,start,dest);
      const exchange=start.person ? !!dest.person : plan.tables[start.table].length+plan.tables[dest.table].length>(plan.capacities?.[dest.table] ?? capacity);
      hit.current?.setAttribute("data-drop",next?"ok":"blocked");
      action=" → "+(next ? (exchange?s.swap:s.move)+" · Table "+(dest.table+1) : s.noSpace);
    }
    setGhost({x,y,text:label+action});
  }
  useEffect(()=>{
    if(!ghost) return;
    const speed=ghost.y<72 ? -12 : ghost.y>window.innerHeight-72 ? 12 : 0;
    if(!speed) return;
    const timer=window.setInterval(()=>window.scrollBy(0,speed),20);
    return ()=>window.clearInterval(timer);
  },[ghost]);
  function up(e:PointerEvent<HTMLDivElement>) {
    const state=active.current;
    if(!state || state.id!==e.pointerId) return;
    clear();
    if(!state.dragging || disabled) return;
    const dest=locate(destination(e.clientX,e.clientY));
    if(!dest) return;
    const next=moveSeats(plan,capacity,state.start,dest);
    if(next) apply(next);
    else if(dest.table!==state.start.table) setMessage(s.dropHelp);
  }
  return <div ref={root} className={styles.zone} onPointerDown={down} onPointerMove={move}
    onPointerUp={up} onPointerCancel={clear} onLostPointerCapture={e=>{if(active.current?.dragging && e.target===e.currentTarget) clear();}}
    onClickCapture={e=>{if(suppress.current && e.detail){ e.preventDefault(); e.stopPropagation(); suppress.current=false; }}}>
    <div className="mt-4 flex flex-wrap items-center gap-2 rounded-xl bg-indigo-50 px-3 py-2 text-xs leading-5 text-indigo-900">
      <GripVertical size={16}/><span className="min-w-0 flex-1"><strong>{s.editCapacity}</strong> {s.dragHint}</span>
      {undo && <button disabled={disabled} className="inline-flex items-center gap-1 rounded-lg bg-white px-2 py-1 font-bold" onClick={()=>{setMessage("");undo();}}><Undo2 size={14}/>{s.undo}</button>}
    </div>
    {message && <p role="alert" className="mt-2 text-sm text-rose-700">{message}</p>}
    {children}
    {ghost && createPortal(<div className={styles.ghost} style={{left:Math.max(115,Math.min(ghost.x,window.innerWidth-115)),top:ghost.y<78?ghost.y+68:ghost.y-15}}>{ghost.text}</div>,document.body)}
  </div>;
}
