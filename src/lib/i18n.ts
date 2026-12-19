import type {
  CurrencyCode,
  EventCoverId,
  EventSectionKey,
  EventTheme,
  Locale,
  PaymentMethod,
  PaymentStatus,
} from "./types";

export interface Dictionary {
  appName: string;
  appTagline: string;
  // Nav & Common
  createNew: string;
  copyLink: string;
  copied: string;
  share: string;
  cancel: string;
  save: string;
  close: string;
  delete: string;
  edit: string;
  add: string;
  loading: string;
  installApp: string;
  installAppHintIos: string;
  // Home / Hero
  heroBadge: string;
  heroTitle: string;
  heroSubtitle: string;
  step1Title: string;
  step1Desc: string;
  step2Title: string;
  step2Desc: string;
  step3Title: string;
  step3Desc: string;
  recentEvents: string;
  noRecentEvents: string;
  organizerBadge: string;
  // Create Event Form
  formTitle: string;
  formSubtitle: string;
  eventNameLabel: string;
  eventNamePlaceholder: string;
  eventDateLabel: string;
  eventDatePlaceholder: string;
  eventTimeLabel: string;
  eventTimePlaceholder: string;
  locationLabel: string;
  locationPlaceholder: string;
  locationUrlLabel: string;
  locationUrlPlaceholder: string;
  openMapButton: string;
  descriptionLabel: string;
  descriptionPlaceholder: string;
  coverSectionLabel: string;
  covers: Record<EventCoverId, string>;
  uploadCoverButton: string;
  uploadingCover: string;
  removeUploadedCover: string;
  customCoverBadge: string;
  errImageUpload: string;
  cropModalTitle: string;
  cropModalDesc: string;
  cropZoomLabel: string;
  cropReset: string;
  cropApply: string;
  deleteEventButton: string;
  deletingEvent: string;
  deleteEventDesc: string;
  deleteEventConfirm: string;
  themeSectionLabel: string;
  themes: Record<EventTheme, string>;
  genderOption: string;
  genderHint: string;
  selfCheckIn: string;
  selfCheckInHint: string;
  confirmCheckIn: string;
  checkIn: string;
  attended: string;
  undoAttendance: string;
  male: string;
  female: string;
  unspecified: string;
  expandList: string;
  collapseList: string;
  hideAmountsLabel: string;
  hideAmountsDesc: string;
  amountsHiddenNote: string;
  sectionOrderLabel: string;
  sectionNames: Record<EventSectionKey, string>;
  moveUp: string;
  moveDown: string;
  gameCardTitle: string;
  gameCardDesc: string;
  gameCardButton: string;
  paypayTapHint: string;
  paypayCleanLabel: string;
  lineCardTitle: string;
  lineCardDefaultDesc: string;
  lineAddButton: string;
  lineSectionSetupTitle: string;
  lineUrlLabel: string;
  lineUrlPlaceholder: string;
  lineNoteLabel: string;
  lineNotePlaceholder: string;
  lineSavedHint: string;
  qrTapToEnlarge: string;
  qrModalTitle: string;
  qrModalDesc: string;
  organizerPanelTitle: string;
  organizerPanelHint: string;
  defaultFeeLabel: string;
  currencyLabel: string;
  membersSectionTitle: string;
  membersSectionDesc: string;
  quickAddLabel: string;
  quickAddPlaceholder: string;
  quickAddButton: string;
  memberNamePlaceholder: string;
  memberAmountPlaceholder: string;
  addSingleMember: string;
  memberCountUnit: string;
  totalExpected: string;
  customAmountBadge: string;
  paymentGuideSectionTitle: string;
  paymentGuideSectionDesc: string;
  bankInfoLabel: string;
  bankInfoPlaceholder: string;
  paypayInfoLabel: string;
  paypayInfoPlaceholder: string;
  paymentNoteLabel: string;
  paymentNotePlaceholder: string;
  pinSectionTitle: string;
  pinSectionDesc: string;
  pinLabel: string;
  pinPlaceholder: string;
  createSubmitButton: string;
  creatingButton: string;
  // Validation / Errors
  errTitleRequired: string;
  errPinInvalid: string;
  errMembersRequired: string;
  errWrongPin: string;
  errTooManyAttempts: string;
  errNotFound: string;
  errGeneric: string;
  // Event Board
  progressTitle: string;
  collectedOfTotal: string;
  confirmedLabel: string;
  reportedLabel: string;
  unpaidLabel: string;
  allLabel: string;
  searchPlaceholder: string;
  paymentInfoCardTitle: string;
  bankTransferTitle: string;
  paypayTitle: string;
  noteTitle: string;
  openLink: string;
  copy: string;
  csvDownload: string;
  refresh: string;
  // Organizer Mode
  organizerMode: string;
  organizerModeActive: string;
  unlockOrganizer: string;
  lockOrganizer: string;
  pinModalTitle: string;
  pinModalDesc: string;
  unlockButton: string;
  // Member Actions (Friend)
  selfRegisterTitle: string;
  selfRegisterDesc: string;
  selfRegisterNameLabel: string;
  selfRegisterNamePlaceholder: string;
  selfRegisterStatusLabel: string;
  selfRegisterSubmit: string;
  selfRegisterSubmitting: string;
  selfRegisterSuccess: string;
  statusChoiceUnpaid: string;
  statusChoicePaid: string;
  errNameRequired: string;
  tapToReportHint: string;
  reportButton: string;
  reportedWaitingHint: string;
  editReport: string;
  reportModalTitle: string;
  reportModalDesc: string;
  paymentMethodLabel: string;
  commentLabel: string;
  commentPlaceholder: string;
  submitReportButton: string;
  saveStatusButton: string;
  cancelReportButton: string;
  alreadyConfirmedNote: string;
  // Member Actions (Organizer)
  confirmPaymentButton: string;
  confirmedCheckBadge: string;
  markUnpaidButton: string;
  unconfirmButton: string;
  directConfirmButton: string;
  editMemberTitle: string;
  addMemberModalTitle: string;
  editEventModalTitle: string;
  deleteMemberConfirm: string;
  emptyFilterResult: string;
  // Status & Methods
  status: Record<PaymentStatus, string>;
  methods: Record<PaymentMethod, string>;
  // Share banner
  shareBannerTitle: string;
  shareBannerDesc: string;
  // Not Found
  notFoundTitle: string;
  notFoundDesc: string;
  backHome: string;
}

