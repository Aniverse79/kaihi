import type { Locale } from "./types";

export type RouletteMapId = "pinball" | "spiral" | "pachinko";
export type WinMode = "first" | "last" | "custom";
export type MemberFilter = "all" | "confirmed" | "paid" | "unpaid";

export interface RouletteDictionary {
  pageTitle: string;
  pageSubtitle: string;
  backToEvent: string;
  buttonLabel: string;
  // Setup panel
  participantsTitle: string;
  filterAll: string;
  filterConfirmed: string;
  filterPaid: string;
  filterUnpaid: string;
  selectAll: string;
  clearAll: string;
  shuffle: string;
  addGuestPlaceholder: string;
  addGuestButton: string;
  selectedMarblesUnit: string;
  minMarblesHint: string;
  noMembersInFilter: string;
  // Settings
  courseLabel: string;
  maps: Record<RouletteMapId, { name: string; desc: string }>;
  winRuleLabel: string;
  winFirst: string;
  winLast: string;
  winCustom: string;
  winRankSuffix: string;
  resolutionLabel: string;
  resStandard: string;
  resHigh: string;
  resUltra: string;
  soundOn: string;
  soundOff: string;
  fullscreen: string;
  exitFullscreen: string;
  // Controls & HUD
  startRace: string;
  restartRace: string;
  stopReset: string;
  shakeButton: string;
  racingBadge: string;
  slowMoBadge: string;
  readyHint: string;
  leaderboardTitle: string;
  targetRankTag: string;
  finishedTag: string;
  // Winner Modal
  winnerTitle: string;
  winnerSubtitleFirst: string;
  winnerSubtitleLast: string;
  winnerSubtitleCustom: (rank: number) => string;
  finalStandings: string;
  playAgain: string;
  changeSettings: string;
}

