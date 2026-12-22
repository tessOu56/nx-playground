import { formatMoneyFrom, type IsoCurrency } from '../money/currency';

export type DemoLocale = 'zh-TW' | 'en' | 'ja';

export function isEnLocale(locale: string | undefined): boolean {
  return locale === 'en';
}

export function isJaLocale(locale: string | undefined): boolean {
  return locale === 'ja';
}

function t(
  locale: string | undefined,
  zh: string,
  en: string,
  ja?: string
): string {
  if (isJaLocale(locale)) return ja ?? en;
  if (isEnLocale(locale)) return en;
  return zh;
}

export function demoCopy(locale: string | undefined) {
  return {
    siteName: t(
      locale,
      'Metalcraft 活動 · Plinth',
      'Metalcraft Events · Plinth',
      'Metalcraft 活動 · Plinth'
    ),
    navEvents: t(locale, '展覽', 'Exhibitions', '展覧会'),
    navTickets: t(locale, '我的票券', 'My tickets', 'マイチケット'),
    navLine: t(locale, 'LINE', 'LINE', 'LINE'),
    logout: t(locale, '登出', 'Log out', 'ログアウト'),
    navAccount: t(locale, '帳號', 'Account', 'アカウント'),
    signIn: t(locale, '登入', 'Sign in', 'ログイン'),
    upcoming: t(locale, '即將開始', 'Upcoming', '開催予定'),
    upcomingLead: t(
      locale,
      '搜尋台北與東京的展覽，打開詳情後再到官方頁面或 LINE 確認。',
      'Search exhibitions in Taipei and Tokyo, then open the official page or ask on LINE.',
      '台北と東京の展覧会を探し、公式ページか LINE で確認します。'
    ),
    eventCount: (n: number) =>
      t(locale, `${n} 筆`, `${n} listings`, `${n} 件`),
    viewSessions: t(locale, '查看會期', 'View dates', '会期を見る'),
    speakers: t(locale, '相關', 'Related', '関連'),
    speakerCount: (n: number) =>
      t(locale, `${n} 位`, `${n} people`, `${n} 人`),
    venue: t(locale, '場地', 'Venue', '会場'),
    when: t(locale, '會期', 'Dates', '会期'),
    price: t(locale, '入場', 'Admission', '料金'),
    organizer: t(locale, '主辦', 'Organizer', '主催'),
    location: t(locale, '地點', 'Location', '場所'),
    city: t(locale, '城市', 'City', '都市'),
    faq: t(locale, '常見問題', 'FAQ', 'よくある質問'),
    about: t(locale, '介紹', 'About', '紹介'),
    openOsm: t(
      locale,
      '在 OpenStreetMap 開啟',
      'Open in OpenStreetMap',
      'OpenStreetMap で開く'
    ),
    mapTitle: t(locale, '場地地圖', 'Venue map', '会場マップ'),
    guestSignup: t(
      locale,
      '可直接瀏覽，不必先登入。',
      'Browse without signing in.',
      'ログインしなくても閲覧できます。'
    ),
    breadcrumb: t(locale, '展覽 / 詳情', 'Exhibitions / Detail', '展覧会 / 詳細'),
    browseOthers: t(
      locale,
      '瀏覽其他展覽',
      'Browse other exhibitions',
      'ほかの展覧会を見る'
    ),
    loadError: t(
      locale,
      '目前無法載入展覽',
      'Exhibitions could not be loaded',
      '展覧会を読み込めません'
    ),
    loadErrorHint: t(
      locale,
      '請稍後再試，或改從 LINE 問機器人。',
      'Try again shortly, or ask the LINE bot.',
      'しばらくしてから再試行するか、LINE で聞いてください。'
    ),
    notFound: t(
      locale,
      '查無此展覽',
      'Exhibition not found',
      '展覧会が見つかりません'
    ),
    notFoundHint: t(
      locale,
      '連結可能已過期。回到目錄再找一次。',
      'This link may be out of date. Go back to the catalog.',
      'リンクが古い可能性があります。一覧に戻ってください。'
    ),
    pageNotFound: t(locale, '找不到這個頁面', 'Page not found', 'ページが見つかりません'),
    pageNotFoundHint: t(
      locale,
      '這個網址不存在，或已經從公開站拿掉。',
      'This address does not exist, or it was removed from the public site.',
      'この URL は存在しないか、公開サイトから削除されています。'
    ),
    retry: t(locale, '重試', 'Retry', '再試行'),
    emptyCatalog: t(
      locale,
      '目前沒有可顯示的展覽',
      'No exhibitions to show',
      '表示できる展覧会がありません'
    ),
    emptyCatalogHint: t(
      locale,
      '稍後再回來，或在 LINE 問最近的檔期。',
      'Check back later, or ask on LINE for current dates.',
      'あとでもう一度確認するか、LINE で会期を聞いてください。'
    ),
    emptyVisitOpenThatDay: t(
      locale,
      '沒有確認當天開館的展覽',
      'No exhibitions confirmed open on this date',
      'この日に開館が確認できた展覧会はありません'
    ),
    emptyVisitOpenThatDayHint: t(
      locale,
      '可能落在休館日、週休，或我們尚未取得開館時段。可改看仍在展期內的檔期。',
      'They may be closed that day, on a regular weekly closure, or we have not confirmed opening hours yet. You can view exhibitions still within their run dates instead.',
      '休館日・定休日、または開館情報が未確認の可能性があります。会期中の展覧会表示に切り替えられます。'
    ),
    viewExhibitionsWithinRun: t(
      locale,
      '查看在展期內的展覽',
      'View exhibitions running on this date',
      '会期中の展覧会を見る'
    ),
    demoBannerTitle: t(
      locale,
      '標示示範',
      'Labelled demo',
      'デモ（表記あり）'
    ),
    demoBannerBody: t(
      locale,
      '目錄含樣本列與開放資料摘要。入場與開放時間以官方頁面為準。',
      'The catalog includes sample rows and open-data summaries. Confirm hours and admission on the official page.',
      'カタログにはサンプル行とオープンデータの要約があります。開館と料金は公式ページで確認してください。'
    ),
    checkoutBannerTitle: t(
      locale,
      '可報名',
      'Open for registration',
      '申込受付中'
    ),
    checkoutBannerBody: t(
      locale,
      '此處模擬報名，不會扣款；票價為現場費用。',
      'Registration is simulated here—no charge; admission is paid on site.',
      'ここでは申込みを模擬します。課金はなく、料金は現地払いです。'
    ),
    checkoutTitle: t(locale, '可報名', 'Open for registration', '申込受付中'),
    checkoutLead: t(
      locale,
      '選好場次與票種後即可報名。此處模擬報名，不會扣款。',
      'Choose a session and ticket type to register. Registration here is simulated—no charge.',
      '回と券種を選ぶと申し込めます。ここでの申込みは模擬で、課金はありません。'
    ),
    checkoutExternalTitle: t(
      locale,
      '外部展覽',
      'External exhibition',
      '外部展覧会'
    ),
    checkoutExternalLead: t(
      locale,
      '這檔展覽不在本站報名或購票。請到官方頁面確認開放時間與入場。',
      'This exhibition is not registered or ticketed here. Confirm hours and admission on the official page.',
      'この展覧会は当サイトでは申込・販売しません。開館と入場は公式ページで確認してください。'
    ),
    checkoutNotifySelectSession: t(
      locale,
      '請先選擇場次',
      'Choose a session first',
      '先に回を選んでください'
    ),
    checkoutNotifySelectSessionHint: t(
      locale,
      '選好場次後即可登記開賣通知。此階段不會發票或 QR。',
      'After choosing a session you can register for an on-sale notice. No ticket or QR is issued yet.',
      '回を選ぶと発売通知を登録できます。この段階ではチケットや QR は発行されません。'
    ),
    checkoutWaitlistSelectSessionHint: t(
      locale,
      '選好場次後即可登記候補。候補只登記通知，不會先發票或 QR。',
      'After choosing a session you can join the waitlist. Waitlist signup is notice-only—no ticket or QR yet.',
      '回を選ぶとキャンセル待ちを登録できます。通知のみで、チケットや QR はまだ発行されません。'
    ),
    checkoutSelectTicketsTitle: t(
      locale,
      '可報名',
      'Open for registration',
      '申込受付中'
    ),
    checkoutSelectTicketsHint: t(
      locale,
      '選擇場次後即可查看可報名的票種',
      'Choose a session to see ticket types you can register for',
      '回を選ぶと申し込める券種が表示されます'
    ),
    checkoutPaymentApplied: t(
      locale,
      '現場付費是唯一付款方式，已直接帶入。入場時再付款，這裡不會扣款。',
      'Pay on site is the only payment method, and it is already selected. You pay at the door—nothing is charged here.',
      '現地払いが唯一の支払い方法で、すでに選択済みです。入場時に支払い、ここでは課金されません。'
    ),
    checkoutNoTicketsHint: t(
      locale,
      '此場次目前沒有可報名的票種，請聯繫主辦方確認',
      'This session has no ticket types open for registration. Ask the organizer.',
      'この回に申し込める券種がありません。主催者に確認してください。'
    ),
    checkoutIdentityOptional: t(
      locale,
      '模擬報名不必先登入。',
      'Demo registration does not require sign-in.',
      '模擬申込にログインは不要です。'
    ),
    checkoutIdentityOptionalBind: t(
      locale,
      '若要把訂單綁到帳號，可在此用 LINE 登入。',
      'Sign in with LINE here if you want the order tied to your account.',
      '注文をアカウントに紐づける場合は、ここで LINE ログインできます。'
    ),
    checkoutIdentityLoading: t(
      locale,
      '正在確認參加者身分',
      'Checking attendee identity',
      '参加者情報を確認しています'
    ),
    checkoutCtaLoadingIdentity: t(
      locale,
      '載入身分中…',
      'Loading identity…',
      '本人確認中…'
    ),
    registerCtaTitle: t(locale, '報名參加', 'Register', '申し込む'),
    registerCtaHint: t(
      locale,
      'Metalcraft 主辦活動：免費或現場付費。此處模擬報名，不會扣款；票價為現場費用。',
      'Metalcraft-hosted: free or pay on site. Registration here is simulated—no charge; admission is paid on site.',
      'Metalcraft 主催：無料または現地払い。ここでは申込みを模擬し、課金はありません。料金は現地払いです。'
    ),
    registerCtaButton: t(locale, '前往報名', 'Register now', '申し込みへ'),
    checkoutRegisterCtaLabel: t(locale, '參加', 'Register', '参加する'),
    checkoutRegisterSelectionHint: t(
      locale,
      '請先在上方選取場次與票數，並選擇付款方式，即可繼續報名',
      'Select a session, ticket quantity, and payment method above to continue.',
      '上で日時・枚数・支払い方法を選ぶと申し込みできます。'
    ),
    checkoutRegisterSelectionHintFree: t(
      locale,
      '請先在上方選取場次與票數，即可繼續免費報名',
      'Select a session and ticket quantity above to complete free registration.',
      '上で日時と枚数を選ぶと無料申込を続けられます。'
    ),
    checkoutFreeRegistrationNote: t(
      locale,
      '免費報名：確認後會發電子票，無需現場付費或選擇付款方式。',
      'Free registration: you’ll receive an e-ticket after confirming—no pay-on-site step.',
      '無料申込：確定後に電子チケットを発行します。現地払いや支払い方法の選択は不要です。'
    ),
    checkoutSubmitFailed: t(
      locale,
      '報名沒有成立。場次與票數都還在，請再試一次。',
      'Registration was not created. Your session and tickets are still selected. Try again.',
      '申込は成立していません。日時と枚数はそのままです。もう一度お試しください。'
    ),
    checkoutOrderTotalFree: t(locale, '免費', 'Free', '無料'),
    orderReceiptTitle: t(locale, '報名確認', 'Registration confirmed', '申込確認'),
    orderReceiptLead: t(
      locale,
      '這是示範報名回執。重新整理後仍可在此查看票號。',
      'This is a demo registration receipt. Reload this page to find the ticket number again.',
      'これはデモ申込の控えです。再読み込みしても券番号を確認できます。'
    ),
    orderReceiptFree: t(
      locale,
      '免費報名已完成，電子票已發放。無需付款。',
      'Free registration is complete and the e-ticket is issued. No payment is due.',
      '無料申込が完了し、電子チケットを発行しました。支払いは不要です。'
    ),
    orderReceiptNextFree: t(
      locale,
      '入場時出示 QR。重新整理或用這張訂單連結打開，仍可看到同一張票。',
      'Show the QR code at entry. Reload or reopen this order link to see the same ticket.',
      '入場時に QR を提示してください。再読み込みするか、この注文リンクを開き直すと同じチケットを確認できます。'
    ),
    orderSettlementFree: t(locale, '免費報名', 'Free registration', '無料申込'),
    orderNoPayment: t(locale, '無需付款', 'No payment due', '支払い不要'),
    orderReceiptPayOnSite: t(
      locale,
      '報名已成立。入場時再付款，這裡不會扣款。',
      'Registration is confirmed. Pay at entry—nothing is charged here.',
      '申込は成立しました。入場時に支払い、ここでは課金されません。'
    ),
    orderPayOnSitePending: t(
      locale,
      '入場時付款',
      'Pay at entry',
      '入場時に支払い'
    ),
    orderPayOnSiteMethod: t(locale, '現場付費', 'Pay on site', '現地払い'),
    orderShowQr: t(locale, '出示 QR 入場券', 'Show entry QR', '入場用 QR を提示'),
    orderScanCheckIn: t(locale, '掃描簽到', 'Scan to check in', 'スキャンして受付'),
    showQrTitle: t(locale, '出示入場券', 'Show your ticket', '入場券を提示'),
    showQrLead: t(
      locale,
      '入場時請向工作人員出示這個 QR。這頁只負責出示，不會要求你掃描。',
      'Show this QR to staff at entry. This page is only for showing the code.',
      '入場時にスタッフへこの QR を提示してください。このページは提示専用です。'
    ),
    showQrHint: t(
      locale,
      '請把螢幕亮度調高，並讓整個碼都出現在畫面中。',
      'Turn the screen brightness up and keep the whole code on screen.',
      '画面の明るさを上げ、コード全体を表示してください。'
    ),
    scanTitle: t(locale, '掃描簽到', 'Scan to check in', 'スキャンして受付'),
    scanLead: t(
      locale,
      '這頁給工作人員核對來賓出示的票。掃描 QR，或輸入票號後開啟核對頁。',
      'Staff use this page to check a ticket the guest shows. Scan the QR, or enter the ticket number.',
      'スタッフが来場者の提示した券を確認するページです。QR を読むか、券番号を入力してください。'
    ),
    scanTicketLabel: t(locale, '票號或 QR 連結', 'Ticket number or QR link', '券番号または QR のリンク'),
    scanSubmit: t(locale, '核對這張票', 'Check this ticket', 'この券を確認'),
    scanCameraHint: t(
      locale,
      '若瀏覽器允許相機，可直接掃描。不能掃描時，改輸入票號。',
      'If the browser allows the camera, scan the code. Otherwise enter the ticket number.',
      'ブラウザがカメラを許可すればスキャンできます。できない場合は券番号を入力してください。'
    ),
    scanGuestHint: t(
      locale,
      '來賓請回到訂單，使用「出示 QR 入場券」。',
      'Guests should go back to the order and use Show entry QR.',
      '来場者は注文に戻り、「入場用 QR を提示」を使ってください。'
    ),
    orderTicketKinds: (kinds: number, tickets: number) =>
      t(
        locale,
        `共 ${kinds} 種票券，總計 ${tickets} 張`,
        `${kinds} ticket type${kinds === 1 ? '' : 's'}, ${tickets} ticket${tickets === 1 ? '' : 's'}`,
        `券種 ${kinds}、合計 ${tickets} 枚`
      ),
    ticketNumber: t(locale, '票號', 'Ticket number', '券番号'),
    ticketIssued: t(locale, '已發放', 'Issued', '発行済み'),
    ticketsPendingDetail: t(
      locale,
      '票種上架後開放報名',
      'Registration opens when ticket types are published',
      '券種公開後に申込受付'
    ),
    notifyOnSaleTitle: t(
      locale,
      '尚未開賣',
      'Not on sale yet',
      'まだ発売前'
    ),
    notifyOnSaleBody: t(
      locale,
      '目前尚未開賣。登記後會在票種上架時通知您，此階段不會發票或 QR 入場券。',
      'Tickets are not on sale yet. Leave your interest to get a notice when sales open—no ticket or QR is issued at this step.',
      'まだ発売前です。発売開始時に通知します。この段階ではチケットや QR は発行されません。'
    ),
    notifyWaitlistTitle: t(
      locale,
      '已額滿可候補',
      'Sold out — waitlist open',
      '満席・キャンセル待ち可'
    ),
    notifyWaitlistBody: t(
      locale,
      '目前無可購買席次。候補僅登記通知；確認釋出席次後才會發票與 QR。候補名額不等於可購庫存。',
      'No seats available to purchase. Waitlist signup is notice-only; a ticket and QR are issued only after a seat is confirmed—not as purchasable stock.',
      '購入可能な席がありません。キャンセル待ちは通知のみで、席が確定してからチケットと QR を発行します。'
    ),
    notifyOnSaleButton: t(
      locale,
      '登記開賣通知',
      'Notify me when on sale',
      '発売通知を登録'
    ),
    notifyWaitlistButton: t(locale, '登記候補', 'Join waitlist', 'キャンセル待ち登録'),
    notifySimulatedOnly: t(
      locale,
      '模擬登記，不會發送通知。',
      'Simulated signup — no notification will be sent.',
      '模擬登録です。通知は送信されません。'
    ),
    notifyOnSaleConfirmed: t(
      locale,
      '模擬登記，不會發送通知。票種上架前不會發票或 QR。',
      'Simulated signup — no notification will be sent. No ticket or QR until sales open.',
      '模擬登録です。通知は送信されません。発売まではチケットや QR は発行されません。'
    ),
    notifyWaitlistConfirmed: t(
      locale,
      '模擬登記，不會發送通知。尚未取得席次。',
      'Simulated signup — no notification will be sent. No seat yet.',
      '模擬登録です。通知は送信されません。席はまだ確保されていません。'
    ),
    demoEventsTitle: t(locale, '示範活動', 'Demo events', 'デモイベント'),
    demoEventsHint: t(
      locale,
      '這些是功能示範，不列入台北、東京展覽目錄。',
      'These rows demonstrate features and are listed apart from the Taipei and Tokyo exhibition catalog.',
      '機能デモ用です。台北・東京の展覧会一覧には含めません。'
    ),
    eventStatusEnded: (date: string) =>
      t(
        locale,
        `活動已於 ${date} 結束`,
        `This event ended on ${date}`,
        `このイベントは ${date} に終了しました`
      ),
    eventStatusSaleEnded: t(
      locale,
      '報名已截止，活動尚未舉行',
      'Registration is closed. The event has not taken place yet.',
      '受付は終了しています。イベントはまだ開催されていません。'
    ),
    eventStatusOngoing: t(
      locale,
      '活動進行中',
      'This event is in progress',
      'このイベントは開催中です'
    ),
    eventStatusUpcoming: (date: string) =>
      t(
        locale,
        `活動尚未舉行，開始日 ${date}`,
        `This event has not started. It begins on ${date}.`,
        `このイベントはまだ開催されていません。開始日は ${date} です。`
      ),
    category: {
      exhibition: t(locale, '展覽', 'Exhibition', '展覧会'),
      workshop: t(locale, '工作坊', 'Workshop', 'ワークショップ'),
      talk: t(locale, '講座', 'Talk', 'トーク'),
      market: t(locale, '市集', 'Market', 'マーケット'),
      jewelry: t(locale, '珠寶金工', 'Jewelry and metalwork', 'ジュエリー・金工'),
      preview: t(locale, '預展', 'Preview', 'プレビュー'),
      backend: t(locale, '後端', 'Backend', 'バックエンド'),
      community: t(locale, '社群', 'Community', 'コミュニティ'),
      outdoor: t(locale, '戶外', 'Outdoor', '屋外'),
      engineering: t(locale, '工程', 'Engineering', 'エンジニアリング'),
      craft: t(locale, '工藝', 'Craft', '工芸'),
      design: t(locale, '設計', 'Design', 'デザイン'),
      immersive: t(locale, '沉浸體驗', 'Immersive', '没入体験'),
      publicArt: t(locale, '公共藝術', 'Public art', 'パブリックアート'),
      tour: t(locale, '導覽', 'Tour', 'ツアー'),
    },
    filterVisitDate: t(locale, '參觀日期', 'Visit date', '来場日'),
    visitModeWithinRun: t(locale, '在展期內', 'Within the run', '会期中'),
    visitModeOpenThatDay: t(locale, '當天開館', 'Open that day', '当日開館'),
    activeVisitFilter: (visitDate: string, modeLabel: string) =>
      t(
        locale,
        `參觀日 ${visitDate} · ${modeLabel}`,
        `Visit ${visitDate} · ${modeLabel}`,
        `来場日 ${visitDate} · ${modeLabel}`
      ),
    clearVisitDate: t(locale, '清除參觀日', 'Clear visit date', '来場日をクリア'),
    metalcraftDemoBadge: t(
      locale,
      'Metalcraft 模擬報名',
      'Metalcraft demo signup',
      'Metalcraft 模擬申込'
    ),
    externalCatalogBadge: t(
      locale,
      '外部展覽',
      'External exhibition',
      '外部展覧会'
    ),
    catalogSourceLabel: (source: string) =>
      t(locale, `資料來源：${source}`, `Source: ${source}`, `出典：${source}`),
    goToOfficial: t(locale, '前往官方', 'Go to official site', '公式サイトへ'),
    sessionSelectTitle: t(locale, '選擇場次', 'Choose a session', '会場を選ぶ'),
    sessionRemaining: (count: number) =>
      t(locale, `剩餘 ${count} 張`, `${count} left`, `残り ${count} 枚`),
    sessionStatusNotOnSale: t(locale, '待開賣', 'Not on sale yet', '発売前'),
    sessionStatusWaitlist: t(locale, '候補登記', 'Waitlist', 'キャンセル待ち'),
    sessionStatusClosed: t(locale, '已截止', 'Closed', '受付終了'),
    closureInlineLabel: t(locale, '休館', 'Closed', '休館'),
    marketEventHint: t(
      locale,
      '此行銷／競品參考資料來自台北／東京展覽開放資料，請至官方來源確認。',
      'Market intel from Taipei/Tokyo open data—confirm details on the official source.',
      '台北・東京のオープンデータによる市場参考。詳細は公式で確認してください。'
    ),
    retiredCheckoutTitle: t(
      locale,
      '這個報名流程已停用',
      'This registration flow is retired',
      'この申込フローは終了しています'
    ),
    retiredOrdersTitle: t(locale, '找不到訂單', 'Order not found', '注文が見つかりません'),
    retiredOrdersLead: t(
      locale,
      '請從「我的報名」或報名完成信中的連結開啟訂單。',
      'Open the order from your registration confirmation or account.',
      '申込み完了メールまたはアカウントから注文を開いてください。'
    ),
    plinthLot: t(
      locale,
      '在 Plinth 看拍品（結算在 Plinth）',
      'View the lot on Plinth (settlement happens on Plinth)',
      'Plinth で作品を見る（決済は Plinth）'
    ),
    free: t(locale, '免費', 'Free', '無料'),
    priceFrom: (amount: string) =>
      t(locale, `NT$ ${amount} 起`, `From NT$ ${amount}`, `${amount}〜`),
    homeBadge: t(
      locale,
      '台北 · 東京',
      'Taipei · Tokyo',
      '台北 · 東京'
    ),
    homeTitle: t(
      locale,
      '台北與東京的展覽',
      'Exhibitions in Taipei and Tokyo',
      '台北と東京の展覧会'
    ),
    homeLead: t(
      locale,
      '從台北與東京的目錄裡，用城市、會期或關鍵字找展覽。打開詳情後，到官方頁面確認，或在 LINE 問機器人。',
      'Find exhibitions in Taipei and Tokyo by city, dates, and keyword. Open a listing, then confirm on the official page or ask the LINE bot.',
      '台北と東京の展覧会を、都市・会期・キーワードで探します。詳細を開き、公式ページか LINE で確認してください。'
    ),
    browse: t(locale, '瀏覽展覽', 'Browse exhibitions', '展覧会を見る'),
    howTitle: t(locale, '怎麼用', 'How it works', '使い方'),
    howLead: t(
      locale,
      '發現、打開詳情、再到官方或 LINE。此處模擬報名，不會扣款；票價為現場費用。',
      'Find a listing, open the detail, then confirm on the official source or LINE. Registration here is simulated—no charge; admission is paid on site.',
      '探して詳細を開き、公式か LINE へ。ここでの申込みは模擬で課金はありません。料金は現地払いです。'
    ),
    step1Title: t(locale, '搜尋展覽', 'Search exhibitions', '展覧会を探す'),
    step1Body: t(
      locale,
      '用城市、會期或關鍵字縮小範圍。',
      'Narrow by city, dates, or keyword.',
      '都市・会期・キーワードで絞り込みます。'
    ),
    step2Title: t(locale, '打開詳情', 'Open a listing', '詳細を開く'),
    step2Body: t(
      locale,
      '看會期、場地與目錄上的入場說明。',
      'Read dates, venue, and the admission note on the listing.',
      '会期・会場・掲載されている料金を確認します。'
    ),
    step3Title: t(locale, '到官方或 LINE', 'Official source or LINE', '公式または LINE'),
    step3Body: t(
      locale,
      '官方頁面有最新開放資訊。也可以加好友，用對話搜尋。',
      'The official page has the latest hours. Or add the official account and search in chat.',
      '最新の開館情報は公式ページにあります。公式アカウントを追加して会話でも検索できます。'
    ),
    seeEvents: t(locale, '查看展覽', 'See exhibitions', '展覧会を見る'),
    skipToContent: t(locale, '跳到主要內容', 'Skip to content', '本文へスキップ'),
    mainNav: t(locale, '主要選單', 'Main', 'メイン'),
    langZh: '中文',
    langEn: 'EN',
    langJa: '日本語',
    language: t(locale, '語言', 'Language', '言語'),
    searchEvents: t(locale, '搜尋展覽', 'Search exhibitions', '展覧会を検索'),
    searchEventsPlaceholder: t(
      locale,
      '搜尋名稱、場地或主辦',
      'Search by title, venue, or organizer',
      'タイトル・会場・主催で検索'
    ),
    searchHint: t(
      locale,
      '輸入時會更新結果。',
      'Results update as you type.',
      '入力すると結果が更新されます。'
    ),
    searchKeyboardHint: t(
      locale,
      'Enter 立即搜尋，Esc 清除。',
      'Press Enter to search now, Escape to clear.',
      'Enter で検索、Esc でクリア。'
    ),
    searching: t(locale, '搜尋中…', 'Searching…', '検索中…'),
    searchSlow: t(
      locale,
      '搜尋時間較長，仍在載入。',
      'This is taking longer than usual.',
      '検索に時間がかかっています。'
    ),
    searchErrorRateLimit: t(
      locale,
      '搜尋次數太多，請稍候再試。',
      'Too many searches. Try again in a moment.',
      '検索が多すぎます。しばらくしてから再試行してください。'
    ),
    searchErrorTooLong: t(
      locale,
      '關鍵字太長。請縮短後再搜尋。',
      'That search is too long. Shorten it and try again.',
      'キーワードが長すぎます。短くして再試行してください。'
    ),
    searchErrorNetwork: t(
      locale,
      '目前無法搜尋。請檢查網路後重試。',
      'Search could not run. Check your connection and retry.',
      '検索できません。接続を確認して再試行してください。'
    ),
    searchErrorGeneric: t(
      locale,
      '目前無法搜尋。請稍後再試。',
      'Search could not run. Try again shortly.',
      '検索できません。しばらくしてから再試行してください。'
    ),
    clearSearch: t(locale, '清除搜尋', 'Clear search', '検索をクリア'),
    resultsLabel: t(locale, '展覽列表', 'Exhibition results', '展覧会の結果'),
    queryLimit: (used: number, max: number) =>
      t(locale, `${used}／${max}`, `${used}/${max}`, `${used}/${max}`),
    filterStatus: t(locale, '會期', 'Dates', '会期'),
    filterCity: t(locale, '城市', 'City', '都市'),
    filterCategory: t(locale, '類型', 'Category', 'ジャンル'),
    advancedFilters: t(locale, '進階篩選', 'More filters', '詳細な絞り込み'),
    filterAdmission: t(locale, '票價', 'Admission', '入場料'),
    admissionFree: t(locale, '免費', 'Free', '無料'),
    addToCalendar: t(locale, '加入行事曆', 'Add to calendar', 'カレンダーに追加'),
    ticketsTitle: t(locale, '我的票券', 'My tickets', 'マイチケット'),
    ticketsLead: t(
      locale,
      '這個瀏覽器裡已保存的示範訂單。重新整理後仍可從這裡打開入場券。',
      'Demo orders saved in this browser. Reload the page and open the ticket from here.',
      'このブラウザに保存したデモ注文です。再読み込み後もここから入場券を開けます。'
    ),
    ticketsGuestNote: t(
      locale,
      '尚未 LINE 登入。票券保存在這個瀏覽器；換裝置或清除資料後不會帶走。',
      'You are not signed in with LINE. Tickets stay in this browser and do not follow you to another device.',
      'LINE にログインしていません。チケットはこのブラウザに残り、別の端末には引き継がれません。'
    ),
    ticketsEmpty: t(locale, '還沒有票券', 'No tickets yet', 'チケットはまだありません'),
    ticketsEmptyHint: t(
      locale,
      '完成示範報名後，訂單會出現在這裡。',
      'After a demo registration, the order shows up here.',
      'デモ申込が完了すると、注文がここに表示されます。'
    ),
    ticketsLoading: t(locale, '正在載入票券', 'Loading tickets', 'チケットを読み込み中'),
    ticketsLoadFailed: t(
      locale,
      '無法載入票券，請稍後再試',
      'Tickets could not be loaded. Try again shortly.',
      'チケットを読み込めません。しばらくしてから再試行してください。'
    ),
    ticketsSearch: t(locale, '搜尋票券', 'Search tickets', 'チケットを検索'),
    ticketsSearchPlaceholder: t(
      locale,
      '搜尋訂單編號或展覽名稱',
      'Search by order id or exhibition',
      '注文番号または展覧会名で検索'
    ),
    ticketsStatus: t(locale, '狀態', 'Status', '状態'),
    ticketsAllStatuses: t(locale, '全部狀態', 'All statuses', 'すべての状態'),
    ticketsCount: (count: number) =>
      t(locale, `${count} 筆`, `${count} orders`, `${count} 件`),
    ticketOrder: (id: string) => t(locale, `訂單 ${id}`, `Order ${id}`, `注文 ${id}`),
    ticketView: t(locale, '查看票券', 'View ticket', 'チケットを見る'),
    ticketEvent: t(locale, '展覽', 'Exhibition', '展覧会'),
    ticketAmount: t(locale, '金額', 'Amount', '金額'),
    ticketCreated: t(locale, '建立時間', 'Created', '作成日時'),
    statusPending: t(locale, '待確認', 'Pending', '確認待ち'),
    statusConfirmed: t(locale, '已確認', 'Confirmed', '確認済み'),
    statusCompleted: t(locale, '已完成', 'Completed', '完了'),
    statusCancelled: t(locale, '已取消', 'Cancelled', 'キャンセル'),
    allEvents: t(locale, '全部', 'All', 'すべて'),
    allCities: t(locale, '全部城市', 'All cities', 'すべての都市'),
    allCategories: t(locale, '全部類型', 'All categories', 'すべてのジャンル'),
    nowShowing: t(locale, '展出中', 'Now showing', '開催中'),
    thisMonth: t(locale, '本月', 'This month', '今月'),
    pastEvents: t(locale, '已結束', 'Ended', '終了'),
    viewDetails: t(locale, '查看詳情', 'View details', '詳細を見る'),
    emptySearch: t(
      locale,
      '沒有符合的展覽',
      'No exhibitions match this search',
      '該当する展覧会がありません'
    ),
    emptySearchHint: t(
      locale,
      '試試其他關鍵字，或清除篩選。',
      'Try another keyword, or clear filters.',
      '別のキーワードを試すか、絞り込みを解除してください。'
    ),
    emptyCity: (city: 'TAIPEI' | 'TOKYO') =>
      t(
        locale,
        city === 'TOKYO' ? '目前沒有東京的展覽' : '目前沒有台北的展覽',
        city === 'TOKYO'
          ? 'No exhibitions listed in Tokyo'
          : 'No exhibitions listed in Taipei',
        city === 'TOKYO'
          ? '東京の展覧会はまだありません'
          : '台北の展覧会はまだありません'
      ),
    emptyCityHint: t(
      locale,
      '改看全部城市，或在 LINE 問近期檔期。',
      'See all cities, or ask on LINE for current dates.',
      'すべての都市を見るか、LINE で会期を聞いてください。'
    ),
    emptyEnded: t(
      locale,
      '沒有已結束的展覽',
      'No ended exhibitions',
      '終了した展覧会はありません'
    ),
    emptyEndedHint: t(
      locale,
      '改看展出中或即將開始，或到 LINE 問近期檔期。',
      'Switch to now showing or upcoming, or ask on LINE.',
      '開催中や開催予定に切り替えるか、LINE で聞いてください。'
    ),
    endedNotice: t(
      locale,
      '這檔展覽已結束',
      'This exhibition has ended',
      'この展覧会は終了しました'
    ),
    endedNoticeHint: t(
      locale,
      '官方頁面仍可能有回顧或下一檔資訊。入場與開放時間以官方為準。',
      'The official page may still have recap or next-show notes. Confirm hours there.',
      '公式ページに振り返りや次回情報がある場合があります。開館は公式で確認してください。'
    ),
    lineLoginCancelled: t(
      locale,
      '已取消 LINE 登入',
      'LINE sign-in was cancelled',
      'LINE ログインをキャンセルしました'
    ),
    lineLoginCancelledHint: t(
      locale,
      '可以繼續逛目錄，或再試一次登入。',
      'Keep browsing the catalog, or try signing in again.',
      'カタログを続けるか、もう一度ログインしてください。'
    ),
    lineOutside: t(
      locale,
      '請在 LINE 裡打開這個頁面',
      'Open this page in LINE',
      'このページは LINE で開いてください'
    ),
    lineOutsideHint: t(
      locale,
      '對話搜尋要在 LINE 裡用。瀏覽器可以繼續看目錄，或先加入官方帳號。',
      'Chat search works inside LINE. You can keep browsing here, or add the official account.',
      '会話検索は LINE 内で使います。ブラウザではカタログを続けるか、公式アカウントを追加してください。'
    ),
    dismissNotice: t(locale, '關閉', 'Dismiss', '閉じる'),
    retryLogin: t(
      locale,
      '再試一次登入',
      'Try signing in again',
      'もう一度ログイン'
    ),
    shareListing: t(locale, '分享這個展覽', 'Share this listing', 'この展覧会をシェア'),
    copyLink: t(locale, '複製連結', 'Copy link', 'リンクをコピー'),
    linkCopied: t(locale, '已複製連結', 'Link copied', 'リンクをコピーしました'),
    shareFailed: t(
      locale,
      '無法分享，請稍後再試。',
      'Could not share. Try again shortly.',
      'シェアできませんでした。しばらくしてから再試行してください。'
    ),
    loadingLabel: t(locale, '載入中', 'Loading', '読み込み中'),
    appError: t(locale, '頁面出了問題', 'This page hit a problem', 'ページで問題が起きました'),
    appErrorHint: t(
      locale,
      '重新整理試試。目錄和 LINE 還可以用。',
      'Reload the page. The catalog and LINE still work.',
      '再読み込みしてください。カタログと LINE は使えます。'
    ),
    reloadPage: t(locale, '重新整理', 'Reload', '再読み込み'),
    footerNote: t(
      locale,
      '此處模擬報名，不會扣款；票價為現場費用。入場與開放時間以官方頁面為準。',
      'Registration here is simulated—no charge; admission is paid on site. Confirm hours on the official page.',
      'ここでの申込みは模擬で課金はありません。料金は現地払いです。開館時間は公式ページで確認してください。'
    ),
    featuredTaipei: t(locale, '台北展覽', 'Taipei', '台北'),
    featuredTokyo: t(locale, '東京展覽', 'Tokyo', '東京'),
    seeCity: (city: 'TAIPEI' | 'TOKYO') =>
      t(
        locale,
        city === 'TOKYO' ? '看東京展覽' : '看台北展覽',
        city === 'TOKYO' ? 'See Tokyo' : 'See Taipei',
        city === 'TOKYO' ? '東京の展覧会' : '台北の展覧会'
      ),
    clearFilters: t(locale, '清除篩選', 'Clear filters', '絞り込みを解除'),
    illustrativeCover: t(
      locale,
      '示意圖，非展覽現場照片',
      'Illustration, not a photo of this exhibition',
      'イメージ画像（展示写真ではありません）'
    ),
    visitDayOpen: (visitDate: string) =>
      t(
        locale,
        `${visitDate} 當天可去`,
        `Can visit on ${visitDate}`,
        `${visitDate} は来場可`
      ),
    visitDayClosed: (visitDate: string) =>
      t(
        locale,
        `${visitDate} 當天休館`,
        `Closed on ${visitDate}`,
        `${visitDate} は休館`
      ),
    visitDayUnknown: (visitDate: string) =>
      t(
        locale,
        `${visitDate} 開館時段未確認`,
        `Hours unconfirmed for ${visitDate}`,
        `${visitDate} の開館時間は未確認`
      ),
    visitBadgeOpen: t(locale, '確認開館', 'Open that day', '当日開館'),
    visitBadgeClosed: t(locale, '當日休館', 'Closed that day', '当日休館'),
    visitBadgeUnknown: t(locale, '未確認', 'Unconfirmed', '未確認'),
    visitBadgeOutside: t(locale, '不在展期', 'Outside the run', '会期外'),
    visitDayOutside: (visitDate: string) =>
      t(
        locale,
        `${visitDate} 不在展期`,
        `Outside the run on ${visitDate}`,
        `${visitDate} は会期外`
      ),
    backToEvents: t(locale, '回到展覽目錄', 'Back to exhibitions', '展覧会一覧へ戻る'),
    sessions: t(locale, '會期', 'Schedule', '会期'),
    noSessions: t(locale, '尚無會期', 'No dates yet', '会期はまだありません'),
    noSessionsHint: t(
      locale,
      '請到官方頁面確認，或稍後再看。',
      'Confirm on the official page, or check back later.',
      '公式ページで確認するか、あとでもう一度見てください。'
    ),
    lineLogin: t(locale, 'LINE 登入', 'Sign in with LINE', 'LINE でログイン'),
    googleLogin: t(locale, 'Google 登入', 'Sign in with Google', 'Google でログイン'),
    passkeyLogin: t(locale, '通行金鑰登入', 'Sign in with passkey', 'パスキーでログイン'),
    passkeyUsername: t(
      locale,
      '帳號名稱（通行金鑰）',
      'Username (passkey)',
      'ユーザー名（パスキー）'
    ),
    linePreparing: t(locale, '準備中…', 'Preparing…', '準備中…'),
    lineLoginError: t(
      locale,
      'LINE 登入失敗，請再試一次。',
      'LINE sign-in failed. Please try again.',
      'LINE ログインに失敗しました。もう一度お試しください。'
    ),
    alreadyLinkedToOtherUser: t(
      locale,
      '這個 LINE 或 Google 帳號已經綁在另一個使用者上。請用原本的方式登入，或先在該帳號解除綁定。',
      'This LINE or Google account is already linked to another user. Sign in with that account, or unlink it there first.',
      'この LINE または Google アカウントは別のユーザーに既にリンクされています。そのアカウントでログインするか、先にリンクを解除してください。'
    ),
    lastSignInMethod: t(
      locale,
      '至少要保留一種登入方式（社群帳號或通行金鑰）。',
      'Keep at least one sign-in method (a social account or a passkey).',
      'サインイン方法は少なくとも1つ残してください（ソーシャルまたはパスキー）。'
    ),
    accountNotLinked: t(
      locale,
      '這個登入方式尚未綁到你的帳號。請用現有方式登入，再到帳號設定裡連結。',
      'This sign-in method is not linked yet. Sign in with your existing method, then link it in account settings.',
      'このサインイン方法はまだリンクされていません。既存の方法でログインし、アカウント設定でリンクしてください。'
    ),
    sessionNotFresh: t(
      locale,
      '請再登入一次後，才能變更登入方式。',
      'Sign in again to change sign-in methods.',
      'サインイン方法を変更するには、もう一度ログインしてください。'
    ),
    accountTitle: t(locale, '帳號設定', 'Account settings', 'アカウント設定'),
    accountLead: t(
      locale,
      '連結 LINE 或 Google，並管理通行金鑰。沒有密碼。',
      'Link LINE or Google, and manage passkeys. There is no password.',
      'LINE または Google をリンクし、パスキーを管理します。パスワードはありません。'
    ),
    linkedAccounts: t(locale, '登入方式', 'Sign-in methods', 'サインイン方法'),
    linked: t(locale, '已連結', 'Linked', 'リンク済み'),
    notLinked: t(locale, '未連結', 'Not linked', '未リンク'),
    linkAccount: t(locale, '連結', 'Link', 'リンク'),
    unlinkAccount: t(locale, '解除連結', 'Unlink', 'リンク解除'),
    passkeysTitle: t(locale, '通行金鑰', 'Passkeys', 'パスキー'),
    addPasskey: t(locale, '新增通行金鑰', 'Add a passkey', 'パスキーを追加'),
    renamePasskey: t(locale, '重新命名', 'Rename', '名前を変更'),
    deletePasskey: t(locale, '刪除', 'Delete', '削除'),
    unnamedPasskey: t(locale, '未命名通行金鑰', 'Unnamed passkey', '無名のパスキー'),
    passkeyName: t(locale, '通行金鑰名稱', 'Passkey name', 'パスキー名'),
    savePasskeyName: t(locale, '儲存', 'Save', '保存'),
    noPasskeys: t(
      locale,
      '還沒有通行金鑰。新增後就可以用裝置登入。',
      'No passkeys yet. Add one to sign in with this device.',
      'パスキーはまだありません。このデバイスでログインするには追加してください。'
    ),
    signInRequired: t(
      locale,
      '請先登入才能管理帳號。',
      'Sign in to manage your account.',
      'アカウントを管理するにはログインしてください。'
    ),
    lastMethodHint: t(
      locale,
      '這是最後一種登入方式，無法移除。',
      'This is your last sign-in method, so it cannot be removed.',
      'これが最後のサインイン方法のため削除できません。'
    ),
    lineChat: t(locale, '在 LINE 問展覽', 'Ask on LINE', 'LINE で聞く'),
    lineAddFriend: t(locale, '加入官方帳號', 'Add official account', '公式アカウントを追加'),
    lineChatHint: t(
      locale,
      '加好友後，用城市或關鍵字問檔期。',
      'After adding the official account, ask by city or keyword.',
      '友だち追加後、都市やキーワードで会期を聞けます。'
    ),
    officialSource: t(locale, '官方頁面', 'Official page', '公式ページ'),
    officialSourceHint: t(
      locale,
      '在來源網站確認開放時間與入場。',
      'Confirm hours and admission on the source site.',
      '開館時間と入場は出典サイトで確認してください。'
    ),
    viewDataSourceFreshness: t(
      locale,
      '查看資料來源與更新時間',
      'View data source & freshness',
      'データ出典と更新日時を見る'
    ),
    externalLink: t(locale, '另開視窗', 'Opens in a new tab', '新しいタブで開きます'),
    sampleBadge: t(locale, '樣本資料', 'Sample data', 'サンプルデータ'),
    sampleHint: t(
      locale,
      '這筆是目錄樣本，不是官方售票資訊。',
      'This is a catalog sample, not an official ticket listing.',
      'カタログ用のサンプルであり、公式の販売情報ではありません。'
    ),
    welcomeBack: (name: string) =>
      t(
        locale,
        `歡迎回來${name ? `，${name}` : ''}。繼續找台北或東京的展覽。`,
        `Welcome back${name ? `, ${name}` : ''}. Keep browsing Taipei and Tokyo.`,
        `おかえりなさい${name ? `、${name}` : ''}。台北と東京の展覧会を続けてください。`
      ),
    domain: {
      talk: t(locale, '講座', 'Talk', 'トーク'),
      auction: t(locale, '拍賣', 'Auction', 'オークション'),
      line_commerce: t(locale, 'LINE 商務', 'LINE commerce', 'LINE コマース'),
      exhibition: t(locale, '展覽', 'Exhibition', '展覧会'),
    },
    region: {
      TAIPEI: t(locale, '台北', 'Taipei', '台北'),
      TOKYO: t(locale, '東京', 'Tokyo', '東京'),
    },
    status: {
      upcoming: t(locale, '即將開始', 'Upcoming', '開催予定'),
      ongoing: t(locale, '展出中', 'Now showing', '開催中'),
      completed: t(locale, '已結束', 'Ended', '終了'),
      sale_ended: t(locale, '已結束', 'Ended', '終了'),
      cancelled: t(locale, '已下架', 'Unavailable', '非公開'),
    },
    cash: t(locale, '現場付款', 'Pay at the door', '現地払い'),
    cashHint: t(
      locale,
      '公開站已不再處理付款。',
      'The public site no longer handles payment.',
      '公開サイトでは支払いを扱いません。'
    ),
    atm: t(locale, 'ATM 轉帳（已下線）', 'ATM transfer (closed)', 'ATM 振込（終了）'),
    atmHint: t(
      locale,
      '公開站已不再處理轉帳。',
      'The public site no longer handles transfers.',
      '公開サイトでは振込を扱いません。'
    ),
    thirdParty: t(locale, '金流（已下線）', 'Payments (closed)', '決済（終了）'),
    thirdPartyHint: t(
      locale,
      '公開站已不再開啟結帳。',
      'The public site no longer opens checkout.',
      '公開サイトでは決済画面を開きません。'
    ),
    metaTitle: t(
      locale,
      'Metalcraft 活動 · Plinth — 台北與東京展覽',
      'Metalcraft Events · Plinth — exhibitions in Taipei and Tokyo',
      'Metalcraft 活動 · Plinth — 台北と東京の展覧会'
    ),
    metaDescription: t(
      locale,
      '搜尋台北與東京的展覽，打開詳情後到官方頁面或 LINE 確認。目錄含樣本列與開放資料摘要。',
      'Search exhibitions in Taipei and Tokyo, then confirm on the official page or LINE. The catalog includes sample rows and open-data summaries.',
      '台北と東京の展覧会を探し、公式ページか LINE で確認します。カタログにはサンプル行とオープンデータの要約があります。'
    ),
  };
}

export function priceFromLabel(
  price: number,
  locale: string | undefined,
  currency: IsoCurrency = 'TWD'
): string {
  const copy = demoCopy(locale);
  if (price <= 0) return copy.free;
  return formatMoneyFrom(price, currency, locale);
}

export function catalogPriceLabel(
  event: { price: number; priceText?: string; currency?: IsoCurrency },
  locale: string | undefined
): string {
  if (event.price > 0 && event.currency) {
    return priceFromLabel(event.price, locale, event.currency);
  }
  const text = event.priceText?.trim();
  if (text) return text;
  return priceFromLabel(event.price, locale, event.currency ?? 'TWD');
}