export const DICTIONARIES: Record<Locale, Dictionary> = {
  ja: {
    appName: "Kaihi",
    appTagline: "ログイン不要の会費管理",
    createNew: "新しく作る",
    copyLink: "リンクをコピー",
    copied: "コピーしました",
    share: "共有",
    cancel: "キャンセル",
    save: "保存する",
    close: "閉じる",
    delete: "削除",
    edit: "編集",
    add: "追加",
    loading: "読み込み中...",
    installApp: "ホーム画面に追加",
    installAppHintIos: "Safariの共有ボタン（□↑）→「ホーム画面に追加」からアプリとして使えます。",
    heroBadge: "2ステップ確認でスムーズに集金",
    heroTitle: "イベントの会費回収を、\nもっとシンプルに。",
    heroSubtitle:
      "URLを共有するだけ。参加者はログイン不要で支払い報告、幹事は4桁PINで入金確認まで完結できます。",
    step1Title: "1. 幹事がURL作成",
    step1Desc: "会費・参加者・振込先/PayPayと幹事用4桁PINを設定",
    step2Title: "2. 参加者が支払い報告",
    step2Desc: "ログイン不要で自分の名前をタップして報告＆コメント",
    step3Title: "3. 幹事が入金確認 ✅",
    step3Desc: "着金を確認してワンタップで「確認済み」へ",
    recentEvents: "最近開いたイベント",
    noRecentEvents: "まだ履歴がありません。下のフォームから作成しましょう。",
    organizerBadge: "幹事",
    formTitle: "新しい集金ページを作成",
    formSubtitle: "必要な項目を入力して、参加者へ共有するURLを発行します。",
    eventNameLabel: "イベント名",
    eventNamePlaceholder: "例：忘年会 2026、送別会",
    eventDateLabel: "開催日（任意）",
    eventDatePlaceholder: "例：2026/12/18",
    eventTimeLabel: "時間（任意）",
    eventTimePlaceholder: "例：19:00〜22:00",
    locationLabel: "場所・住所（任意）",
    locationPlaceholder: "例：渋谷 居酒屋○○ 3F",
    locationUrlLabel: "GoogleマップURL（任意・入力時のみ地図ボタン表示）",
    locationUrlPlaceholder: "例：https://maps.app.goo.gl/...",
    openMapButton: "マップを開く",
    descriptionLabel: "イベント内容・ひとこと（任意）",
    descriptionPlaceholder: "例：今年も1年お疲れ様でした！楽しく飲んで盛り上がりましょう✨",
    coverSectionLabel: "イベントアイコン / カバーイラスト",
    covers: {
      none: "なし",
      bonenkai: "忘年会・乾杯",
      dinner: "飲み会・食事",
      cafe: "カフェ・ランチ",
      bbq: "BBQ・アウトドア",
      birthday: "誕生日・お祝い",
      trip: "旅行・合宿",
    },
    uploadCoverButton: "自分の画像をアップロード",
    uploadingCover: "処理中...",
    removeUploadedCover: "画像を削除",
    customCoverBadge: "カスタム画像",
    errImageUpload: "画像の読み込みに失敗しました。別の画像をお試しください。",
    cropModalTitle: "画像の範囲を指定",
    cropModalDesc: "ドラッグで位置を調整し、スライダーで拡大・縮小できます。",
    cropZoomLabel: "拡大・縮小",
    cropReset: "リセット",
    cropApply: "この範囲で設定する",
    deleteEventButton: "このイベントを完全に削除する",
    deletingEvent: "削除中...",
    deleteEventDesc: "イベントを削除すると、参加者データとアップロード画像もすべて完全に削除されます。",
    deleteEventConfirm: "本当にこのイベントを削除しますか？\nアップロードされた画像と参加者リストもすべて完全に消去され、元に戻せません。",
    themeSectionLabel: "背景テーマ（パステルアニメーション）",
    themes: {
      default: "シンプル",
      sakura: "サクラ",
      ocean: "ミント",
      sunset: "ピーチ",
      lavender: "ラベンダー",
      sparkle: "きらめき✨",
    },
    genderOption: "性別の選択を有効にする",
    genderHint: "性別（任意・幹事のみ閲覧可）",
    selfCheckIn: "参加者の出席チェックを許可",
    selfCheckInHint: "リンクを知っている人は全員の出席状況を確認し、誰の出席でも登録できます。取消は幹事のみです。",
    confirmCheckIn: "この名前で出席を登録しますか？ 取消は幹事のみです。",
    checkIn: "出席確認",
    attended: "出席済み",
    undoAttendance: "出席を取り消す",
    male: "男性",
    female: "女性",
    unspecified: "未選択",
    expandList: "全員を表示",
    collapseList: "10人に折りたたむ",
    hideAmountsLabel: "総金額を非表示にする",
    hideAmountsDesc: "オンにすると回収状況の合計金額を隠し、人数のみ表示します。",
    amountsHiddenNote: "金額非表示中（人数のみ表示）",
    sectionOrderLabel: "セクション並び替え（上下で配置変更）",
    sectionNames: {
      register: "自分の名前を登録する",
      payment: "お支払い案内",
      members: "参加者リスト",
      progress: "回収状況",
      line: "幹事のLINE",
      game: "イベントツール",
    },
    moveUp: "上へ",
    moveDown: "下へ",
    gameCardTitle: "パーティーゲーム",
    gameCardDesc: "イベント参加者メンバーでそのまま遊べる！60fps物理ビー玉レースで1位や最下位を決めよう。",
    gameCardButton: "マーブルルーレットを遊ぶ",
    paypayTapHint: "PayPayをタップすると支払い画面が開きます",
    paypayCleanLabel: "PayPayで送金する",
    lineCardTitle: "幹事のLINEを追加",
    lineCardDefaultDesc: "当日の連絡やご質問はこちらからお気軽にどうぞ！",
    lineAddButton: "LINE友だち追加",
    lineSectionSetupTitle: "幹事LINE追加カード（未入力で非表示）",
    lineUrlLabel: "LINE友だち追加URL または LINE ID",
    lineUrlPlaceholder: "例：https://line.me/ti/p/... または LINE ID",
    lineNoteLabel: "ひとこと案内（任意）",
    lineNotePlaceholder: "例：遅刻や質問の連絡はこちらへ！",
    lineSavedHint: "LINE設定を保存しました",
    qrTapToEnlarge: "QR拡大",
    qrModalTitle: "イベント招待QRコード",
    qrModalDesc: "スマホのカメラで読み取ると、このイベントページが開きます。",
    organizerPanelTitle: "幹事メニュー",
    organizerPanelHint: "URL共有・CSV・背景・レイアウト・金額表示設定は幹事モード内で操作できます。",
    defaultFeeLabel: "1人あたりの会費",
    currencyLabel: "通貨",
    membersSectionTitle: "参加者リスト（任意・後から参加者が自分で登録可能）",
    membersSectionDesc: "事前に登録しても、空のままURLを共有して参加者自身に名前を登録してもらってもOKです。",
    quickAddLabel: "まとめて追加（改行またはカンマ区切り）",
    quickAddPlaceholder: "田中\n佐藤\n鈴木",
    quickAddButton: "リストに追加",
    memberNamePlaceholder: "名前",
    memberAmountPlaceholder: "金額",
    addSingleMember: "1名追加",
    memberCountUnit: "名",
    totalExpected: "合計予定額",
    customAmountBadge: "個別金額",
    paymentGuideSectionTitle: "送金先・支払い案内（任意）",
    paymentGuideSectionDesc: "参加者がコピーしてすぐ送金できるように表示されます。",
    bankInfoLabel: "銀行口座情報",
    bankInfoPlaceholder: "例：三菱UFJ銀行 渋谷支店 普通 1234567 タナカ タロウ",
    paypayInfoLabel: "PayPay ID / 受け取りリンク",
    paypayInfoPlaceholder: "例：PayPay ID: taro_pay または https://qr.paypay.ne.jp/...",
    paymentNoteLabel: "補足メモ",
    paymentNotePlaceholder: "例：振込名義はフルネームでお願いします。当日現金もOKです。",
    pinSectionTitle: "幹事用 4桁PIN",
    pinSectionDesc: "入金確認や金額修正を行うためのパスワードです（4桁の数字）。",
    pinLabel: "4桁の数字",
    pinPlaceholder: "例：1234",
    createSubmitButton: "集金URLを作成する",
    creatingButton: "作成中...",
    errTitleRequired: "イベント名を入力してください。",
    errPinInvalid: "幹事用PINは4桁の半角数字で入力してください。",
    errMembersRequired: "参加者を1名以上追加してください。",
    errWrongPin: "PINが正しくありません。",
    errTooManyAttempts: "試行回数が多すぎます。しばらくしてから再度お試しください。",
    errNotFound: "イベントが見つかりませんでした。",
    errGeneric: "エラーが発生しました。もう一度お試しください。",
    progressTitle: "回収状況",
    collectedOfTotal: "確認済み / 合計",
    confirmedLabel: "確認済み",
    reportedLabel: "確認待ち",
    unpaidLabel: "未払い",
    allLabel: "すべて",
    searchPlaceholder: "名前で検索...",
    paymentInfoCardTitle: "お支払い案内",
    bankTransferTitle: "銀行振込",
    paypayTitle: "PayPay",
    noteTitle: "メモ",
    openLink: "開く",
    copy: "コピー",
    csvDownload: "CSV出力",
    refresh: "更新",
    organizerMode: "幹事モード",
    organizerModeActive: "幹事モード中",
    unlockOrganizer: "幹事PINを入力",
    lockOrganizer: "幹事モードを終了",
    pinModalTitle: "幹事モードの認証",
    pinModalDesc: "イベント作成時に設定した4桁PINを入力してください。",
    unlockButton: "認証する",
    selfRegisterTitle: "自分の名前を登録する",
    selfRegisterDesc: "名前を入力して「未払い」または「支払う」を選んで登録してください。",
    selfRegisterNameLabel: "参加者名",
    selfRegisterNamePlaceholder: "例：田中 太郎",
    selfRegisterStatusLabel: "支払い状況",
    selfRegisterSubmit: "登録する",
    selfRegisterSubmitting: "登録中...",
    selfRegisterSuccess: "登録しました！",
    statusChoiceUnpaid: "未払い",
    statusChoicePaid: "支払う",
    errNameRequired: "名前を入力してください。",
    tapToReportHint: "リストに名前がある方はタップして「未払い / 支払う」を変更できます",
    reportButton: "支払う",
    reportedWaitingHint: "幹事の確認待ち",
    editReport: "状況を変更",
    reportModalTitle: "支払い状況の変更",
    reportModalDesc: "「未払い」または「支払う」を選択して保存してください。",
    paymentMethodLabel: "支払い方法（任意）",
    commentLabel: "PayPayの表示名（例：ジノ）",
    commentPlaceholder: "PayPayの表示名をご記入ください",
    submitReportButton: "支払い報告を送信",
    saveStatusButton: "状況を保存する",
    cancelReportButton: "未払いに戻す",
    alreadyConfirmedNote: "幹事により入金確認が完了しています。",
    confirmPaymentButton: "確認完了にする ✅",
    confirmedCheckBadge: "確認完了 ✅",
    markUnpaidButton: "未払いに戻す",
    unconfirmButton: "確認待ちに戻す",
    directConfirmButton: "確認完了 ✅",
    editMemberTitle: "参加者を編集",
    addMemberModalTitle: "参加者を追加",
    editEventModalTitle: "イベント情報を編集",
    deleteMemberConfirm: "この参加者をリストから削除しますか？",
    emptyFilterResult: "該当する参加者はいません。",
    status: {
      unpaid: "未払い",
      reported: "送金完了（確認待ち）",
      confirmed: "確認完了",
    },
    methods: {
      "": "指定なし",
      paypay: "PayPay",
      bank: "銀行振込",
      cash: "現金",
      other: "その他",
    },
    shareBannerTitle: "集金URLを作成しました！",
    shareBannerDesc: "このリンクをLINEやチャットで参加者に共有してください。",
    notFoundTitle: "ページが見つかりません",
    notFoundDesc: "URLが間違っているか、イベントが存在しません。",
    backHome: "トップへ戻る",
  },
  ko: {
    appName: "Kaihi",
    appTagline: "로그인 없는 간편 모임 회비 관리",
    createNew: "새 모임 만들기",
    copyLink: "링크 복사",
    copied: "복사됨",
    share: "공유",
    cancel: "취소",
    save: "저장",
    close: "닫기",
    delete: "삭제",
    edit: "수정",
    add: "추가",
    loading: "불러오는 중...",
    installApp: "홈 화면에 추가",
    installAppHintIos: "Safari 공유 버튼(□↑) → '홈 화면에 추가'를 누르면 앱처럼 사용할 수 있어요.",
    heroBadge: "2단계 확인 흐름으로 깔끔한 수금",
    heroTitle: "모임 회비 수금을\n가장 깔끔하게.",
    heroSubtitle:
      "링크 하나만 공유하세요. 친구들은 로그인 없이 송금 완료 신고, 총무는 4자리 PIN으로 실제 입금 확인까지 한 번에 끝냅니다.",
    step1Title: "1. 총무가 링크 생성",
    step1Desc: "모임명·회비·계좌/PayPay 안내와 총무용 4자리 PIN 설정",
    step2Title: "2. 친구가 송금 신고",
    step2Desc: "로그인 없이 본인 이름 눌러 송금 신고 + 코멘트 작성",
    step3Title: "3. 총무가 최종 확인 ✅",
    step3Desc: "실제 입금 내역 대조 후 원클릭으로 확인 완료 처리",
    recentEvents: "최근 방문한 모임",
    noRecentEvents: "아직 기록이 없습니다. 아래에서 새 모임을 만들어 보세요.",
    organizerBadge: "총무",
    formTitle: "새 회비 수금 페이지 만들기",
    formSubtitle: "모임 정보를 입력하면 바로 공유할 수 있는 전용 URL이 생성됩니다.",
    eventNameLabel: "모임명",
    eventNamePlaceholder: "예: 송년회 2026, 동아리 정모",
    eventDateLabel: "모임 날짜 (선택)",
    eventDatePlaceholder: "예: 2026-12-18",
    eventTimeLabel: "시간 (선택)",
    eventTimePlaceholder: "예: 19:00 ~ 22:00",
    locationLabel: "장소 / 주소 (선택)",
    locationPlaceholder: "예: 시부야 이자카야 ○○ 3층",
    locationUrlLabel: "Google 지도 URL (선택 · 입력 시에만 지도 버튼 표시)",
    locationUrlPlaceholder: "예: https://maps.app.goo.gl/...",
    openMapButton: "지도 열기",
    descriptionLabel: "이벤트 내용 / 안내 (선택)",
    descriptionPlaceholder: "예: 올 한 해도 수고 많으셨습니다! 맛있게 먹고 즐겁게 놀아요✨",
    coverSectionLabel: "이벤트 아이콘 / 커버 일러스트",
    covers: {
      none: "없음",
      bonenkai: "송년회·건배",
      dinner: "회식·술자리",
      cafe: "카페·브런치",
      bbq: "BBQ·야외",
      birthday: "생일·축하",
      trip: "여행·MT",
    },
    uploadCoverButton: "내 이미지 직접 업로드",
    uploadingCover: "처리 중...",
    removeUploadedCover: "업로드 이미지 제거",
    customCoverBadge: "직접 업로드",
    errImageUpload: "이미지를 불러오지 못했습니다. 다른 이미지를 선택해 주세요.",
    cropModalTitle: "이미지 표시 범위 지정",
    cropModalDesc: "이미지를 드래그해 위치를 맞추고 슬라이더로 확대·축소할 수 있습니다.",
    cropZoomLabel: "확대 / 축소",
    cropReset: "초기화",
    cropApply: "이 범위로 적용하기",
    deleteEventButton: "이 이벤트 완전 삭제하기",
    deletingEvent: "삭제 중...",
    deleteEventDesc: "이벤트를 삭제하면 참여자 명단과 업로드된 커버 이미지 데이터도 함께 영구 삭제됩니다.",
    deleteEventConfirm: "정말 이 이벤트를 삭제할까요?\n업로드된 이미지와 참여자 데이터가 모두 영구 삭제되며 되돌릴 수 없습니다.",
    themeSectionLabel: "배경 테마 (움직이는 파스텔)",
    themes: {
      default: "심플",
      sakura: "사쿠라",
      ocean: "민트",
      sunset: "피치",
      lavender: "라벤더",
      sparkle: "반짝임✨",
    },
    genderOption: "성별 선택 사용",
    genderHint: "성별 (선택 사항 · 간사만 확인 가능)",
    selfCheckIn: "개인 출석 체크 허용",
    selfCheckInHint: "링크가 있는 사람은 누구나 전체 출석 현황을 보고 다른 사람의 출석도 등록할 수 있습니다. 취소는 간사만 가능합니다.",
    confirmCheckIn: "이 이름으로 출석하시겠어요? 취소는 간사만 할 수 있습니다.",
    checkIn: "출석 체크",
    attended: "출석 완료",
    undoAttendance: "출석 취소",
    male: "남자",
    female: "여자",
    unspecified: "미선택",
    expandList: "전체 보기",
    collapseList: "10명만 보기",
    hideAmountsLabel: "총금액 숨기기",
    hideAmountsDesc: "켜면 수금 현황에서 총금액을 숨기고 인원수만 표시합니다.",
    amountsHiddenNote: "총금액 비공개 (인원수만 표시)",
    sectionOrderLabel: "화면 칸 순서 변경 (위/아래 이동)",
    sectionNames: {
      register: "내 이름 직접 등록하기",
      payment: "송금 안내",
      members: "참여자 명단",
      progress: "전체 수금 현황",
      line: "총무 LINE",
      game: "이벤트 도구",
    },
    moveUp: "위로",
    moveDown: "아래로",
    gameCardTitle: "파티 게임",
    gameCardDesc: "등록된 모임 참가자 명단으로 누구나 바로 즐기는 60fps 마블 룰렛! 경품 추첨·벌칙 뽑기에 딱이에요.",
    gameCardButton: "마블 룰렛 시작하기",
    paypayTapHint: "PayPay를 터치하면 바로 송금 화면으로 이동합니다",
    paypayCleanLabel: "PayPay로 송금하기",
    lineCardTitle: "총무 LINE 추가하기",
    lineCardDefaultDesc: "당일 연락이나 문의사항은 총무 LINE으로 편하게 보내주세요!",
    lineAddButton: "LINE 친구 추가",
    lineSectionSetupTitle: "총무 LINE 추가 카드 (비워두면 비표시)",
    lineUrlLabel: "LINE 친구 추가 URL 또는 LINE ID",
    lineUrlPlaceholder: "예: https://line.me/ti/p/... 또는 LINE ID",
    lineNoteLabel: "안내 문구 (선택)",
    lineNotePlaceholder: "예: 지각이나 문의사항은 여기로 연락해 주세요!",
    lineSavedHint: "LINE 설정이 저장되었습니다",
    qrTapToEnlarge: "QR 확대",
    qrModalTitle: "이벤트 초대 QR 코드",
    qrModalDesc: "휴대폰 카메라로 스캔하면 이 모임 페이지로 바로 접속됩니다.",
    organizerPanelTitle: "총무 메뉴",
    organizerPanelHint: "링크 복사·CSV·배경 테마·레이아웃·총금액 표시 설정은 총무 모드에서 사용할 수 있습니다.",
    defaultFeeLabel: "1인당 기본 회비",
    currencyLabel: "통화",
    membersSectionTitle: "참여자 명단 (선택 · 링크에서 직접 등록 가능)",
    membersSectionDesc: "미리 입력해 두거나, 비워 두고 링크를 공유해 참가자들이 직접 이름을 기록하게 할 수 있습니다.",
    quickAddLabel: "빠른 일괄 추가 (줄바꿈 또는 쉼표 구분)",
    quickAddPlaceholder: "김민수\n이서연\n박지훈",
    quickAddButton: "명단에 추가",
    memberNamePlaceholder: "이름",
    memberAmountPlaceholder: "금액",
    addSingleMember: "1명 추가",
    memberCountUnit: "명",
    totalExpected: "총 수금 예정액",
    customAmountBadge: "개별 금액",
    paymentGuideSectionTitle: "송금 계좌 / PayPay 안내 (선택)",
    paymentGuideSectionDesc: "친구들이 원클릭 복사해서 바로 송금할 수 있게 표시됩니다.",
    bankInfoLabel: "은행 계좌 정보",
    bankInfoPlaceholder: "예: 카카오뱅크 3333-01-1234567 홍길동",
    paypayInfoLabel: "PayPay ID / 송금 링크",
    paypayInfoPlaceholder: "예: PayPay ID: gildong 또는 https://qr.paypay.ne.jp/...",
    paymentNoteLabel: "안내 메모",
    paymentNotePlaceholder: "예: 입금자명에 본인 이름을 적어주세요. 당일 현금도 가능합니다.",
    pinSectionTitle: "총무용 4자리 PIN",
    pinSectionDesc: "최종 입금 확인과 명단/금액 수정을 위한 4자리 숫자 비밀번호입니다.",
    pinLabel: "4자리 숫자",
    pinPlaceholder: "예: 1234",
    createSubmitButton: "수금 URL 생성하기",
    creatingButton: "생성 중...",
    errTitleRequired: "모임명을 입력해 주세요.",
    errPinInvalid: "총무용 PIN은 숫자 4자리로 입력해 주세요.",
    errMembersRequired: "참여자를 1명 이상 추가해 주세요.",
    errWrongPin: "PIN 번호가 일치하지 않습니다.",
    errTooManyAttempts: "시도 횟수가 너무 많습니다. 잠시 후 다시 시도해 주세요.",
    errNotFound: "모임을 찾을 수 없습니다.",
    errGeneric: "오류가 발생했습니다. 다시 시도해 주세요.",
    progressTitle: "전체 수금 현황",
    collectedOfTotal: "수금액 / 총액",
    confirmedLabel: "완료",
    reportedLabel: "확인대기",
    unpaidLabel: "미납",
    allLabel: "전체",
    searchPlaceholder: "이름 검색...",
    paymentInfoCardTitle: "송금 안내",
    bankTransferTitle: "계좌이체",
    paypayTitle: "PayPay",
    noteTitle: "안내",
    openLink: "열기",
    copy: "복사",
    csvDownload: "CSV 다운로드",
    refresh: "새로고침",
    organizerMode: "총무 모드",
    organizerModeActive: "총무 모드 활성화",
    unlockOrganizer: "총무 PIN 입력",
    lockOrganizer: "총무 모드 잠그기",
    pinModalTitle: "총무 인증",
    pinModalDesc: "모임 생성 시 설정한 4자리 PIN을 입력해 주세요.",
    unlockButton: "잠금 해제",
    selfRegisterTitle: "내 이름 직접 등록하기",
    selfRegisterDesc: "본인 이름을 입력하고 '미납' 또는 '송금 완료'를 선택해 등록하세요.",
    selfRegisterNameLabel: "참가자 이름",
    selfRegisterNamePlaceholder: "예: 김민수",
    selfRegisterStatusLabel: "납부 상태",
    selfRegisterSubmit: "등록하기",
    selfRegisterSubmitting: "등록 중...",
    selfRegisterSuccess: "등록되었습니다!",
    statusChoiceUnpaid: "미납",
    statusChoicePaid: "송금 완료",
    errNameRequired: "이름을 입력해 주세요.",
    tapToReportHint: "이미 등록된 본인 이름을 누르면 '미납 / 송금 완료'를 언제든 변경할 수 있어요",
    reportButton: "상태 선택",
    reportedWaitingHint: "총무 확인 대기 중",
    editReport: "상태 변경",
    reportModalTitle: "납부 상태 선택",
    reportModalDesc: "'미납' 또는 '송금 완료'를 선택하고 저장해 주세요.",
    paymentMethodLabel: "송금 수단 (선택)",
    commentLabel: "PayPay 표시 이름 (예: 지노)",
    commentPlaceholder: "PayPay 표시 이름을 입력해 주세요",
    submitReportButton: "송금 완료 신고하기",
    saveStatusButton: "상태 저장하기",
    cancelReportButton: "미납으로 변경",
    alreadyConfirmedNote: "총무의 최종 송금 확인이 완료되었습니다.",
    confirmPaymentButton: "확인 완료 처리 ✅",
    confirmedCheckBadge: "확인 완료 ✅",
    markUnpaidButton: "미납으로 변경",
    unconfirmButton: "확인대기로 되돌리기",
    directConfirmButton: "확인 완료 ✅",
    editMemberTitle: "참여자 수정",
    addMemberModalTitle: "참여자 추가",
    editEventModalTitle: "모임 정보 수정",
    deleteMemberConfirm: "이 참여자를 명단에서 삭제할까요?",
    emptyFilterResult: "해당 조건의 참여자가 없습니다.",
    status: {
      unpaid: "미납",
      reported: "송금 완료 (확인대기)",
      confirmed: "확인 완료",
    },
    methods: {
      "": "선택 안 함",
      paypay: "PayPay",
      bank: "계좌이체",
      cash: "현금",
      other: "기타",
    },
    shareBannerTitle: "수금 페이지가 생성되었습니다!",
    shareBannerDesc: "아래 링크를 복사해 단톡방이나 친구들에게 공유해 보세요.",
    notFoundTitle: "모임을 찾을 수 없습니다",
    notFoundDesc: "링크가 잘못되었거나 존재하지 않는 모임입니다.",
    backHome: "홈으로 돌아가기",
  },
  en: {
    appName: "Kaihi",
    appTagline: "Frictionless group fee tracker",
    createNew: "New Event",
    copyLink: "Copy Link",
    copied: "Copied",
    share: "Share",
    cancel: "Cancel",
    save: "Save",
    close: "Close",
    delete: "Delete",
    edit: "Edit",
    add: "Add",
    loading: "Loading...",
    installApp: "Add to Home Screen",
    installAppHintIos: "Tap Safari's Share button (□↑) → 'Add to Home Screen' to install.",
    heroBadge: "2-step verification for stress-free collection",
    heroTitle: "Collect group fees\nwithout the spreadsheet.",
    heroSubtitle:
      "Share one link. Friends report payment with zero login, and the organizer confirms actual deposits with a 4-digit PIN.",
    step1Title: "1. Organizer Creates Link",
    step1Desc: "Set fees, member list, bank/PayPay info, and a 4-digit PIN",
    step2Title: "2. Friends Report Payment",
    step2Desc: "No login needed — tap your name to report & leave a note",
    step3Title: "3. Organizer Confirms ✅",
    step3Desc: "Match real deposits and confirm with a single tap",
    recentEvents: "Recent Events",
    noRecentEvents: "No recent events yet. Create your first one below.",
    organizerBadge: "Host",
    formTitle: "Create Collection Page",
    formSubtitle: "Fill in the details to generate a shareable link for your group.",
    eventNameLabel: "Event Name",
    eventNamePlaceholder: "e.g. Year-End Party 2026",
    eventDateLabel: "Date (Optional)",
    eventDatePlaceholder: "e.g. 2026-12-18",
    eventTimeLabel: "Time (Optional)",
    eventTimePlaceholder: "e.g. 19:00 - 22:00",
    locationLabel: "Venue / Address (Optional)",
    locationPlaceholder: "e.g. Shibuya Izakaya 3F",
    locationUrlLabel: "Google Maps URL (Optional — button shown only when set)",
    locationUrlPlaceholder: "e.g. https://maps.app.goo.gl/...",
    openMapButton: "Open Map",
    descriptionLabel: "Event Details (Optional)",
    descriptionPlaceholder: "e.g. Let's celebrate the end of the year together! ✨",
    coverSectionLabel: "Event Illustration Cover",
    covers: {
      none: "None",
      bonenkai: "Year-End Toast",
      dinner: "Dinner & Drinks",
      cafe: "Cafe & Brunch",
      bbq: "BBQ & Outdoor",
      birthday: "Celebration",
      trip: "Group Trip",
    },
    uploadCoverButton: "Upload Custom Image",
    uploadingCover: "Processing...",
    removeUploadedCover: "Remove Image",
    customCoverBadge: "Custom",
    errImageUpload: "Could not process image. Please try another photo.",
    cropModalTitle: "Adjust Image Crop",
    cropModalDesc: "Drag to reposition and use the slider to zoom in or out.",
    cropZoomLabel: "Zoom",
    cropReset: "Reset",
    cropApply: "Apply Crop",
    deleteEventButton: "Permanently Delete Event",
    deletingEvent: "Deleting...",
    deleteEventDesc: "Deleting this event permanently removes all participant data and any uploaded cover image.",
    deleteEventConfirm: "Are you sure you want to permanently delete this event?\nAll participant data and uploaded images will be erased and cannot be recovered.",
    themeSectionLabel: "Background Theme (Animated Pastel)",
    themes: {
      default: "Clean",
      sakura: "Sakura",
      ocean: "Mint",
      sunset: "Peach",
      lavender: "Lavender",
      sparkle: "Sparkle✨",
    },
    genderOption: "Enable gender selection",
    genderHint: "Gender (optional, organizer only)",
    selfCheckIn: "Allow participant check-in",
    selfCheckInHint: "Anyone with the link can see attendance and check in any participant. Only organizers can undo check-ins.",
    confirmCheckIn: "Check in under this name? Only the organizer can undo this.",
    checkIn: "Check in",
    attended: "Checked in",
    undoAttendance: "Undo check-in",
    male: "Male",
    female: "Female",
    unspecified: "Unspecified",
    expandList: "Show all",
    collapseList: "Show first 10",
    hideAmountsLabel: "Hide total amount",
    hideAmountsDesc: "Hide total collected money in progress card and show headcount only.",
    amountsHiddenNote: "Amounts hidden (headcount only)",
    sectionOrderLabel: "Reorder Page Sections",
    sectionNames: {
      register: "Register Your Name",
      payment: "Payment Details",
      members: "Participants",
      progress: "Collection Progress",
      line: "Host LINE",
      game: "Event Tools",
    },
    moveUp: "Up",
    moveDown: "Down",
    gameCardTitle: "Party Game",
    gameCardDesc: "Play a 60fps physics Marble Roulette race with everyone on the participant list!",
    gameCardButton: "Play Marble Roulette",
    paypayTapHint: "Tap PayPay to open the payment page directly",
    paypayCleanLabel: "Send via PayPay",
    lineCardTitle: "Add Host on LINE",
    lineCardDefaultDesc: "Reach out to the organizer on LINE for questions or day-of updates!",
    lineAddButton: "Add on LINE",
    lineSectionSetupTitle: "Host LINE Card (Hidden when empty)",
    lineUrlLabel: "LINE Friend Link or LINE ID",
    lineUrlPlaceholder: "e.g. https://line.me/ti/p/... or LINE ID",
    lineNoteLabel: "Short Note (Optional)",
    lineNotePlaceholder: "e.g. Message me here if you're running late!",
    lineSavedHint: "LINE settings saved",
    qrTapToEnlarge: "Enlarge QR",
    qrModalTitle: "Event Invite QR Code",
    qrModalDesc: "Scan with your phone camera to open this event page.",
    organizerPanelTitle: "Host Controls",
    organizerPanelHint: "Link sharing, CSV, themes, layout order, and amount privacy are in Host Mode.",
    defaultFeeLabel: "Fee per Person",
    currencyLabel: "Currency",
    membersSectionTitle: "Participants (Optional — Self-Registration Supported)",
    membersSectionDesc: "Pre-add names or leave blank so friends can register their own names via the link.",
    quickAddLabel: "Quick Add (newline or comma separated)",
    quickAddPlaceholder: "Alex\nKenji\nMina",
    quickAddButton: "Add to List",
    memberNamePlaceholder: "Name",
    memberAmountPlaceholder: "Amount",
    addSingleMember: "Add Row",
    memberCountUnit: "people",
    totalExpected: "Total Expected",
    customAmountBadge: "Custom",
    paymentGuideSectionTitle: "Payment Instructions (Optional)",
    paymentGuideSectionDesc: "Shown with one-tap copy buttons so friends can pay easily.",
    bankInfoLabel: "Bank Account Details",
    bankInfoPlaceholder: "e.g. MUFG Shibuya Branch, Ordinary 1234567, TARO TANAKA",
    paypayInfoLabel: "PayPay ID / Link",
    paypayInfoPlaceholder: "e.g. PayPay ID: taro_pay or https://qr.paypay.ne.jp/...",
    paymentNoteLabel: "Notes",
    paymentNotePlaceholder: "e.g. Please include your name in the transfer memo.",
    pinSectionTitle: "Organizer 4-Digit PIN",
    pinSectionDesc: "Protects final confirmation and editing actions.",
    pinLabel: "4-digit number",
    pinPlaceholder: "e.g. 1234",
    createSubmitButton: "Create Shareable URL",
    creatingButton: "Creating...",
    errTitleRequired: "Please enter an event name.",
    errPinInvalid: "PIN must be exactly 4 digits.",
    errMembersRequired: "Please add at least one participant.",
    errWrongPin: "Incorrect PIN.",
    errTooManyAttempts: "Too many attempts. Please try again in a few minutes.",
    errNotFound: "Event not found.",
    errGeneric: "Something went wrong. Please try again.",
    progressTitle: "Collection Progress",
    collectedOfTotal: "Collected / Total",
    confirmedLabel: "Confirmed",
    reportedLabel: "Pending",
    unpaidLabel: "Unpaid",
    allLabel: "All",
    searchPlaceholder: "Search name...",
    paymentInfoCardTitle: "Payment Details",
    bankTransferTitle: "Bank Transfer",
    paypayTitle: "PayPay",
    noteTitle: "Note",
    openLink: "Open",
    copy: "Copy",
    csvDownload: "Export CSV",
    refresh: "Refresh",
    organizerMode: "Host Mode",
    organizerModeActive: "Host Mode Active",
    unlockOrganizer: "Enter Host PIN",
    lockOrganizer: "Lock Host Mode",
    pinModalTitle: "Organizer Unlock",
    pinModalDesc: "Enter the 4-digit PIN set when this event was created.",
    unlockButton: "Unlock",
    selfRegisterTitle: "Register Your Name",
    selfRegisterDesc: "Enter your name and choose 'Unpaid' or 'Paid' to add yourself.",
    selfRegisterNameLabel: "Your Name",
    selfRegisterNamePlaceholder: "e.g. Alex",
    selfRegisterStatusLabel: "Payment Status",
    selfRegisterSubmit: "Register",
    selfRegisterSubmitting: "Saving...",
    selfRegisterSuccess: "Registered!",
    statusChoiceUnpaid: "Unpaid",
    statusChoicePaid: "Paid",
    errNameRequired: "Please enter your name.",
    tapToReportHint: "Tap your name below anytime to switch between Unpaid and Paid",
    reportButton: "Update Status",
    reportedWaitingHint: "Waiting for host check",
    editReport: "Update Status",
    reportModalTitle: "Update Payment Status",
    reportModalDesc: "Choose Unpaid or Paid and save.",
    paymentMethodLabel: "Payment Method (Optional)",
    commentLabel: "PayPay Display Name (e.g. Jino)",
    commentPlaceholder: "Please enter your PayPay display name",
    submitReportButton: "Submit Payment Report",
    saveStatusButton: "Save Status",
    cancelReportButton: "Set to Unpaid",
    alreadyConfirmedNote: "Payment has been confirmed by the organizer.",
    confirmPaymentButton: "Confirm Paid ✅",
    confirmedCheckBadge: "Confirmed ✅",
    markUnpaidButton: "Set Unpaid",
    unconfirmButton: "Back to Pending",
    directConfirmButton: "Confirm Paid ✅",
    editMemberTitle: "Edit Participant",
    addMemberModalTitle: "Add Participant",
    editEventModalTitle: "Edit Event Details",
    deleteMemberConfirm: "Remove this participant from the list?",
    emptyFilterResult: "No participants match this filter.",
    status: {
      unpaid: "Unpaid",
      reported: "Paid (Pending)",
      confirmed: "Confirmed",
    },
    methods: {
      "": "Not specified",
      paypay: "PayPay",
      bank: "Bank Transfer",
      cash: "Cash",
      other: "Other",
    },
    shareBannerTitle: "Collection link is ready!",
    shareBannerDesc: "Share this link in your group chat so everyone can report payment.",
    notFoundTitle: "Event Not Found",
    notFoundDesc: "The link may be invalid or the event does not exist.",
    backHome: "Back to Home",
  },
};

