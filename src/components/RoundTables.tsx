import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Minimize2, UsersRound } from "lucide-react";
import { useI18n } from "./I18nProvider";
import { seatLabels } from "@/lib/seatLabels";
import { LayoutPicker, type LayoutProps } from "./LayoutPicker";
import { floorGrid, groupPeople, type Person } from "@/lib/seating";
import styles from "./RoundTables.module.css";

function Avatar({ gender }: Pick<Person,"gender">) {
  const female = gender === "female";
  return <svg viewBox="0 0 40 40" className={styles.avatar} aria-hidden>
    <circle cx="20" cy="20" r="20" fill="currentColor" opacity=".18"/>
    {gender === "unknown" ? <path fill="currentColor" d="M20 21a7 7 0 1 0 0-14 7 7 0 1 0 0 14M7 34a13 11 0 0 1 26 0Z"/> : <>
      {female && <path fill="#4b3540" d="M9 26Q7 4 20 4Q33 4 31 26Z"/>}
      <path fill="currentColor" d="M5 33Q8 24 20 24Q32 24 35 33A20 20 0 0 1 5 33"/>
      <path fill="#fff" d="m14 25 6 10 6-10Z"/>
      <rect x="17" y="20" width="6" height="8" rx="3" fill="#e9ab81"/>
      <rect x="12" y="7" width="16" height="17" rx="8" fill="#ffd5ac"/>
      <path fill={female?"#4b3540":"#253655"} d={female?"M11 17Q9 5 20 5T29 17Q23 15 18 10Q16 15 11 17":"M11 17Q7 5 17 5Q23 2 28 6Q31 9 29 17L26 11Q19 14 14 11Z"}/>
      <path d="M17 16v1m6-1v1" stroke="#49383d" strokeWidth="1.4" strokeLinecap="round"/>
      <path d="M18 20q2 2 4 0" fill="none" stroke="#b45e47" strokeLinecap="round"/>
    </>}
  </svg>;
}

type Props = LayoutProps & {
  marked: Set<number>;
  marker: React.ReactNode;
  tables: number[][];
  people: Map<number, Person>;
  capacity: number;
  capacities?: number[];
  onEdit?: (i:number) => void;
  title: string;
  projecting: boolean;
  exit: () => void;
};

