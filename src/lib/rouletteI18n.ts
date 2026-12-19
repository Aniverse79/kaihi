import type { Locale } from "./types";

export type RouletteMapId = "pinball" | "lucky" | "superbounce" | "spiral";
export type WinMode = "first" | "last" | "custom" | "everyone";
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
  winEveryone: string;
  selectWinners: string;
  privateGenderHint: string;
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
  settingsButton: string;
  settingsTitle: string;
  closeSettings: string;
  noRepeatWinners: string;
  wonBadge: string;
  resetWinners: string;
  genderLabel: string;
  genderAll: string;
  genderMale: string;
  genderFemale: string;
  genderHint: string;
  skillModeLabel: string;
  skillOff: string;
  skillOn: string;
  skillDescOff: string;
  skillDescOn: string;
  skillLockedHint: string;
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
        name: "ピンボール逆転",
        desc: "回転パドル群＆狭いゴール入口の妨害バーで大逆転！",
      },
      lucky: {
        name: "ラッキーセンター",
        desc: "中央の穴にスッと入れば勝ち！外すと横から打ち上げ再挑戦",
      },
      superbounce: {
        name: "スーパーバウンス",
        desc: "超反発ゴールドリングで空高く跳ね上がる激アツ逆転コース",
      },
      spiral: {
        name: "スパイラル回転",
        desc: "大量の回転バー＆最後の狭門を抜けるカオスコース",
      },
    },
    winRuleLabel: "当選ルール",
    winFirst: "1位が当選",
    winLast: "最下位が当選",
    winEveryone: "全員当選",
    selectWinners: "当選者を全員選択",
    privateGenderHint: "登録情報は幹事専用です。「全員」で性別を指定するとこの端末で絞り込めます。",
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
    settingsButton: "設定",
    settingsTitle: "ゲーム設定",
    closeSettings: "閉じる",
    noRepeatWinners: "当選済みの人は除外する",
    wonBadge: "当選済み",
    resetWinners: "当選履歴をリセット",
    genderLabel: "性別",
    genderAll: "全員",
    genderMale: "男性",
    genderFemale: "女性",
    genderHint: "参加登録または座席配置で保存した性別を使用します。未設定の人は「全員」で指定できます。",
    skillModeLabel: "ゲームモード",
    skillOff: "シンプル",
    skillOn: "能力あり",
    skillDescOff: "純粋な物理と運だけで決まる、いつものマーブルレース。",
    skillDescOn: "3〜5秒ごとに ウェブ・衝撃波・ダッシュ・粘着ゾーン がランダム発動！終盤の逆転チャンス。",
    skillLockedHint: "レース中はモードを変更できません。終了後に切り替えてください。",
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
        name: "핀볼 대역전",
        desc: "회전 패들 구간 & 결승 앞 좁은 통로 방해 막대로 막판 역전!",
      },
      lucky: {
        name: "럭키 센터 홀",
        desc: "가운데 구멍으로 슉 들어가야 골인! 빗나가면 옆에서 재발사",
      },
      superbounce: {
        name: "슈퍼 바운스 역전",
        desc: "하늘 높이 튕겨 오르는 황금 바운스 링 피라미드 대혼전",
      },
      spiral: {
        name: "스파이럴 회전",
        desc: "수많은 회전 막대와 마지막 좁은 관문을 뚫는 혼돈 코스",
      },
    },
    winRuleLabel: "당첨 조건",
    winFirst: "1등 당첨",
    winLast: "꼴찌 당첨",
    winEveryone: "전원 당첨",
    selectWinners: "이전 당첨자 전부 선택",
    privateGenderHint: "등록 성별은 간사만 볼 수 있습니다. 전체에서 이 기기에 사용할 성별을 지정하세요.",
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
    settingsButton: "설정",
    settingsTitle: "게임 설정",
    closeSettings: "닫기",
    noRepeatWinners: "이미 당첨된 사람은 제외",
    wonBadge: "당첨 완료",
    resetWinners: "당첨 기록 초기화",
    genderLabel: "성별",
    genderAll: "전체",
    genderMale: "남자",
    genderFemale: "여자",
    genderHint: "참가자 등록 또는 좌석 배치에 저장한 성별이 자동 적용됩니다. 미지정 참가자는 전체에서 지정하세요.",
    skillModeLabel: "게임 모드",
    skillOff: "심플",
    skillOn: "능력 버전",
    skillDescOff: "순수 물리와 운으로만 결정되는 기본 마블 레이스.",
    skillDescOn: "3~5초마다 거미줄·충격파·부스터·끈끈이 존이 랜덤 발동! 막판 역전 찬스.",
    skillLockedHint: "레이스 중에는 모드를 바꿀 수 없어요. 끝난 뒤 전환해 주세요.",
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
        name: "Pinball Comeback",
        desc: "Spinning paddle rows & a narrow finish throat with sweeper bar",
      },
      lucky: {
        name: "Lucky Center Hole",
        desc: "Drop straight into the center hole — miss and get launched back up!",
      },
      superbounce: {
        name: "Super Bounce Chaos",
        desc: "Mega-bouncy golden rings catapult leaders sky-high for wild upsets",
      },
      spiral: {
        name: "Spiral Spinners",
        desc: "High-chaos rotating bars ending in a tight comeback funnel",
      },
    },
    winRuleLabel: "Winning Rule",
    winFirst: "1st Place Wins",
    winLast: "Last Place Wins",
    winEveryone: "Everyone wins",
    selectWinners: "Select all previous winners",
    privateGenderHint: "Only organizers see registered genders. Assign genders under All on this device.",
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
    settingsButton: "Settings",
    settingsTitle: "Game Settings",
    closeSettings: "Close",
    noRepeatWinners: "Exclude previous winners",
    wonBadge: "Won",
    resetWinners: "Reset winner history",
    genderLabel: "Gender",
    genderAll: "All",
    genderMale: "Men",
    genderFemale: "Women",
    genderHint: "Uses genders saved in registration or the seating planner. Assign missing ones under All.",
    skillModeLabel: "Game mode",
    skillOff: "Simple",
    skillOn: "Abilities",
    skillDescOff: "Classic marble race decided by pure physics and luck.",
    skillDescOn: "Every 3-5s a random skill fires: Web Pull, Shockwave, Nitro, Sticky Zone. Big comebacks possible!",
    skillLockedHint: "Mode cannot be changed during a race. Switch after it ends.",
  },
};