export function formatMoney(amount: number, currency: CurrencyCode): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  const formatted = safe.toLocaleString("en-US");
  if (currency === "KRW") return `₩${formatted}`;
  if (currency === "USD") return `$${formatted}`;
  return `¥${formatted}`;
}

export function formatShortDateTime(iso: string | null, locale: Locale): string {
  if (!iso) return "";
  try {
    const d = new Date(iso);
    const loc = locale === "ja" ? "ja-JP" : locale === "ko" ? "ko-KR" : "en-US";
    return d.toLocaleString(loc, {
      month: "numeric",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

export function extractFirstUrl(text: string): string | null {
  const match = text.match(/https?:\/\/[^\s]+/i);
  return match ? match[0] : null;
}

const WEEKDAYS: Record<Locale, string[]> = {
  ja: ["日", "月", "火", "水", "木", "金", "土"],
  ko: ["일", "월", "화", "수", "목", "금", "토"],
  en: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
};

export function formatEventDateWithWeekday(dateStr: string, locale: Locale): string {
  const m = dateStr.trim().match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (!m) return dateStr;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  const dt = new Date(y, mo - 1, d);
  if (Number.isNaN(dt.getTime())) return dateStr;
  const wd = WEEKDAYS[locale][dt.getDay()];
  return `${y}-${String(mo).padStart(2, "0")}-${String(d).padStart(2, "0")} (${wd})`;
}
