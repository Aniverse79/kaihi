import type { Locale } from "./types";

export interface SlotDictionary {
  cardTitle: string;
  cardDesc: string;
  pageTitle: string;
  back: string;
  modeLabel: string;
  simple: string;
  ability: string;
  descSimple: string;
  descAbility: string;
  lockedHint: string;
  winnersLabel: string;
  excludePrev: string;
  resetHistory: string;
  participants: string;
  selectAll: string;
  clearAll: string;
  start: string;
  stop: string;
  notEnough: string;
  fromSurvivors: (n: number) => string;
  reach: string;
  slip: string;
  reviveTitle: string;
  reviveBadge: string;
  resultTitle: string;
  nextGame: (n: number) => string;
  again: string;
  spinHint: string;
  sound: string;
  unit: string;
}

export const SLOT_DICTIONARIES: Record<Locale, SlotDictionary> = {
  ja: {
    cardTitle: "ストップスロット",
    cardDesc: "参加者の名前が回る！STOPで当選者を決定（能力ONでリーチ・スベリ・復活）",
    pageTitle: "ストップスロット",
    back: "イベントに戻る",
    modeLabel: "ゲームモード",
    simple: "シンプル",
    ability: "能力あり",
    descSimple: "STOPボタンを押すたびにリールが止まり、当選者が決まります。",
    descAbility: "ラスト1本でリーチ演出、ときどきスベリ（1コマ滑る）、さらに復活チャンスも！",
    lockedHint: "ゲーム中はモードを変更できません。",
    winnersLabel: "当選人数（リール数）",
    excludePrev: "過去の当選者を除外する",
    resetHistory: "当選履歴をリセット",
    participants: "参加者",
    selectAll: "全員選択",
    clearAll: "全員解除",
    start: "スタート",
    stop: "STOP",
    notEnough: "参加者が当選人数より少ないです。",
    fromSurvivors: (n) => `前のゲームの勝ち残り ${n}名で開始`,
    reach: "リーチ！",
    slip: "スベリ！",
    reviveTitle: "1名入れ替え！",
    reviveBadge: "復活",
    resultTitle: "当選者",
    nextGame: (n) => `当選者 ${n}名で次のゲームへ →`,
    again: "もう一度",
    spinHint: "タイミングを見てSTOP！（スペースキーでもOK）",
    sound: "サウンド",
    unit: "名",
  },
  ko: {
    cardTitle: "스톱 슬롯",
    cardDesc: "참가자 이름이 돌아가요! STOP으로 당첨자 결정 (능력 ON: 리치·미끄러짐·부활)",
    pageTitle: "스톱 슬롯",
    back: "이벤트로 돌아가기",
    modeLabel: "게임 모드",
    simple: "심플",
    ability: "능력 ON",
    descSimple: "STOP 버튼을 누를 때마다 릴이 멈추고 당첨자가 정해져요.",
    descAbility: "마지막 릴 리치 연출, 가끔 한 칸 미끄러짐, 그리고 부활 찬스까지!",
    lockedHint: "게임 중에는 모드를 바꿀 수 없어요.",
    winnersLabel: "당첨 인원 (릴 개수)",
    excludePrev: "이전 당첨자 제외",
    resetHistory: "당첨 기록 초기화",
    participants: "참가자",
    selectAll: "전체 선택",
    clearAll: "전체 해제",
    start: "스타트",
    stop: "STOP",
    notEnough: "참가자가 당첨 인원보다 적어요.",
    fromSurvivors: (n) => `이전 게임 생존자 ${n}명으로 시작`,
    reach: "리치!",
    slip: "미끄러짐!",
    reviveTitle: "1명 교체!",
    reviveBadge: "부활",
    resultTitle: "당첨자",
    nextGame: (n) => `당첨자 ${n}명으로 다음 게임 진행 →`,
    again: "다시 하기",
    spinHint: "타이밍을 보고 STOP! (스페이스바도 가능)",
    sound: "사운드",
    unit: "명",
  },
  en: {
    cardTitle: "Stop Slot",
    cardDesc: "Names spin like a slot machine! Hit STOP to pick winners (Ability ON: Reach, Slip, Revival).",
    pageTitle: "Stop Slot",
    back: "Back to event",
    modeLabel: "Game mode",
    simple: "Simple",
    ability: "Abilities",
    descSimple: "Each STOP press halts a reel and decides a winner.",
    descAbility: "Reach drama on the last reel, occasional slips, and a revival chance!",
    lockedHint: "Mode cannot be changed during a game.",
    winnersLabel: "Winners (reels)",
    excludePrev: "Exclude previous winners",
    resetHistory: "Reset winner history",
    participants: "Participants",
    selectAll: "Select all",
    clearAll: "Clear all",
    start: "Start",
    stop: "STOP",
    notEnough: "Not enough participants for that many winners.",
    fromSurvivors: (n) => `Starting with ${n} survivors from the last game`,
    reach: "REACH!",
    slip: "SLIP!",
    reviveTitle: "Replace one winner!",
    reviveBadge: "Revived",
    resultTitle: "Winners",
    nextGame: (n) => `Next game with ${n} winners →`,
    again: "Play again",
    spinHint: "Time it and hit STOP! (Space key works too)",
    sound: "Sound",
    unit: "",
  },
};