export const ROULETTE_DICTIONARIES: Record<Locale, RouletteDictionary> = {
  ja: {
    pageTitle: "マーブルルーレット",
    pageSubtitle: "イベント参加者で盛り上がる物理演算ビー玉レース！",
    backToEvent: "集金ページへ戻る",
    buttonLabel: "マーブルルーレット",
    participantsTitle: "参加メンバー選択",
    filterAll: "全員",
    filterConfirmed: "確認完了のみ",
    filterPaid: "送金済み以上",
    filterUnpaid: "未払いのみ",
    selectAll: "全選択",
    clearAll: "全解除",
    shuffle: "シャッフル",
    addGuestPlaceholder: "追加メンバー名...",
    addGuestButton: "追加",
    selectedMarblesUnit: "個のビー玉",
    minMarblesHint: "2個以上のビー玉を選択してスタートしてください。",
    noMembersInFilter: "該当するメンバーがいません。",
    courseLabel: "コース選択",
    maps: {
      pinball: {
        name: "ピンボール・クラシック",
        desc: "風車・バンパー・ジグザグ坂の王道コース",
      },
      spiral: {
        name: "スパイラル回転",
        desc: "大量の回転バーで大逆転が起きやすいカオスコース",
      },
      pachinko: {
        name: "パチンコ・ドロップ",
        desc: "高密度の釘と砂時計ゲートを抜ける運試しコース",
      },
    },
    winRuleLabel: "当選ルール",
    winFirst: "1位が当選",
    winLast: "最下位が当選",
    winCustom: "順位を指定",
    winRankSuffix: "位",
    resolutionLabel: "画質",
    resStandard: "標準",
    resHigh: "High",
    resUltra: "Ultra",
    soundOn: "効果音 ON",
    soundOff: "効果音 OFF",
    fullscreen: "全画面",
    exitFullscreen: "全画面解除",
    startRace: "スタート！",
    restartRace: "もう一度レース",
    stopReset: "リセット",
    shakeButton: "シェイク！",
    racingBadge: "レース中",
    slowMoBadge: "スローモーション決着！",
    readyHint: "メンバーとコースを選んで「スタート！」を押してください",
    leaderboardTitle: "リアルタイム順位",
    targetRankTag: "当選枠",
    finishedTag: "GOAL",
    winnerTitle: "当選者決定！",
    winnerSubtitleFirst: "見事1位でゴールしました！",
    winnerSubtitleLast: "最後まで残った最下位当選者です！",
    winnerSubtitleCustom: (rank) => `指定順位 ${rank}位 でゴールしました！`,
    finalStandings: "最終順位",
    playAgain: "同じ設定でもう一度",
    changeSettings: "設定を変える",
  },
  ko: {
    pageTitle: "마블 룰렛",
    pageSubtitle: "모임 참가자 명단으로 다같이 즐기는 60fps 구슬 레이스!",
    backToEvent: "수금 페이지로 돌아가기",
    buttonLabel: "마블 룰렛",
    participantsTitle: "참가자 선택",
    filterAll: "전체",
    filterConfirmed: "확인 완료만",
    filterPaid: "송금 완료 이상",
    filterUnpaid: "미납만",
    selectAll: "전체 선택",
    clearAll: "전체 해제",
    shuffle: "순서 섞기",
    addGuestPlaceholder: "임시 참가자 이름...",
    addGuestButton: "추가",
    selectedMarblesUnit: "개 구슬",
    minMarblesHint: "2개 이상의 구슬을 선택해야 시작할 수 있어요.",
    noMembersInFilter: "해당 조건의 참가자가 없습니다.",
    courseLabel: "코스 선택",
    maps: {
      pinball: {
        name: "핀볼 클래식",
        desc: "회전 바람개비·범퍼·지그재그 경사로 정석 코스",
      },
      spiral: {
        name: "스파이럴 회전",
        desc: "수많은 회전 막대로 대역전이 터지는 혼돈 코스",
      },
      pachinko: {
        name: "파칭코 드롭",
        desc: "촘촘한 핀 숲과 모래시계 관문을 통과하는 운빨 코스",
      },
    },
    winRuleLabel: "당첨 조건",
    winFirst: "1등 당첨",
    winLast: "꼴찌 당첨",
    winCustom: "순위 지정",
    winRankSuffix: "위",
    resolutionLabel: "해상도",
    resStandard: "기본",
    resHigh: "High",
    resUltra: "Ultra",
    soundOn: "효과음 ON",
    soundOff: "효과음 OFF",
    fullscreen: "전체화면",
    exitFullscreen: "전체화면 해제",
    startRace: "레이스 시작!",
    restartRace: "다시 하기",
    stopReset: "초기화",
    shakeButton: "흔들기!",
    racingBadge: "레이스 진행 중",
    slowMoBadge: "슬로우 모션 피니시!",
    readyHint: "참가자와 코스를 고른 뒤 '레이스 시작!'을 눌러주세요",
    leaderboardTitle: "실시간 순위",
    targetRankTag: "당첨",
    finishedTag: "골인",
    winnerTitle: "당첨자 발표!",
    winnerSubtitleFirst: "1등으로 가장 먼저 결승선을 통과했습니다!",
    winnerSubtitleLast: "끝까지 남은 대망의 꼴찌 당첨자입니다!",
    winnerSubtitleCustom: (rank) => `지정 순위 ${rank}위로 결승선을 통과했습니다!`,
    finalStandings: "최종 순위",
    playAgain: "같은 설정으로 다시 하기",
    changeSettings: "설정 변경",
  },
  en: {
    pageTitle: "Marble Roulette",
    pageSubtitle: "60fps physics marble race using your event's participant list!",
    backToEvent: "Back to Event",
    buttonLabel: "Marble Roulette",
    participantsTitle: "Select Participants",
    filterAll: "All",
    filterConfirmed: "Confirmed Only",
    filterPaid: "Paid & Confirmed",
    filterUnpaid: "Unpaid Only",
    selectAll: "Select All",
    clearAll: "Clear",
    shuffle: "Shuffle",
    addGuestPlaceholder: "Add extra name...",
    addGuestButton: "Add",
    selectedMarblesUnit: "marbles",
    minMarblesHint: "Select at least 2 marbles to start the race.",
    noMembersInFilter: "No participants match this filter.",
    courseLabel: "Course",
    maps: {
      pinball: {
        name: "Pinball Classic",
        desc: "Windmills, neon bumpers, and zigzag chutes",
      },
      spiral: {
        name: "Spiral Spinners",
        desc: "High-chaos rotating bars for wild comebacks",
      },
      pachinko: {
        name: "Pachinko Drop",
        desc: "Dense peg forest and dramatic hourglass funnel",
      },
    },
    winRuleLabel: "Winning Rule",
    winFirst: "1st Place Wins",
    winLast: "Last Place Wins",
    winCustom: "Custom Rank",
    winRankSuffix: "",
    resolutionLabel: "Quality",
    resStandard: "Standard",
    resHigh: "High",
    resUltra: "Ultra",
    soundOn: "SFX On",
    soundOff: "SFX Off",
    fullscreen: "Fullscreen",
    exitFullscreen: "Exit Fullscreen",
    startRace: "Start Race!",
    restartRace: "Race Again",
    stopReset: "Reset",
    shakeButton: "Shake!",
    racingBadge: "RACING",
    slowMoBadge: "SLOW-MO FINISH!",
    readyHint: "Pick participants and a course, then press Start Race!",
    leaderboardTitle: "Live Standings",
    targetRankTag: "WIN",
    finishedTag: "FIN",
    winnerTitle: "We Have a Winner!",
    winnerSubtitleFirst: "Crossed the finish line in 1st place!",
    winnerSubtitleLast: "The final marble to survive — Last Place Winner!",
    winnerSubtitleCustom: (rank) => `Finished in target rank #${rank}!`,
    finalStandings: "Final Standings",
    playAgain: "Race Again",
    changeSettings: "Edit Setup",
  },
};