export function RoundTables({marked,marker,layout,setLayout,disabled,tables,people,capacity,capacities,onEdit,title,projecting,exit}: Props) {
  const {locale,t} = useI18n();
  const s = seatLabels(locale);
  const area = useRef<HTMLDivElement>(null);
  const [bounds,setBounds] = useState({w:0,h:0});
  const [index,setIndex] = useState(0);
  const [details,setDetails] = useState(!projecting);
  useEffect(() => {
    if (projecting) setDetails(sessionStorage.getItem("kaihi-details:" + location.pathname) === "yes");
  },[projecting]);
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      const {width,height} = entry.contentRect;
      setBounds({w:Math.floor(width),h:Math.floor(height)});
    });
    observer.observe(area.current!);
    return () => observer.disconnect();
  }, []);
  const largest = Math.max(...tables.map(row => row.length));
  const dense = largest > 10;
  const minWidth = dense ? 345 : largest > 8 ? 310 : 254;
  const maxCols = Math.max(1,Math.floor(bounds.w/minWidth));
  const maxRows = projecting ? Math.max(1, Math.floor(bounds.h/(dense ? 300 : minWidth*.78))) : tables.length;
  const fixed = layout ? floorGrid(tables.length,layout) : null;
  const perPage = fixed ? tables.length : Math.max(1,maxCols * maxRows);
  const pages = Math.ceil(tables.length/perPage);
  const page = Math.min(index,pages-1);
  const offset = page*perPage;
  const shown = tables.slice(offset, offset+perPage);
  let cols = fixed?.columns ?? Math.min(maxCols,shown.length);
  if (projecting && !fixed) {
    let best = 0;
    for (let c=1; c<=Math.min(shown.length,maxCols); c++) {
      const rows = Math.ceil(shown.length/c);
      if (rows>maxRows) continue;
      const width = Math.min(bounds.w/c,bounds.h/rows*1.28);
      if (width>best) { best=width; cols=c; }
    }
  }
  const rows = fixed?.rows ?? Math.ceil(shown.length/cols);
  const step = (delta:number) => setIndex((page+delta+pages)%pages);
  useEffect(() => {
    if (!projecting) return;
    function key(e:KeyboardEvent) {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
      if (e.key==="Escape") exit();
      if (e.key==="ArrowRight") setIndex((page+1)%pages);
      if (e.key==="ArrowLeft") setIndex((page+pages-1)%pages);
    }
    window.addEventListener("keydown",key);
    return () => window.removeEventListener("keydown",key);
  }, [projecting,exit,page,pages]);

  return <div className={projecting ? styles.screen : styles.preview}>
    {projecting && <header className={styles.bar}>
      <UsersRound size={24}/><h1>{title}</h1>
      <span>{s.count} {tables.length} · {s.total} {tables.flat().length}</span>
      <LayoutPicker layout={layout} setLayout={value=>{setIndex(0);setLayout(value);}} total={tables.length} disabled={disabled}/>
      {marker}
      {pages>1 && <>
        <button aria-label={s.prev} onClick={()=>step(-1)}><ChevronLeft size={18}/></button>
        <b>{page+1} / {pages}</b>
        <button aria-label={s.next} onClick={()=>step(1)}><ChevronRight size={18}/></button>
      </>}
      <button aria-pressed={details} onClick={()=>{setDetails(!details);sessionStorage.setItem("kaihi-details:" + location.pathname, details ? "no":"yes");}}>{s.details}</button>
      <button onClick={exit}><Minimize2 size={16}/>{s.exitScreen}</button>
    </header>}
    <div className={styles.area} ref={area} style={fixed ? {overflow:"auto", minWidth:0}:undefined}>
      <div className={styles.grid} style={{
        minWidth:fixed ? cols*(dense ? 300 : 185) : undefined,
        minHeight:fixed && projecting ? rows*(dense ? 270 : 145) : undefined,
        gridTemplateColumns:"repeat("+cols+",minmax(0,1fr))",
        gridTemplateRows: projecting ? "repeat("+rows+",minmax(0,1fr))" : undefined}}>
        {shown.map((row,j)=>{
          const seated = groupPeople(row.map(id=>people.get(id)!),true).flat();
          const male = seated.filter(p=>p.gender==="male").length;
          const female = seated.filter(p=>p.gender==="female").length;
          const limit = capacities?.[offset+j] ?? capacity;
          const number = String(offset+j+1).padStart(2,"0");
          const summary = t.male+" "+male+" · "+t.female+" "+female+" · "+t.unspecified+" "+(row.length-male-female);
          const compact = row.length>10 || (projecting && bounds.w<300);
          return <article style={fixed?.positions[j]} data-seat-table={offset+j} className={styles.cell} key={number} aria-label={"Table "+number}>
            <div className={compact ? styles.dense : styles.orbit}>
              <button type="button" data-seat-grip="" className={styles.disc} disabled={!onEdit}
                onClick={() => onEdit?.(offset+j)} aria-label={"Table "+number+" · "+s.capacityTitle}
                title={onEdit ? s.editCapacity+" · "+summary : undefined}>
                <strong>Table {number}</strong>
                <small>{row.length} / {limit} {row.length===limit && s.full}</small>
                {details && <span className={styles.ratio}><i/>{male}<i/>{female}</span>}
              </button>
              {seated.map((person,i)=>{
                const theta = Math.PI*2*i/seated.length;
                const x=Math.sin(theta), y=-Math.cos(theta);
                const side = Math.abs(x)<.3 ? (y<0?"top":"bottom") : x<0?"left":"right";
                const gender = details ? person.gender : "unknown";
                return <div key={person.id} data-seat-person={person.id} data-moved={marked.has(person.id) || undefined} className={styles.guest} data-side={side} data-gender={gender}
                  style={compact?undefined:{left:(50+21*x).toFixed(4)+"%", top:(50+27*y).toFixed(4)+"%"}}>
                  <Avatar gender={gender}/>
                  <span title={person.name}>{person.name}{details && person.pairId && <b> ♥</b>}</span>
                </div>;
              })}
            </div>
          </article>;
        })}
      </div>
    </div>
  </div>;
}
