/*!
 * Flocky v1.0.0 — Instagram mutual-follow auditor
 * https://github.com/ashvibe/flocky
 *
 * Runs entirely in your own browser tab. No server, no account data leaves the page.
 * Paste this whole file into the DevTools console while logged in on instagram.com.
 *
 * MIT License
 */
(function () {
  'use strict';

  if (window.__FLOCKY__) {
    alert('Flocky is already running in this tab.');
    return;
  }
  window.__FLOCKY__ = true;

  /* ==========================================================================
   * 1. CONFIG
   * ========================================================================== */

  var APP = {
    name: 'Flocky',
    version: '1.0.0',
    repo: 'https://github.com/ashvibe/flocky'
  };

  var IG = {
    host: 'www.instagram.com',
    appId: '936619743392459',
    asbdId: '129477',
    pageSize: 100
  };

  // The developer account behind Flocky. It is stripped from both lists before
  // they are ever compared, so it cannot reach any category, count, filter or
  // export. The only place it appears is the support card after a scan.
  var DEV = {
    username: 'ashvibe',
    profile: 'https://www.instagram.com/ashvibe/'
  };

  // Add any further developer or system accounts here; every form below is
  // accepted (@handle, bare handle, or a full profile link).
  var EXCLUDED_ACCOUNTS = [DEV.username];

  // Language and the one-off tips belong to the person at the keyboard, so they
  // stay global. Anything describing an account is namespaced by account id —
  // see scopedKey() — so switching accounts in the same tab cannot mix them up.
  var LS = {
    taught: 'flocky.taught',
    lang: 'flocky.lang',
    whitelist: 'flocky.whitelist',
    settings: 'flocky.settings'
  };

  /**
   * The single source of pacing for the whole tool. These are read-only: they
   * are not settings, not exposed in the interface, and not reachable from a
   * URL or storage. Pacing is what keeps a run from looking automated, so it
   * is not something to hand to whoever is in the biggest hurry.
   */
  var SAFETY = Object.freeze({
    scanDelay: 1400,            // ms between list pages
    scanBatchSize: 6,           // pages before a long pause
    scanBatchPause: 14000,      // ms long pause while scanning
    unfollowDelay: 7000,        // ms between unfollows
    unfollowBatchSize: 5,       // unfollows before a long pause
    // Two long-pause lengths. 240000 is the floor: nothing ever waits less than
    // this, and it is the pace the tool was designed around. Sessions that do
    // not follow the developer run on the longer, extra-cautious default.
    // Neither figure is an Instagram limit and neither guarantees anything.
    unfollowBatchPause: 240000,     // ms, the floor — supporters and the developer's own login
    unfollowBatchPauseLong: 480000, // ms, the default when the developer is not followed
    dailyNotice: 120                // unfollows in a day before Flocky says something
  });

  var PER_PAGE = 50;

  // Instagram serves these files as the "no profile photo" placeholder.
  var BLANK_AVATAR_IDS = [
    '44884218_345707102882519_2446069589734326272_n',
    '464760996_1254146839119862_3605321457742435801_n'
  ];

  /* ==========================================================================
   * 2. I18N
   * ========================================================================== */

  var LANGUAGES = [
    { code: 'tr', label: 'Türkçe', flag: '🇹🇷' },
    { code: 'en', label: 'English', flag: '🇺🇸' },
    { code: 'es', label: 'Español', flag: '🇪🇸' },
    { code: 'pt', label: 'Português', flag: '🇧🇷' },
    { code: 'ru', label: 'Русский', flag: '🇷🇺' },
    { code: 'hi', label: 'हिन्दी', flag: '🇮🇳' },
    { code: 'id', label: 'Indonesia', flag: '🇮🇩' },
    { code: 'zh', label: '简体中文', flag: '🇨🇳' },
    { code: 'ko', label: '한국어', flag: '🇰🇷' }
  ];

  var STRINGS = {};

  STRINGS.en = {
    tagline: 'See who left the flock.',
    taglineSub: 'The accounts you follow that never followed you back.',

    langTitle: 'Choose your language',
    langSub: 'You can change this later from Settings.',
    langContinue: 'Continue',

    homeDesc: 'Flocky reads your following and followers lists directly in this tab, compares them, and lets you review every account before you unfollow anyone. Nothing is uploaded anywhere.',
    homeStart: 'Start scan',
    homeSettings: 'Settings',
    homeAccount: 'Signed in as',

    scanFollowingStep: 'Reading accounts you follow',
    scanFollowersStep: 'Reading your followers',
    scanAnalyzing: 'Comparing lists',
    scanCollected: '{n} accounts loaded',
    scanPause: 'Pause',
    scanResume: 'Resume',
    scanCancel: 'Cancel',

    errAuth: 'Could not read your session. Make sure you are logged in on instagram.com and try again.',
    errRate: 'Instagram is rate-limiting this account. Wait 10-15 minutes and run the scan again.',
    errGeneric: 'Request failed: {msg}',
    errWrongSite: 'Open instagram.com and log in first, then paste this script again.',

    statFollowing: 'Following',
    statFollowers: 'Followers',
    statNonFollowers: 'Not following back',
    statMutual: 'Mutual',
    statFans: 'Fans',
    statWhitelist: 'Protected',
    statSelected: 'Selected',
    statShown: 'Shown',

    tabNonFollowers: 'Not following back',
    tabMutual: 'Mutual',
    tabFans: 'Fans',
    tabWhitelist: 'Protected',
    tabHintNonFollowers: 'You follow them, they do not follow you.',
    tabHintMutual: 'You follow each other.',
    tabHintFans: 'They follow you, you do not follow them.',
    tabHintWhitelist: 'Accounts you never want to unfollow.',
    emptyList: 'Nothing here.',

    filters: 'Filters',
    searchPlaceholder: 'Search username or name',
    fHideVerified: 'Hide verified',
    fHidePrivate: 'Hide private',
    fOnlyNoPhoto: 'Only accounts without a photo',

    selection: 'Selection',
    selPage: 'This page',
    selAll: 'All shown',
    selVerified: 'Verified',
    selNoPhoto: 'No photo',
    selClear: 'Clear',

    badgeVerified: 'Verified',
    badgePrivate: 'Private',
    badgeNoPhoto: 'No photo',
    badgeProtected: 'Protected',

    actProtect: 'Protect selected',
    actUnprotect: 'Unprotect selected',
    actExport: 'Export',
    actCopy: 'Copy usernames',
    actCopied: 'Copied to clipboard',
    actUnfollow: 'Unfollow selected ({n})',
    actNoneSelected: 'Select at least one account first.',
    actRescan: 'Rescan',

    pageLabel: 'Page {a} / {b}',

    unfollowConfirm: 'Unfollow {n} accounts? This cannot be undone from here.',
    unfollowTitle: 'Unfollowing',
    unfollowOk: 'Unfollowed {u}',
    unfollowFail: 'Failed: {u}',
    unfollowDone: 'Finished. {ok} unfollowed, {fail} failed.',
    unfollowSummary: 'Unfollowed: {ok} · Failed: {fail} · Unverified: {unknown} · Not attempted: {skipped}.',
    unfollowStoppedTitle: 'Unfollow queue stopped',
    unfollowManualProfile: 'Open profile',
    unfollowStop: 'Stop',
    unfollowStopped: 'Stopped by you.',

    setTitle: 'Settings',
    setLanguage: 'Language',
    setWhitelist: 'Protected accounts',
    setWlCount: '{n} accounts protected',
    setWlExport: 'Export list',
    setWlImport: 'Import list',
    setWlClear: 'Clear list',
    setWlMerge: 'Merge with current',
    setWlReplace: 'Replace current',
    setWlImportOk: 'Imported {n} accounts.',
    setWlImportErr: 'Invalid file: {msg}',
    setWlClearConfirm: 'Remove all protected accounts?',

    close: 'Close',
    back: 'Back',

    doneTitle: 'Analysis complete! 🐦',
    doneDesc: 'Your follower lists were compared successfully. Your results are ready.',
    supportTitle: 'Help keep Flocky free',
    supportBody: 'If you like Flocky, you can support the project by following the developer on Instagram.',
    supportDevLabel: 'Developer',
    supportFollowBtn: 'Follow the developer',
    supportFollowPending: 'Sending…',
    supportFollowError: 'The follow request could not be sent.',
    supportOpenProfile: 'Open the profile',
    mascotLeft: '@{u} left the flock',
    finaleTitle: 'Flocky finished the job! 🐦',
    finaleBubble: 'My work here is done! Want to leave a little wave for the person who builds me?',
    finaleSupport: 'If Flocky helped you, following the developer supports keeping it free.',
    waitShort: 'A short safety break',
    waitShortSub: 'Flocky spaces actions out to help reduce the risk of a temporary account restriction.',
    restTitle: 'Flocky is resting… 💤',
    restSub: 'Too many actions in a row can lead Instagram to restrict them temporarily, so Flocky takes a longer safety break.',
    scanSupportTitle: 'Help keep Flocky free 🐦',
    scanSupportBody: 'If Flocky is helping you, following the developer supports its development.',
    scanSupportLater: 'Not now',
    supportThanksToast: 'Thanks for the support 💜',
    dailyNoticeTitle: 'You have reached the daily safety threshold',
    dailyNoticeBody: '{n} unfollows have been carried out today. Flocky is letting you know, to help reduce the risk of a temporary action block.',
    dailyNoticeAdvice: 'Taking a break for a while may be safer for your account.',
    homePacing: 'Flocky carries out actions at controlled intervals.',
    unfollowUnverified: 'Could not confirm the action for {u}',
    unfollowRestricted: 'Instagram has temporarily limited these actions. Flocky stopped to protect your account. You can try again after a while.',
    unfollowUnexpectedReply: 'Instagram returned an unexpected response. Flocky stopped before retrying. Check the selected profiles directly on Instagram.',
    unfollowSessionUnavailable: 'Flocky could not read your current Instagram session. Reload Instagram and scan again.',
    runVerifying: 'Checking what actually changed…',
    runAll: 'The accounts you picked have left the flock.',
    runPartial: 'Finished — some accounts could not be unfollowed.',
    runNone: 'No unfollows could be carried out.',
    runRestricted: 'Instagram limited the actions, so Flocky stopped early.',
    pauseRemaining: '{time} until it continues',
    moreInfo: 'More information',
    trustPassword: 'Never asks for your password',
    trustPasswordMore: 'Flocky does not ask for or store your Instagram password, email address or login codes.',
    trustLocal: 'Runs in this tab',
    trustLocalMore: 'Your follower lists are processed in this browser tab. They are not sent to any server belonging to Flocky.',
    trustControl: 'You stay in control',
    trustControlMore: 'Flocky only acts on the accounts you select, in operations you start yourself.',
    homeIndependent: 'Flocky is an independent tool, not affiliated with Instagram or Meta.',
    pacingMore: 'Flocky manages the short waits between actions, the longer breaks after a number of actions, and a daily warning threshold automatically. These values cannot be changed by users, for account safety. They help reduce risk; they are not a safety guarantee given by Instagram.',
    protectOn: 'Protect this account',
    protectOff: 'Remove protection',
    protectWhat: 'Protected accounts are left out of bulk selections and unfollow runs.',
    protectToast: '{u} is protected ⭐',
    protectToastFirst: 'Flocky will skip this account in bulk selections and unfollow runs.',
    protectMore: 'Protected accounts are skipped automatically during bulk selection and unfollowing. They stay safe in the list until you remove the star.',
    restSubShort: 'A safety break, so your account stays protected.',
    pauseSupportTitle: 'Want to give Flocky a little support? 🐦',
    pauseSupportBody: 'Follow the developer to support the project and your long safety breaks drop to half the length.',
    pauseSupportNote: 'Everything stays available whether you follow or not.',
    pauseSupportFollow: 'Follow and shorten the break',
    pauseSupportStay: 'Stay on the break',
    supportResults: 'See results',
    supportNote: 'Following is completed by you, on Instagram.',
    privacyTitle: 'About & privacy',
    privacyExcluded: 'Developer and system accounts belonging to Flocky are excluded from analysis results.',
    privacyIndependent: 'Flocky is an independent analysis tool and is not affiliated with Instagram or Meta.',
    confirmLeave: 'A scan is running. Leaving now will lose the results.'
  };

  STRINGS.tr = {
    tagline: 'Sürüden ayrılanları gör.',
    taglineSub: 'Takip ettiğin ama seni geri takip etmeyen hesaplar.',

    langTitle: 'Dilini seç',
    langSub: 'Bunu daha sonra Ayarlar\'dan değiştirebilirsin.',
    langContinue: 'Devam et',

    homeDesc: 'Flocky, takip ettiklerin ve takipçilerin listesini doğrudan bu sekmede okur, karşılaştırır ve kimseyi takipten çıkarmadan önce her hesabı incelemene izin verir. Hiçbir veri dışarı gönderilmez.',
    homeStart: 'Taramayı başlat',
    homeSettings: 'Ayarlar',
    homeAccount: 'Giriş yapılan hesap',

    scanFollowingStep: 'Takip ettiğin hesaplar okunuyor',
    scanFollowersStep: 'Takipçilerin okunuyor',
    scanAnalyzing: 'Listeler karşılaştırılıyor',
    scanCollected: '{n} hesap yüklendi',
    scanPause: 'Duraklat',
    scanResume: 'Devam et',
    scanCancel: 'İptal',

    errAuth: 'Oturum bilgin okunamadı. instagram.com üzerinde giriş yaptığından emin olup tekrar dene.',
    errRate: 'Instagram bu hesaba limit uyguluyor. 10-15 dakika bekleyip taramayı yeniden başlat.',
    errGeneric: 'İstek başarısız: {msg}',
    errWrongSite: 'Önce instagram.com adresini aç ve giriş yap, sonra bu kodu tekrar yapıştır.',

    statFollowing: 'Takip edilen',
    statFollowers: 'Takipçi',
    statNonFollowers: 'Geri takip etmeyen',
    statMutual: 'Karşılıklı',
    statFans: 'Hayran',
    statWhitelist: 'Korumalı',
    statSelected: 'Seçili',
    statShown: 'Görünen',

    tabNonFollowers: 'Geri takip etmeyenler',
    tabMutual: 'Karşılıklı',
    tabFans: 'Hayranlar',
    tabWhitelist: 'Korumalı',
    tabHintNonFollowers: 'Sen takip ediyorsun, onlar etmiyor.',
    tabHintMutual: 'Birbirinizi takip ediyorsunuz.',
    tabHintFans: 'Seni takip ediyorlar, sen etmiyorsun.',
    tabHintWhitelist: 'Asla takipten çıkmak istemediğin hesaplar.',
    emptyList: 'Burada bir şey yok.',

    filters: 'Filtreler',
    searchPlaceholder: 'Kullanıcı adı veya isim ara',
    fHideVerified: 'Mavi tikleri gizle',
    fHidePrivate: 'Gizli hesapları gizle',
    fOnlyNoPhoto: 'Sadece fotoğrafsız hesaplar',

    selection: 'Seçim',
    selPage: 'Bu sayfa',
    selAll: 'Görünen tümü',
    selVerified: 'Mavi tikli',
    selNoPhoto: 'Fotoğrafsız',
    selClear: 'Temizle',

    badgeVerified: 'Doğrulanmış',
    badgePrivate: 'Gizli',
    badgeNoPhoto: 'Fotoğrafsız',
    badgeProtected: 'Korumalı',

    actProtect: 'Seçilenleri koru',
    actUnprotect: 'Korumayı kaldır',
    actExport: 'Dışa aktar',
    actCopy: 'Kullanıcı adlarını kopyala',
    actCopied: 'Panoya kopyalandı',
    actUnfollow: 'Seçilenleri takipten çık ({n})',
    actNoneSelected: 'Önce en az bir hesap seç.',
    actRescan: 'Yeniden tara',

    pageLabel: 'Sayfa {a} / {b}',

    unfollowConfirm: '{n} hesap takipten çıkarılacak. Bu işlem buradan geri alınamaz. Emin misin?',
    unfollowTitle: 'Takipten çıkılıyor',
    unfollowOk: '{u} takipten çıkıldı',
    unfollowFail: 'Başarısız: {u}',
    unfollowDone: 'Bitti. {ok} başarılı, {fail} başarısız.',
    unfollowSummary: 'Çıkarılan: {ok} · Başarısız: {fail} · Doğrulanamayan: {unknown} · Denenmeyen: {skipped}.',
    unfollowStoppedTitle: 'Takipten çıkarma durdu',
    unfollowManualProfile: 'Profili aç',
    unfollowStop: 'Durdur',
    unfollowStopped: 'Sen durdurdun.',

    setTitle: 'Ayarlar',
    setLanguage: 'Dil',
    setWhitelist: 'Korumalı hesaplar',
    setWlCount: '{n} hesap korunuyor',
    setWlExport: 'Listeyi dışa aktar',
    setWlImport: 'Liste içe aktar',
    setWlClear: 'Listeyi temizle',
    setWlMerge: 'Mevcutla birleştir',
    setWlReplace: 'Mevcudun yerine koy',
    setWlImportOk: '{n} hesap içe aktarıldı.',
    setWlImportErr: 'Geçersiz dosya: {msg}',
    setWlClearConfirm: 'Tüm korumalı hesaplar silinsin mi?',

    close: 'Kapat',
    back: 'Geri',

    doneTitle: 'Analiz tamamlandı! 🐦',
    doneDesc: 'Takipçi listelerin başarıyla karşılaştırıldı. Sonuçların hazır.',
    supportTitle: 'Flocky ücretsiz kalmaya devam etsin',
    supportBody: 'Flocky’yi beğendiysen geliştiriciyi Instagram’da takip ederek projeye destek olabilirsin.',
    supportDevLabel: 'Geliştirici',
    supportFollowBtn: 'Geliştiriciyi Takip Et',
    supportFollowPending: 'Gönderiliyor…',
    supportFollowError: 'Takip isteği gönderilemedi.',
    supportOpenProfile: 'Profili aç',
    mascotLeft: '@{u} sürüden ayrıldı',
    finaleTitle: 'Flocky görevini tamamladı! 🐦',
    finaleBubble: 'Ben görevimi yaptım! Bizi geliştiren kişiye de küçük bir selam bırakmak ister misin?',
    finaleSupport: 'Flocky sana yardımcı olduysa geliştiriciyi takip ederek ücretsiz gelişimine destek olabilirsin.',
    waitShort: 'Kısa bir güvenlik molası',
    waitShortSub: 'Flocky, işlemleri kontrollü aralıklarla gerçekleştirerek geçici hesap kısıtlaması riskini azaltmaya yardımcı olur.',
    restTitle: 'Flocky biraz dinleniyor… 💤',
    restSub: 'Arka arkaya çok fazla işlem yapılması Instagram’ın geçici işlem kısıtlaması uygulamasına neden olabilir. Flocky bu yüzden daha uzun bir güvenlik molası veriyor.',
    scanSupportTitle: 'Flocky ücretsiz kalmaya devam etsin 🐦',
    scanSupportBody: 'Flocky sana yardımcı oluyorsa geliştiriciyi takip ederek gelişimine destek olabilirsin.',
    scanSupportLater: 'Şimdi Değil',
    supportThanksToast: 'Desteğin için teşekkürler 💜',
    dailyNoticeTitle: 'Günlük güvenlik eşiğine ulaştın',
    dailyNoticeBody: 'Bugün {n} takipten çıkarma işlemi gerçekleştirildi. Flocky, geçici işlem kısıtlaması riskini azaltmaya yardımcı olmak için seni bilgilendiriyor.',
    dailyNoticeAdvice: 'Bir süre ara vermek hesabın açısından daha güvenli olabilir.',
    homePacing: 'Flocky işlemleri kontrollü aralıklarla gerçekleştirir.',
    unfollowUnverified: '{u} için işlem doğrulanamadı',
    unfollowRestricted: 'Instagram bu işlemleri geçici olarak sınırlandırdı. Hesabını korumak için Flocky işlemi durdurdu. Bir süre sonra tekrar deneyebilirsin.',
    unfollowUnexpectedReply: 'Instagram beklenen yanıtı vermedi. Flocky yeniden denemeden durdu. Seçtiğin profilleri doğrudan Instagram’da kontrol et.',
    unfollowSessionUnavailable: 'Flocky mevcut Instagram oturumunu okuyamadı. Instagram sayfasını yenile ve tekrar tara.',
    runVerifying: 'Gerçekte ne değiştiği kontrol ediliyor…',
    runAll: 'Seçtiğin hesaplar başarıyla sürüden çıkarıldı.',
    runPartial: 'İşlem tamamlandı; bazı hesaplar takipten çıkarılamadı.',
    runNone: 'Takipten çıkarma işlemleri gerçekleştirilemedi.',
    runRestricted: 'Instagram işlemleri sınırlandırdı, Flocky erken durdu.',
    pauseRemaining: 'Devam etmesine {time} kaldı',
    moreInfo: 'Daha fazla bilgi',
    trustPassword: 'Şifreni istemez',
    trustPasswordMore: 'Flocky Instagram şifreni, e-posta adresini veya giriş kodlarını istemez ve kaydetmez.',
    trustLocal: 'Bu sekmede çalışır',
    trustLocalMore: 'Takipçi listelerin bu tarayıcı sekmesinde işlenir. Flocky’ye ait harici bir sunucuya gönderilmez.',
    trustControl: 'Kontrol sende',
    trustControlMore: 'Flocky yalnızca senin seçtiğin hesaplarda ve açıkça başlattığın işlemlerde çalışır.',
    homeIndependent: 'Flocky bağımsız bir araçtır; Instagram veya Meta ile bağlantılı değildir.',
    pacingMore: 'Flocky; işlemler arasındaki kısa beklemeleri, belirli sayıda işlemden sonraki uzun molaları ve günlük uyarı eşiğini otomatik yönetir. Bu değerler hesap güvenliği için kullanıcı tarafından değiştirilemez. Bu önlemler riski azaltmaya yardımcı olur; Instagram tarafından verilmiş bir güvenlik garantisi değildir.',
    protectOn: 'Korumaya al',
    protectOff: 'Korumadan çıkar',
    protectWhat: 'Bu hesap toplu seçimlere ve takipten çıkarma işlemlerine dahil edilmez.',
    protectToast: '{u} korumaya alındı ⭐',
    protectToastFirst: 'Flocky bu hesabı toplu seçimlerde ve takipten çıkarma işlemlerinde atlayacak.',
    protectMore: 'Korumalı hesaplar, toplu seçim ve takipten çıkarma sırasında otomatik olarak atlanır. Yıldızı kaldırana kadar listede güvende kalırlar.',
    restSubShort: 'Hesabını korumak için güvenli bir mola veriliyor.',
    pauseSupportTitle: 'Flocky’ye küçük bir destek vermek ister misin? 🐦',
    pauseSupportBody: 'Geliştiriciyi takip ederek projeye destek olursan uzun güvenlik molaların yarı süresine iner.',
    pauseSupportNote: 'Takip etmeden de bütün özellikleri kullanmaya devam edebilirsin.',
    pauseSupportFollow: 'Takip Et ve Molayı Kısalt',
    pauseSupportStay: 'Molaya Devam Et',
    supportResults: 'Sonuçları Gör',
    supportNote: 'Takip işlemi Instagram üzerinden kullanıcı tarafından tamamlanır.',
    privacyTitle: 'Bilgi ve gizlilik',
    privacyExcluded: 'Flocky’ye ait geliştirici ve sistem hesapları analiz sonuçlarına dahil edilmez.',
    privacyIndependent: 'Flocky bağımsız bir analiz aracıdır ve Instagram veya Meta ile bağlantılı değildir.',
    confirmLeave: 'Tarama sürüyor. Şimdi çıkarsan sonuçlar kaybolur.'
  };


  STRINGS.es = {
    tagline: 'Descubre quién dejó la bandada.',
    taglineSub: 'Las cuentas que sigues y que nunca te siguieron de vuelta.',

    langTitle: 'Elige tu idioma',
    langSub: 'Puedes cambiarlo después en Ajustes.',
    langContinue: 'Continuar',

    homeDesc: 'Flocky lee tus listas de seguidos y seguidores directamente en esta pestaña, las compara y te deja revisar cada cuenta antes de dejar de seguir a nadie. No se envía nada a ningún servidor.',
    homeStart: 'Iniciar escaneo',
    homeSettings: 'Ajustes',
    homeAccount: 'Sesión iniciada como',

    scanFollowingStep: 'Leyendo cuentas que sigues',
    scanFollowersStep: 'Leyendo tus seguidores',
    scanAnalyzing: 'Comparando listas',
    scanCollected: '{n} cuentas cargadas',
    scanPause: 'Pausar',
    scanResume: 'Reanudar',
    scanCancel: 'Cancelar',

    errAuth: 'No se pudo leer tu sesión. Asegúrate de haber iniciado sesión en instagram.com e inténtalo de nuevo.',
    errRate: 'Instagram está limitando esta cuenta. Espera 10-15 minutos y vuelve a escanear.',
    errGeneric: 'Error en la petición: {msg}',
    errWrongSite: 'Abre instagram.com e inicia sesión, luego pega este script de nuevo.',

    statFollowing: 'Siguiendo',
    statFollowers: 'Seguidores',
    statNonFollowers: 'No te siguen',
    statMutual: 'Mutuos',
    statFans: 'Fans',
    statWhitelist: 'Protegidas',
    statSelected: 'Seleccionadas',
    statShown: 'Mostradas',

    tabNonFollowers: 'No te siguen',
    tabMutual: 'Mutuos',
    tabFans: 'Fans',
    tabWhitelist: 'Protegidas',
    tabHintNonFollowers: 'Tú los sigues, ellos no a ti.',
    tabHintMutual: 'Se siguen mutuamente.',
    tabHintFans: 'Te siguen, pero tú no a ellos.',
    tabHintWhitelist: 'Cuentas que nunca quieres dejar de seguir.',
    emptyList: 'Aquí no hay nada.',

    filters: 'Filtros',
    searchPlaceholder: 'Buscar usuario o nombre',
    fHideVerified: 'Ocultar verificadas',
    fHidePrivate: 'Ocultar privadas',
    fOnlyNoPhoto: 'Solo cuentas sin foto',

    selection: 'Selección',
    selPage: 'Esta página',
    selAll: 'Todo lo mostrado',
    selVerified: 'Verificadas',
    selNoPhoto: 'Sin foto',
    selClear: 'Limpiar',

    badgeVerified: 'Verificada',
    badgePrivate: 'Privada',
    badgeNoPhoto: 'Sin foto',
    badgeProtected: 'Protegida',

    actProtect: 'Proteger selección',
    actUnprotect: 'Quitar protección',
    actExport: 'Exportar',
    actCopy: 'Copiar usuarios',
    actCopied: 'Copiado al portapapeles',
    actUnfollow: 'Dejar de seguir ({n})',
    actNoneSelected: 'Selecciona al menos una cuenta.',
    actRescan: 'Escanear de nuevo',

    pageLabel: 'Página {a} / {b}',

    unfollowConfirm: '¿Dejar de seguir a {n} cuentas? Esto no se puede deshacer desde aquí.',
    unfollowTitle: 'Dejando de seguir',
    unfollowOk: 'Dejaste de seguir a {u}',
    unfollowFail: 'Falló: {u}',
    unfollowDone: 'Terminado. {ok} completadas, {fail} fallidas.',
    unfollowStop: 'Detener',
    unfollowStopped: 'Detenido por ti.',

    setTitle: 'Ajustes',
    setLanguage: 'Idioma',
    setWhitelist: 'Cuentas protegidas',
    setWlCount: '{n} cuentas protegidas',
    setWlExport: 'Exportar lista',
    setWlImport: 'Importar lista',
    setWlClear: 'Vaciar lista',
    setWlMerge: 'Combinar con la actual',
    setWlReplace: 'Reemplazar la actual',
    setWlImportOk: '{n} cuentas importadas.',
    setWlImportErr: 'Archivo inválido: {msg}',
    setWlClearConfirm: '¿Eliminar todas las cuentas protegidas?',

    close: 'Cerrar',
    back: 'Atrás',

    doneTitle: '¡Análisis completado! 🐦',
    doneDesc: 'Tus listas de seguidores se compararon correctamente. Tus resultados están listos.',
    supportTitle: 'Ayuda a que Flocky siga siendo gratis',
    supportBody: 'Si te gusta Flocky, puedes apoyar el proyecto siguiendo al desarrollador en Instagram.',
    supportDevLabel: 'Desarrollador',
    supportFollowBtn: 'Seguir al desarrollador',
    supportFollowPending: 'Enviando…',
    supportFollowError: 'No se pudo enviar la solicitud de seguimiento.',
    supportOpenProfile: 'Abrir el perfil',
    mascotLeft: '@{u} dejó la bandada',
    finaleTitle: '¡Flocky terminó el trabajo! 🐦',
    finaleBubble: '¡Mi trabajo aquí está hecho! ¿Quieres saludar a quien me desarrolla?',
    finaleSupport: 'Si Flocky te ayudó, seguir al desarrollador ayuda a mantenerlo gratis.',
    waitShort: 'Una pausa de seguridad breve',
    waitShortSub: 'Flocky espacia las acciones para ayudar a reducir el riesgo de una restricción temporal de la cuenta.',
    restTitle: 'Flocky está descansando… 💤',
    restSub: 'Demasiadas acciones seguidas pueden hacer que Instagram las restrinja temporalmente, así que Flocky se toma una pausa más larga.',
    scanSupportTitle: 'Ayuda a que Flocky siga gratis 🐦',
    scanSupportBody: 'Si Flocky te está ayudando, seguir al desarrollador apoya su desarrollo.',
    scanSupportLater: 'Ahora no',
    supportThanksToast: 'Gracias por el apoyo 💜',
    dailyNoticeTitle: 'Has alcanzado el umbral de seguridad diario',
    dailyNoticeBody: 'Hoy se han realizado {n} acciones de dejar de seguir. Flocky te avisa para ayudar a reducir el riesgo de un bloqueo temporal de acciones.',
    dailyNoticeAdvice: 'Tomarte un descanso puede ser más seguro para tu cuenta.',
    homePacing: 'Flocky ejecuta las acciones a intervalos controlados.',
    unfollowUnverified: 'No se pudo confirmar la acción para {u}',
    unfollowRestricted: 'Instagram ha limitado temporalmente estas acciones. Flocky se detuvo para proteger tu cuenta. Puedes volver a intentarlo más tarde.',
    runVerifying: 'Comprobando qué cambió realmente…',
    runAll: 'Las cuentas que elegiste han dejado la bandada.',
    runPartial: 'Terminado: algunas cuentas no se pudieron dejar de seguir.',
    runNone: 'No se pudo dejar de seguir a ninguna cuenta.',
    runRestricted: 'Instagram limitó las acciones, así que Flocky se detuvo antes de tiempo.',
    pauseRemaining: 'Continúa en {time}',
    moreInfo: 'Más información',
    trustPassword: 'Nunca pide tu contraseña',
    trustPasswordMore: 'Flocky no pide ni guarda tu contraseña de Instagram, tu correo ni tus códigos de acceso.',
    trustLocal: 'Funciona en esta pestaña',
    trustLocalMore: 'Tus listas de seguidores se procesan en esta pestaña del navegador. No se envían a ningún servidor de Flocky.',
    trustControl: 'Tú tienes el control',
    trustControlMore: 'Flocky solo actúa sobre las cuentas que seleccionas, en operaciones que inicias tú.',
    homeIndependent: 'Flocky es una herramienta independiente, sin relación con Instagram ni Meta.',
    pacingMore: 'Flocky gestiona automáticamente las esperas breves entre acciones, las pausas largas tras cierto número de acciones y un umbral de aviso diario. Estos valores no los puede cambiar el usuario, por seguridad de la cuenta. Ayudan a reducir el riesgo; no son una garantía de seguridad dada por Instagram.',
    protectOn: 'Proteger esta cuenta',
    protectOff: 'Quitar protección',
    protectWhat: 'Las cuentas protegidas quedan fuera de las selecciones masivas y de dejar de seguir.',
    protectToast: '{u} está protegida ⭐',
    protectToastFirst: 'Flocky omitirá esta cuenta en las selecciones masivas y al dejar de seguir.',
    protectMore: 'Las cuentas protegidas se omiten automáticamente en la selección masiva y al dejar de seguir. Permanecen a salvo en la lista hasta que quites la estrella.',
    restSubShort: 'Una pausa de seguridad para mantener tu cuenta protegida.',
    pauseSupportTitle: '¿Quieres apoyar un poco a Flocky? 🐦',
    pauseSupportBody: 'Sigue al desarrollador para apoyar el proyecto y tus pausas largas se reducen a la mitad.',
    pauseSupportNote: 'Todo sigue disponible, sigas o no.',
    pauseSupportFollow: 'Seguir y acortar la pausa',
    pauseSupportStay: 'Seguir en pausa',
    supportResults: 'Ver resultados',
    supportNote: 'El seguimiento lo completas tú, en Instagram.',
    privacyTitle: 'Información y privacidad',
    privacyExcluded: 'Las cuentas de desarrollo y de sistema de Flocky quedan excluidas de los resultados del análisis.',
    privacyIndependent: 'Flocky es una herramienta de análisis independiente y no está afiliada a Instagram ni a Meta.',
    confirmLeave: 'Hay un escaneo en curso. Si sales ahora perderás los resultados.'
  };

  STRINGS.pt = {
    tagline: 'Veja quem saiu do bando.',
    taglineSub: 'As contas que você segue e que nunca te seguiram de volta.',

    langTitle: 'Escolha seu idioma',
    langSub: 'Você pode mudar depois nas Configurações.',
    langContinue: 'Continuar',

    homeDesc: 'O Flocky lê suas listas de seguindo e seguidores direto nesta aba, compara as duas e deixa você revisar cada conta antes de deixar de seguir alguém. Nada é enviado para lugar nenhum.',
    homeStart: 'Iniciar varredura',
    homeSettings: 'Configurações',
    homeAccount: 'Conectado como',

    scanFollowingStep: 'Lendo contas que você segue',
    scanFollowersStep: 'Lendo seus seguidores',
    scanAnalyzing: 'Comparando as listas',
    scanCollected: '{n} contas carregadas',
    scanPause: 'Pausar',
    scanResume: 'Retomar',
    scanCancel: 'Cancelar',

    errAuth: 'Não foi possível ler sua sessão. Confirme que está logado no instagram.com e tente de novo.',
    errRate: 'O Instagram está limitando esta conta. Espere 10-15 minutos e rode de novo.',
    errGeneric: 'Falha na requisição: {msg}',
    errWrongSite: 'Abra o instagram.com e faça login, depois cole este script novamente.',

    statFollowing: 'Seguindo',
    statFollowers: 'Seguidores',
    statNonFollowers: 'Não seguem de volta',
    statMutual: 'Mútuos',
    statFans: 'Fãs',
    statWhitelist: 'Protegidas',
    statSelected: 'Selecionadas',
    statShown: 'Exibidas',

    tabNonFollowers: 'Não seguem de volta',
    tabMutual: 'Mútuos',
    tabFans: 'Fãs',
    tabWhitelist: 'Protegidas',
    tabHintNonFollowers: 'Você segue, mas eles não te seguem.',
    tabHintMutual: 'Vocês se seguem.',
    tabHintFans: 'Eles te seguem, você não segue de volta.',
    tabHintWhitelist: 'Contas que você nunca quer deixar de seguir.',
    emptyList: 'Nada aqui.',

    filters: 'Filtros',
    searchPlaceholder: 'Buscar usuário ou nome',
    fHideVerified: 'Ocultar verificadas',
    fHidePrivate: 'Ocultar privadas',
    fOnlyNoPhoto: 'Só contas sem foto',

    selection: 'Seleção',
    selPage: 'Esta página',
    selAll: 'Tudo exibido',
    selVerified: 'Verificadas',
    selNoPhoto: 'Sem foto',
    selClear: 'Limpar',

    badgeVerified: 'Verificada',
    badgePrivate: 'Privada',
    badgeNoPhoto: 'Sem foto',
    badgeProtected: 'Protegida',

    actProtect: 'Proteger seleção',
    actUnprotect: 'Remover proteção',
    actExport: 'Exportar',
    actCopy: 'Copiar usuários',
    actCopied: 'Copiado para a área de transferência',
    actUnfollow: 'Deixar de seguir ({n})',
    actNoneSelected: 'Selecione ao menos uma conta.',
    actRescan: 'Nova varredura',

    pageLabel: 'Página {a} / {b}',

    unfollowConfirm: 'Deixar de seguir {n} contas? Isso não pode ser desfeito por aqui.',
    unfollowTitle: 'Deixando de seguir',
    unfollowOk: 'Deixou de seguir {u}',
    unfollowFail: 'Falhou: {u}',
    unfollowDone: 'Concluído. {ok} feitas, {fail} falharam.',
    unfollowStop: 'Parar',
    unfollowStopped: 'Interrompido por você.',

    setTitle: 'Configurações',
    setLanguage: 'Idioma',
    setWhitelist: 'Contas protegidas',
    setWlCount: '{n} contas protegidas',
    setWlExport: 'Exportar lista',
    setWlImport: 'Importar lista',
    setWlClear: 'Limpar lista',
    setWlMerge: 'Mesclar com a atual',
    setWlReplace: 'Substituir a atual',
    setWlImportOk: '{n} contas importadas.',
    setWlImportErr: 'Arquivo inválido: {msg}',
    setWlClearConfirm: 'Remover todas as contas protegidas?',

    close: 'Fechar',
    back: 'Voltar',

    doneTitle: 'Análise concluída! 🐦',
    doneDesc: 'Suas listas de seguidores foram comparadas com sucesso. Seus resultados estão prontos.',
    supportTitle: 'Ajude o Flocky a continuar gratuito',
    supportBody: 'Se você gosta do Flocky, pode apoiar o projeto seguindo o desenvolvedor no Instagram.',
    supportDevLabel: 'Desenvolvedor',
    supportFollowBtn: 'Seguir o desenvolvedor',
    supportFollowPending: 'Enviando…',
    supportFollowError: 'Não foi possível enviar o pedido para seguir.',
    supportOpenProfile: 'Abrir o perfil',
    mascotLeft: '@{u} saiu do bando',
    finaleTitle: 'O Flocky cumpriu a missão! 🐦',
    finaleBubble: 'Meu trabalho aqui acabou! Quer mandar um alô para quem me desenvolve?',
    finaleSupport: 'Se o Flocky te ajudou, seguir o desenvolvedor ajuda a mantê-lo gratuito.',
    waitShort: 'Uma pausa de segurança curta',
    waitShortSub: 'O Flocky espaça as ações para ajudar a reduzir o risco de uma restrição temporária da conta.',
    restTitle: 'O Flocky está descansando… 💤',
    restSub: 'Muitas ações seguidas podem levar o Instagram a restringi-las temporariamente, então o Flocky faz uma pausa mais longa.',
    scanSupportTitle: 'Ajude o Flocky a continuar gratuito 🐦',
    scanSupportBody: 'Se o Flocky está te ajudando, seguir o desenvolvedor apoia o projeto.',
    scanSupportLater: 'Agora não',
    supportThanksToast: 'Obrigado pelo apoio 💜',
    dailyNoticeTitle: 'Você atingiu o limite diário de segurança',
    dailyNoticeBody: 'Hoje foram feitas {n} ações de deixar de seguir. O Flocky está te avisando para ajudar a reduzir o risco de um bloqueio temporário de ações.',
    dailyNoticeAdvice: 'Dar uma pausa por um tempo pode ser mais seguro para sua conta.',
    homePacing: 'O Flocky executa as ações em intervalos controlados.',
    unfollowUnverified: 'Não foi possível confirmar a ação para {u}',
    unfollowRestricted: 'O Instagram limitou temporariamente estas ações. O Flocky parou para proteger sua conta. Você pode tentar de novo mais tarde.',
    runVerifying: 'Conferindo o que realmente mudou…',
    runAll: 'As contas que você escolheu saíram do bando.',
    runPartial: 'Concluído — algumas contas não puderam ser removidas.',
    runNone: 'Não foi possível deixar de seguir nenhuma conta.',
    runRestricted: 'O Instagram limitou as ações, então o Flocky parou antes.',
    pauseRemaining: 'Continua em {time}',
    moreInfo: 'Mais informações',
    trustPassword: 'Nunca pede sua senha',
    trustPasswordMore: 'O Flocky não pede nem guarda sua senha do Instagram, seu e-mail ou códigos de acesso.',
    trustLocal: 'Roda nesta aba',
    trustLocalMore: 'Suas listas de seguidores são processadas nesta aba do navegador. Não são enviadas a nenhum servidor do Flocky.',
    trustControl: 'Você no controle',
    trustControlMore: 'O Flocky só age nas contas que você seleciona, em operações que você mesmo inicia.',
    homeIndependent: 'O Flocky é uma ferramenta independente, sem vínculo com o Instagram ou a Meta.',
    pacingMore: 'O Flocky gerencia automaticamente as esperas curtas entre ações, as pausas longas após certo número de ações e um limite diário de aviso. Esses valores não podem ser alterados pelo usuário, por segurança da conta. Eles ajudam a reduzir o risco; não são uma garantia de segurança dada pelo Instagram.',
    protectOn: 'Proteger esta conta',
    protectOff: 'Remover proteção',
    protectWhat: 'Contas protegidas ficam de fora das seleções em massa e de deixar de seguir.',
    protectToast: '{u} está protegida ⭐',
    protectToastFirst: 'O Flocky vai pular esta conta nas seleções em massa e ao deixar de seguir.',
    protectMore: 'Contas protegidas são puladas automaticamente na seleção em massa e ao deixar de seguir. Elas ficam seguras na lista até você tirar a estrela.',
    restSubShort: 'Uma pausa de segurança para manter sua conta protegida.',
    pauseSupportTitle: 'Quer dar uma forcinha ao Flocky? 🐦',
    pauseSupportBody: 'Siga o desenvolvedor para apoiar o projeto e suas pausas longas caem pela metade.',
    pauseSupportNote: 'Tudo continua disponível, seguindo ou não.',
    pauseSupportFollow: 'Seguir e encurtar a pausa',
    pauseSupportStay: 'Continuar na pausa',
    supportResults: 'Ver resultados',
    supportNote: 'O seguir é concluído por você, no Instagram.',
    privacyTitle: 'Informações e privacidade',
    privacyExcluded: 'Contas de desenvolvedor e de sistema do Flocky não entram nos resultados da análise.',
    privacyIndependent: 'O Flocky é uma ferramenta de análise independente e não tem vínculo com o Instagram ou a Meta.',
    confirmLeave: 'Há uma varredura em andamento. Sair agora vai perder os resultados.'
  };

  STRINGS.ru = {
    tagline: 'Узнайте, кто покинул стаю.',
    taglineSub: 'Аккаунты, на которые вы подписаны, но которые не подписаны на вас.',

    langTitle: 'Выберите язык',
    langSub: 'Позже это можно изменить в настройках.',
    langContinue: 'Продолжить',

    homeDesc: 'Flocky читает списки ваших подписок и подписчиков прямо в этой вкладке, сравнивает их и даёт просмотреть каждый аккаунт до отписки. Никакие данные никуда не отправляются.',
    homeStart: 'Начать сканирование',
    homeSettings: 'Настройки',
    homeAccount: 'Вход выполнен как',

    scanFollowingStep: 'Читаем ваши подписки',
    scanFollowersStep: 'Читаем ваших подписчиков',
    scanAnalyzing: 'Сравниваем списки',
    scanCollected: 'Загружено аккаунтов: {n}',
    scanPause: 'Пауза',
    scanResume: 'Продолжить',
    scanCancel: 'Отмена',

    errAuth: 'Не удалось прочитать сессию. Убедитесь, что вы вошли на instagram.com, и повторите.',
    errRate: 'Instagram ограничивает этот аккаунт. Подождите 10-15 минут и запустите заново.',
    errGeneric: 'Ошибка запроса: {msg}',
    errWrongSite: 'Откройте instagram.com, войдите в аккаунт и вставьте скрипт снова.',

    statFollowing: 'Подписки',
    statFollowers: 'Подписчики',
    statNonFollowers: 'Не подписаны в ответ',
    statMutual: 'Взаимные',
    statFans: 'Фанаты',
    statWhitelist: 'Защищённые',
    statSelected: 'Выбрано',
    statShown: 'Показано',

    tabNonFollowers: 'Не подписаны в ответ',
    tabMutual: 'Взаимные',
    tabFans: 'Фанаты',
    tabWhitelist: 'Защищённые',
    tabHintNonFollowers: 'Вы подписаны, а они на вас — нет.',
    tabHintMutual: 'Вы подписаны друг на друга.',
    tabHintFans: 'Они подписаны на вас, а вы на них — нет.',
    tabHintWhitelist: 'Аккаунты, от которых вы никогда не хотите отписываться.',
    emptyList: 'Здесь пусто.',

    filters: 'Фильтры',
    searchPlaceholder: 'Поиск по нику или имени',
    fHideVerified: 'Скрыть верифицированные',
    fHidePrivate: 'Скрыть закрытые',
    fOnlyNoPhoto: 'Только без фото профиля',

    selection: 'Выбор',
    selPage: 'Эта страница',
    selAll: 'Все показанные',
    selVerified: 'Верифицированные',
    selNoPhoto: 'Без фото',
    selClear: 'Сбросить',

    badgeVerified: 'Верифицирован',
    badgePrivate: 'Закрытый',
    badgeNoPhoto: 'Без фото',
    badgeProtected: 'Защищён',

    actProtect: 'Защитить выбранные',
    actUnprotect: 'Снять защиту',
    actExport: 'Экспорт',
    actCopy: 'Копировать ники',
    actCopied: 'Скопировано в буфер обмена',
    actUnfollow: 'Отписаться ({n})',
    actNoneSelected: 'Сначала выберите хотя бы один аккаунт.',
    actRescan: 'Сканировать снова',

    pageLabel: 'Страница {a} / {b}',

    unfollowConfirm: 'Отписаться от {n} аккаунтов? Отменить это отсюда нельзя.',
    unfollowTitle: 'Отписка',
    unfollowOk: 'Отписались от {u}',
    unfollowFail: 'Не удалось: {u}',
    unfollowDone: 'Готово. Успешно: {ok}, с ошибкой: {fail}.',
    unfollowStop: 'Стоп',
    unfollowStopped: 'Остановлено вами.',

    setTitle: 'Настройки',
    setLanguage: 'Язык',
    setWhitelist: 'Защищённые аккаунты',
    setWlCount: 'Защищено аккаунтов: {n}',
    setWlExport: 'Экспортировать список',
    setWlImport: 'Импортировать список',
    setWlClear: 'Очистить список',
    setWlMerge: 'Объединить с текущим',
    setWlReplace: 'Заменить текущий',
    setWlImportOk: 'Импортировано аккаунтов: {n}.',
    setWlImportErr: 'Неверный файл: {msg}',
    setWlClearConfirm: 'Удалить все защищённые аккаунты?',

    close: 'Закрыть',
    back: 'Назад',

    doneTitle: 'Анализ завершён! 🐦',
    doneDesc: 'Списки подписчиков успешно сопоставлены. Результаты готовы.',
    supportTitle: 'Помогите Flocky остаться бесплатным',
    supportBody: 'Если вам нравится Flocky, поддержите проект — подпишитесь на разработчика в Instagram.',
    supportDevLabel: 'Разработчик',
    supportFollowBtn: 'Подписаться на разработчика',
    supportFollowPending: 'Отправляем…',
    supportFollowError: 'Не удалось отправить запрос на подписку.',
    supportOpenProfile: 'Открыть профиль',
    mascotLeft: '@{u} покинул стаю',
    finaleTitle: 'Flocky справился! 🐦',
    finaleBubble: 'Моя работа сделана! Хотите передать привет тому, кто меня создаёт?',
    finaleSupport: 'Если Flocky вам помог, подписка на разработчика помогает оставить его бесплатным.',
    waitShort: 'Короткая пауза для безопасности',
    waitShortSub: 'Flocky распределяет действия во времени, чтобы снизить риск временного ограничения аккаунта.',
    restTitle: 'Flocky отдыхает… 💤',
    restSub: 'Слишком много действий подряд может привести к временному ограничению со стороны Instagram, поэтому Flocky делает более длинную паузу.',
    scanSupportTitle: 'Помогите Flocky остаться бесплатным 🐦',
    scanSupportBody: 'Если Flocky вам помогает, подписка на разработчика поддержит проект.',
    scanSupportLater: 'Не сейчас',
    supportThanksToast: 'Спасибо за поддержку 💜',
    dailyNoticeTitle: 'Вы достигли дневного порога безопасности',
    dailyNoticeBody: 'Сегодня выполнено отписок: {n}. Flocky сообщает об этом, чтобы помочь снизить риск временной блокировки действий.',
    dailyNoticeAdvice: 'Сделать перерыв на время может быть безопаснее для вашего аккаунта.',
    homePacing: 'Flocky выполняет действия с выдержанными интервалами.',
    unfollowUnverified: 'Не удалось подтвердить действие для {u}',
    unfollowRestricted: 'Instagram временно ограничил эти действия. Flocky остановился, чтобы защитить ваш аккаунт. Попробуйте позже.',
    runVerifying: 'Проверяем, что изменилось на самом деле…',
    runAll: 'Выбранные аккаунты покинули стаю.',
    runPartial: 'Готово — от некоторых аккаунтов отписаться не удалось.',
    runNone: 'Отписаться не удалось ни от одного аккаунта.',
    runRestricted: 'Instagram ограничил действия, поэтому Flocky остановился раньше.',
    pauseRemaining: 'Продолжение через {time}',
    moreInfo: 'Подробнее',
    trustPassword: 'Не спрашивает пароль',
    trustPasswordMore: 'Flocky не запрашивает и не сохраняет ваш пароль от Instagram, электронную почту или коды входа.',
    trustLocal: 'Работает в этой вкладке',
    trustLocalMore: 'Списки подписчиков обрабатываются в этой вкладке браузера. Они не отправляются ни на один сервер Flocky.',
    trustControl: 'Управляете вы',
    trustControlMore: 'Flocky работает только с теми аккаунтами, которые вы выбрали, и только в операциях, которые вы запустили сами.',
    homeIndependent: 'Flocky — независимый инструмент, не связанный с Instagram или Meta.',
    pacingMore: 'Flocky автоматически управляет короткими паузами между действиями, длинными паузами после определённого числа действий и дневным порогом предупреждения. Эти значения нельзя изменить — это сделано ради безопасности аккаунта. Они помогают снизить риск, но не являются гарантией безопасности от Instagram.',
    protectOn: 'Защитить этот аккаунт',
    protectOff: 'Снять защиту',
    protectWhat: 'Защищённые аккаунты не попадают в массовый выбор и в отписку.',
    protectToast: '{u} под защитой ⭐',
    protectToastFirst: 'Flocky пропустит этот аккаунт при массовом выборе и отписке.',
    protectMore: 'Защищённые аккаунты автоматически пропускаются при массовом выборе и отписке. Они остаются в списке в безопасности, пока вы не снимете звёздочку.',
    restSubShort: 'Пауза для безопасности, чтобы аккаунт оставался защищённым.',
    pauseSupportTitle: 'Хотите немного поддержать Flocky? 🐦',
    pauseSupportBody: 'Подпишитесь на разработчика в поддержку проекта — и длинные паузы станут вдвое короче.',
    pauseSupportNote: 'Все возможности остаются доступны, подпишетесь вы или нет.',
    pauseSupportFollow: 'Подписаться и сократить паузу',
    pauseSupportStay: 'Остаться на паузе',
    supportResults: 'Смотреть результаты',
    supportNote: 'Подписку вы оформляете сами, в Instagram.',
    privacyTitle: 'Информация и конфиденциальность',
    privacyExcluded: 'Аккаунты разработчика и служебные аккаунты Flocky не включаются в результаты анализа.',
    privacyIndependent: 'Flocky — независимый инструмент анализа, не связанный с Instagram или Meta.',
    confirmLeave: 'Идёт сканирование. Если выйти сейчас, результаты будут потеряны.'
  };


  STRINGS.hi = {
    tagline: 'देखें कौन झुंड छोड़ गया।',
    taglineSub: 'वे अकाउंट जिन्हें आप फ़ॉलो करते हैं पर वे आपको नहीं करते।',

    langTitle: 'अपनी भाषा चुनें',
    langSub: 'इसे बाद में सेटिंग्स से बदला जा सकता है।',
    langContinue: 'आगे बढ़ें',

    homeDesc: 'Flocky आपकी फ़ॉलोइंग और फ़ॉलोअर्स सूची इसी टैब में पढ़ता है, उनकी तुलना करता है और किसी को अनफ़ॉलो करने से पहले हर अकाउंट देखने देता है। कोई भी डेटा कहीं नहीं भेजा जाता।',
    homeStart: 'स्कैन शुरू करें',
    homeSettings: 'सेटिंग्स',
    homeAccount: 'लॉग इन',

    scanFollowingStep: 'आप जिन्हें फ़ॉलो करते हैं, पढ़े जा रहे हैं',
    scanFollowersStep: 'आपके फ़ॉलोअर्स पढ़े जा रहे हैं',
    scanAnalyzing: 'सूचियों की तुलना हो रही है',
    scanCollected: '{n} अकाउंट लोड हुए',
    scanPause: 'रोकें',
    scanResume: 'जारी रखें',
    scanCancel: 'रद्द करें',

    errAuth: 'आपका सेशन नहीं पढ़ा जा सका। सुनिश्चित करें कि आप instagram.com पर लॉग इन हैं और फिर कोशिश करें।',
    errRate: 'Instagram इस अकाउंट पर लिमिट लगा रहा है। 10-15 मिनट रुककर दोबारा स्कैन करें।',
    errGeneric: 'अनुरोध विफल: {msg}',
    errWrongSite: 'पहले instagram.com खोलें और लॉग इन करें, फिर यह स्क्रिप्ट दोबारा पेस्ट करें।',

    statFollowing: 'फ़ॉलोइंग',
    statFollowers: 'फ़ॉलोअर्स',
    statNonFollowers: 'वापस फ़ॉलो नहीं करते',
    statMutual: 'आपसी',
    statFans: 'फ़ैन',
    statWhitelist: 'सुरक्षित',
    statSelected: 'चयनित',
    statShown: 'दिखाए गए',

    tabNonFollowers: 'वापस फ़ॉलो नहीं करते',
    tabMutual: 'आपसी',
    tabFans: 'फ़ैन',
    tabWhitelist: 'सुरक्षित',
    tabHintNonFollowers: 'आप उन्हें फ़ॉलो करते हैं, वे आपको नहीं।',
    tabHintMutual: 'आप एक-दूसरे को फ़ॉलो करते हैं।',
    tabHintFans: 'वे आपको फ़ॉलो करते हैं, आप उन्हें नहीं।',
    tabHintWhitelist: 'वे अकाउंट जिन्हें आप कभी अनफ़ॉलो नहीं करना चाहते।',
    emptyList: 'यहाँ कुछ नहीं है।',

    filters: 'फ़िल्टर',
    searchPlaceholder: 'यूज़रनेम या नाम खोजें',
    fHideVerified: 'वेरिफ़ाइड छिपाएँ',
    fHidePrivate: 'प्राइवेट छिपाएँ',
    fOnlyNoPhoto: 'सिर्फ़ बिना फ़ोटो वाले',

    selection: 'चयन',
    selPage: 'यह पेज',
    selAll: 'सभी दिखाए गए',
    selVerified: 'वेरिफ़ाइड',
    selNoPhoto: 'बिना फ़ोटो',
    selClear: 'हटाएँ',

    badgeVerified: 'वेरिफ़ाइड',
    badgePrivate: 'प्राइवेट',
    badgeNoPhoto: 'फ़ोटो नहीं',
    badgeProtected: 'सुरक्षित',

    actProtect: 'चयनित सुरक्षित करें',
    actUnprotect: 'सुरक्षा हटाएँ',
    actExport: 'एक्सपोर्ट',
    actCopy: 'यूज़रनेम कॉपी करें',
    actCopied: 'क्लिपबोर्ड पर कॉपी हुआ',
    actUnfollow: 'चयनित को अनफ़ॉलो करें ({n})',
    actNoneSelected: 'पहले कम से कम एक अकाउंट चुनें।',
    actRescan: 'दोबारा स्कैन',

    pageLabel: 'पेज {a} / {b}',

    unfollowConfirm: '{n} अकाउंट अनफ़ॉलो करें? यहाँ से इसे वापस नहीं किया जा सकता।',
    unfollowTitle: 'अनफ़ॉलो हो रहा है',
    unfollowOk: '{u} को अनफ़ॉलो किया',
    unfollowFail: 'विफल: {u}',
    unfollowDone: 'पूरा हुआ। {ok} सफल, {fail} विफल।',
    unfollowStop: 'रोकें',
    unfollowStopped: 'आपके द्वारा रोका गया।',

    setTitle: 'सेटिंग्स',
    setLanguage: 'भाषा',
    setWhitelist: 'सुरक्षित अकाउंट',
    setWlCount: '{n} अकाउंट सुरक्षित',
    setWlExport: 'सूची एक्सपोर्ट करें',
    setWlImport: 'सूची इम्पोर्ट करें',
    setWlClear: 'सूची साफ़ करें',
    setWlMerge: 'मौजूदा में जोड़ें',
    setWlReplace: 'मौजूदा को बदलें',
    setWlImportOk: '{n} अकाउंट इम्पोर्ट हुए।',
    setWlImportErr: 'अमान्य फ़ाइल: {msg}',
    setWlClearConfirm: 'सभी सुरक्षित अकाउंट हटाएँ?',

    close: 'बंद करें',
    back: 'वापस',

    doneTitle: 'विश्लेषण पूरा हुआ! 🐦',
    doneDesc: 'आपकी फ़ॉलोअर सूचियों की तुलना सफलतापूर्वक हो गई। आपके नतीजे तैयार हैं।',
    supportTitle: 'Flocky को मुफ़्त बनाए रखने में मदद करें',
    supportBody: 'अगर आपको Flocky पसंद आया, तो Instagram पर डेवलपर को फ़ॉलो करके प्रोजेक्ट का साथ दे सकते हैं।',
    supportDevLabel: 'डेवलपर',
    supportFollowBtn: 'डेवलपर को फ़ॉलो करें',
    supportFollowPending: 'भेजा जा रहा है…',
    supportFollowError: 'फ़ॉलो अनुरोध नहीं भेजा जा सका।',
    supportOpenProfile: 'प्रोफ़ाइल खोलें',
    mascotLeft: '@{u} ने झुंड छोड़ दिया',
    finaleTitle: 'Flocky ने काम पूरा कर दिया! 🐦',
    finaleBubble: 'मेरा काम यहाँ पूरा हुआ! जो मुझे बनाता है, उसे एक छोटा सा नमस्ते भेजना चाहेंगे?',
    finaleSupport: 'अगर Flocky ने मदद की, तो डेवलपर को फ़ॉलो करना इसे मुफ़्त बनाए रखने में मदद करता है।',
    waitShort: 'एक छोटा सुरक्षा विराम',
    waitShortSub: 'Flocky कार्रवाइयों के बीच अंतर रखता है, ताकि अस्थायी अकाउंट प्रतिबंध का जोखिम कम हो।',
    restTitle: 'Flocky आराम कर रहा है… 💤',
    restSub: 'लगातार बहुत ज़्यादा कार्रवाइयाँ करने पर Instagram उन्हें अस्थायी रूप से सीमित कर सकता है, इसलिए Flocky लंबा सुरक्षा विराम लेता है।',
    scanSupportTitle: 'Flocky को मुफ़्त बनाए रखने में मदद करें 🐦',
    scanSupportBody: 'अगर Flocky आपके काम आ रहा है, तो डेवलपर को फ़ॉलो करके इसके विकास का साथ दें।',
    scanSupportLater: 'अभी नहीं',
    supportThanksToast: 'साथ देने के लिए धन्यवाद 💜',
    dailyNoticeTitle: 'आप दैनिक सुरक्षा सीमा तक पहुँच गए हैं',
    dailyNoticeBody: 'आज {n} अनफ़ॉलो किए जा चुके हैं। अस्थायी रोक का जोखिम कम करने में मदद के लिए Flocky आपको बता रहा है।',
    dailyNoticeAdvice: 'थोड़ी देर विराम लेना आपके अकाउंट के लिए ज़्यादा सुरक्षित हो सकता है।',
    homePacing: 'Flocky कार्रवाइयाँ नियंत्रित अंतराल पर करता है।',
    unfollowUnverified: '{u} के लिए कार्रवाई की पुष्टि नहीं हो सकी',
    unfollowRestricted: 'Instagram ने इन कार्रवाइयों को अस्थायी रूप से सीमित कर दिया है। आपका अकाउंट सुरक्षित रखने के लिए Flocky रुक गया। कुछ देर बाद फिर कोशिश कर सकते हैं।',
    runVerifying: 'जाँचा जा रहा है कि असल में क्या बदला…',
    runAll: 'आपने जो अकाउंट चुने थे, वे झुंड से निकल गए।',
    runPartial: 'पूरा हुआ — कुछ अकाउंट अनफ़ॉलो नहीं हो सके।',
    runNone: 'कोई भी अनफ़ॉलो नहीं हो सका।',
    runRestricted: 'Instagram ने कार्रवाइयाँ सीमित कीं, इसलिए Flocky जल्दी रुक गया।',
    pauseRemaining: '{time} में जारी रहेगा',
    moreInfo: 'और जानकारी',
    trustPassword: 'पासवर्ड कभी नहीं माँगता',
    trustPasswordMore: 'Flocky आपका Instagram पासवर्ड, ईमेल या लॉगिन कोड न माँगता है, न सहेजता है।',
    trustLocal: 'इसी टैब में चलता है',
    trustLocalMore: 'आपकी फ़ॉलोअर सूचियाँ इसी ब्राउज़र टैब में संसाधित होती हैं। Flocky के किसी सर्वर पर नहीं भेजी जातीं।',
    trustControl: 'नियंत्रण आपके पास',
    trustControlMore: 'Flocky सिर्फ़ उन्हीं अकाउंट पर काम करता है जो आप चुनते हैं, और उन्हीं कार्रवाइयों में जो आप शुरू करते हैं।',
    homeIndependent: 'Flocky एक स्वतंत्र टूल है; Instagram या Meta से संबद्ध नहीं है।',
    pacingMore: 'Flocky कार्रवाइयों के बीच की छोटी प्रतीक्षा, कुछ कार्रवाइयों के बाद के लंबे विराम और दैनिक चेतावनी सीमा अपने आप संभालता है। अकाउंट सुरक्षा के लिए ये मान उपयोगकर्ता बदल नहीं सकते। ये जोखिम कम करने में मदद करते हैं; यह Instagram की दी हुई सुरक्षा गारंटी नहीं है।',
    protectOn: 'इस अकाउंट को सुरक्षित करें',
    protectOff: 'सुरक्षा हटाएँ',
    protectWhat: 'सुरक्षित अकाउंट थोक चयन और अनफ़ॉलो में शामिल नहीं होते।',
    protectToast: '{u} सुरक्षित है ⭐',
    protectToastFirst: 'Flocky इस अकाउंट को थोक चयन और अनफ़ॉलो में छोड़ देगा।',
    protectMore: 'सुरक्षित अकाउंट थोक चयन और अनफ़ॉलो के दौरान अपने आप छोड़ दिए जाते हैं। जब तक आप तारा नहीं हटाते, वे सूची में सुरक्षित रहते हैं।',
    restSubShort: 'आपका अकाउंट सुरक्षित रखने के लिए एक सुरक्षा विराम।',
    pauseSupportTitle: 'Flocky को थोड़ा सहयोग देना चाहेंगे? 🐦',
    pauseSupportBody: 'डेवलपर को फ़ॉलो करके प्रोजेक्ट का साथ दें और आपके लंबे सुरक्षा विराम आधे हो जाएँगे।',
    pauseSupportNote: 'फ़ॉलो करें या न करें, सारी सुविधाएँ वैसी ही रहती हैं।',
    pauseSupportFollow: 'फ़ॉलो करें और विराम घटाएँ',
    pauseSupportStay: 'विराम जारी रखें',
    supportResults: 'नतीजे देखें',
    supportNote: 'फ़ॉलो करने की प्रक्रिया Instagram पर आप स्वयं पूरी करते हैं।',
    privacyTitle: 'जानकारी और गोपनीयता',
    privacyExcluded: 'Flocky के डेवलपर और सिस्टम अकाउंट विश्लेषण के नतीजों में शामिल नहीं किए जाते।',
    privacyIndependent: 'Flocky एक स्वतंत्र विश्लेषण टूल है और Instagram या Meta से संबद्ध नहीं है।',
    confirmLeave: 'स्कैन चल रहा है। अभी जाने पर परिणाम खो जाएँगे।'
  };

  STRINGS.id = {
    tagline: 'Lihat siapa yang meninggalkan kawanan.',
    taglineSub: 'Akun yang Anda ikuti tetapi tidak pernah follow back.',

    langTitle: 'Pilih bahasa Anda',
    langSub: 'Bisa diubah nanti lewat Pengaturan.',
    langContinue: 'Lanjut',

    homeDesc: 'Flocky membaca daftar following dan followers Anda langsung di tab ini, membandingkannya, lalu membiarkan Anda memeriksa setiap akun sebelum unfollow. Tidak ada data yang dikirim ke mana pun.',
    homeStart: 'Mulai pindai',
    homeSettings: 'Pengaturan',
    homeAccount: 'Masuk sebagai',

    scanFollowingStep: 'Membaca akun yang Anda ikuti',
    scanFollowersStep: 'Membaca followers Anda',
    scanAnalyzing: 'Membandingkan daftar',
    scanCollected: '{n} akun dimuat',
    scanPause: 'Jeda',
    scanResume: 'Lanjutkan',
    scanCancel: 'Batal',

    errAuth: 'Sesi Anda tidak terbaca. Pastikan sudah login di instagram.com lalu coba lagi.',
    errRate: 'Instagram sedang membatasi akun ini. Tunggu 10-15 menit lalu pindai lagi.',
    errGeneric: 'Permintaan gagal: {msg}',
    errWrongSite: 'Buka instagram.com dan login dulu, lalu tempel skrip ini lagi.',

    statFollowing: 'Mengikuti',
    statFollowers: 'Pengikut',
    statNonFollowers: 'Tidak follow back',
    statMutual: 'Saling ikut',
    statFans: 'Fans',
    statWhitelist: 'Dilindungi',
    statSelected: 'Dipilih',
    statShown: 'Ditampilkan',

    tabNonFollowers: 'Tidak follow back',
    tabMutual: 'Saling ikut',
    tabFans: 'Fans',
    tabWhitelist: 'Dilindungi',
    tabHintNonFollowers: 'Anda mengikuti mereka, mereka tidak.',
    tabHintMutual: 'Kalian saling mengikuti.',
    tabHintFans: 'Mereka mengikuti Anda, Anda tidak.',
    tabHintWhitelist: 'Akun yang tidak ingin Anda unfollow.',
    emptyList: 'Tidak ada apa-apa di sini.',

    filters: 'Filter',
    searchPlaceholder: 'Cari username atau nama',
    fHideVerified: 'Sembunyikan terverifikasi',
    fHidePrivate: 'Sembunyikan privat',
    fOnlyNoPhoto: 'Hanya akun tanpa foto',

    selection: 'Pilihan',
    selPage: 'Halaman ini',
    selAll: 'Semua yang tampil',
    selVerified: 'Terverifikasi',
    selNoPhoto: 'Tanpa foto',
    selClear: 'Bersihkan',

    badgeVerified: 'Terverifikasi',
    badgePrivate: 'Privat',
    badgeNoPhoto: 'Tanpa foto',
    badgeProtected: 'Dilindungi',

    actProtect: 'Lindungi pilihan',
    actUnprotect: 'Hapus perlindungan',
    actExport: 'Ekspor',
    actCopy: 'Salin username',
    actCopied: 'Disalin ke clipboard',
    actUnfollow: 'Unfollow pilihan ({n})',
    actNoneSelected: 'Pilih minimal satu akun dulu.',
    actRescan: 'Pindai ulang',

    pageLabel: 'Halaman {a} / {b}',

    unfollowConfirm: 'Unfollow {n} akun? Ini tidak bisa dibatalkan dari sini.',
    unfollowTitle: 'Sedang unfollow',
    unfollowOk: 'Unfollow {u}',
    unfollowFail: 'Gagal: {u}',
    unfollowDone: 'Selesai. {ok} berhasil, {fail} gagal.',
    unfollowStop: 'Hentikan',
    unfollowStopped: 'Dihentikan oleh Anda.',

    setTitle: 'Pengaturan',
    setLanguage: 'Bahasa',
    setWhitelist: 'Akun dilindungi',
    setWlCount: '{n} akun dilindungi',
    setWlExport: 'Ekspor daftar',
    setWlImport: 'Impor daftar',
    setWlClear: 'Kosongkan daftar',
    setWlMerge: 'Gabung dengan yang ada',
    setWlReplace: 'Ganti yang ada',
    setWlImportOk: '{n} akun diimpor.',
    setWlImportErr: 'Berkas tidak valid: {msg}',
    setWlClearConfirm: 'Hapus semua akun dilindungi?',

    close: 'Tutup',
    back: 'Kembali',

    doneTitle: 'Analisis selesai! 🐦',
    doneDesc: 'Daftar followers Anda berhasil dibandingkan. Hasilnya sudah siap.',
    supportTitle: 'Bantu Flocky tetap gratis',
    supportBody: 'Kalau Anda suka Flocky, dukung proyek ini dengan mengikuti pengembangnya di Instagram.',
    supportDevLabel: 'Pengembang',
    supportFollowBtn: 'Ikuti pengembangnya',
    supportFollowPending: 'Mengirim…',
    supportFollowError: 'Permintaan follow tidak bisa dikirim.',
    supportOpenProfile: 'Buka profil',
    mascotLeft: '@{u} meninggalkan kawanan',
    finaleTitle: 'Flocky menuntaskan tugasnya! 🐦',
    finaleBubble: 'Tugasku selesai! Mau menyapa orang yang mengembangkanku?',
    finaleSupport: 'Kalau Flocky membantu, mengikuti pengembangnya membantu menjaganya tetap gratis.',
    waitShort: 'Jeda keamanan singkat',
    waitShortSub: 'Flocky memberi jarak antar tindakan untuk membantu menurunkan risiko pembatasan akun sementara.',
    restTitle: 'Flocky sedang istirahat… 💤',
    restSub: 'Terlalu banyak tindakan berturut-turut bisa membuat Instagram membatasinya sementara, jadi Flocky mengambil jeda keamanan yang lebih panjang.',
    scanSupportTitle: 'Bantu Flocky tetap gratis 🐦',
    scanSupportBody: 'Kalau Flocky membantu Anda, mengikuti pengembangnya mendukung pengembangannya.',
    scanSupportLater: 'Nanti saja',
    supportThanksToast: 'Terima kasih atas dukungannya 💜',
    dailyNoticeTitle: 'Anda mencapai ambang keamanan harian',
    dailyNoticeBody: 'Hari ini sudah dilakukan {n} unfollow. Flocky memberi tahu Anda untuk membantu menurunkan risiko pemblokiran tindakan sementara.',
    dailyNoticeAdvice: 'Beristirahat sejenak bisa lebih aman untuk akun Anda.',
    homePacing: 'Flocky menjalankan tindakan dengan jeda terkendali.',
    unfollowUnverified: 'Tidak bisa memastikan tindakan untuk {u}',
    unfollowRestricted: 'Instagram membatasi tindakan ini untuk sementara. Flocky berhenti demi keamanan akun Anda. Coba lagi setelah beberapa saat.',
    runVerifying: 'Memeriksa apa yang benar-benar berubah…',
    runAll: 'Akun yang Anda pilih sudah keluar dari kawanan.',
    runPartial: 'Selesai — sebagian akun tidak bisa di-unfollow.',
    runNone: 'Tidak ada unfollow yang berhasil dilakukan.',
    runRestricted: 'Instagram membatasi tindakan, jadi Flocky berhenti lebih awal.',
    pauseRemaining: 'Lanjut dalam {time}',
    moreInfo: 'Info selengkapnya',
    trustPassword: 'Tidak pernah meminta kata sandi',
    trustPasswordMore: 'Flocky tidak meminta atau menyimpan kata sandi Instagram, alamat email, maupun kode login Anda.',
    trustLocal: 'Berjalan di tab ini',
    trustLocalMore: 'Daftar pengikut Anda diproses di tab browser ini. Tidak dikirim ke server mana pun milik Flocky.',
    trustControl: 'Kendali di tangan Anda',
    trustControlMore: 'Flocky hanya bekerja pada akun yang Anda pilih, dalam proses yang Anda mulai sendiri.',
    homeIndependent: 'Flocky adalah alat independen; tidak berafiliasi dengan Instagram atau Meta.',
    pacingMore: 'Flocky mengatur sendiri jeda singkat antar tindakan, jeda panjang setelah sejumlah tindakan, dan ambang peringatan harian. Nilai ini tidak bisa diubah pengguna, demi keamanan akun. Semua ini membantu menurunkan risiko; bukan jaminan keamanan dari Instagram.',
    protectOn: 'Lindungi akun ini',
    protectOff: 'Hapus perlindungan',
    protectWhat: 'Akun yang dilindungi tidak masuk ke pilihan massal dan proses unfollow.',
    protectToast: '{u} dilindungi ⭐',
    protectToastFirst: 'Flocky akan melewati akun ini pada pilihan massal dan proses unfollow.',
    protectMore: 'Akun yang dilindungi otomatis dilewati saat pemilihan massal dan unfollow. Mereka tetap aman di daftar sampai Anda melepas bintangnya.',
    restSubShort: 'Jeda keamanan, supaya akun Anda tetap aman.',
    pauseSupportTitle: 'Mau memberi Flocky sedikit dukungan? 🐦',
    pauseSupportBody: 'Ikuti pengembangnya untuk mendukung proyek ini dan jeda panjang Anda menjadi setengahnya.',
    pauseSupportNote: 'Semua fitur tetap tersedia, mau follow atau tidak.',
    pauseSupportFollow: 'Ikuti dan perpendek jeda',
    pauseSupportStay: 'Lanjutkan jeda',
    supportResults: 'Lihat hasil',
    supportNote: 'Proses follow diselesaikan oleh Anda sendiri, di Instagram.',
    privacyTitle: 'Informasi & privasi',
    privacyExcluded: 'Akun pengembang dan akun sistem milik Flocky tidak dimasukkan ke hasil analisis.',
    privacyIndependent: 'Flocky adalah alat analisis independen dan tidak berafiliasi dengan Instagram atau Meta.',
    confirmLeave: 'Pemindaian sedang berjalan. Keluar sekarang akan menghapus hasilnya.'
  };

  STRINGS.zh = {
    tagline: '看看谁离开了鸟群。',
    taglineSub: '你关注了、但从未回关你的账号。',

    langTitle: '选择语言',
    langSub: '之后可在设置中更改。',
    langContinue: '继续',

    homeDesc: 'Flocky 直接在这个标签页中读取你的关注和粉丝列表，进行比对，并让你在取消关注之前逐个查看每个账号。任何数据都不会上传。',
    homeStart: '开始扫描',
    homeSettings: '设置',
    homeAccount: '当前登录',

    scanFollowingStep: '正在读取你关注的账号',
    scanFollowersStep: '正在读取你的粉丝',
    scanAnalyzing: '正在比对列表',
    scanCollected: '已加载 {n} 个账号',
    scanPause: '暂停',
    scanResume: '继续',
    scanCancel: '取消',

    errAuth: '无法读取你的登录状态。请确认已在 instagram.com 登录后重试。',
    errRate: 'Instagram 正在限制此账号。请等待 10-15 分钟后重新扫描。',
    errGeneric: '请求失败：{msg}',
    errWrongSite: '请先打开 instagram.com 并登录，然后再粘贴此脚本。',

    statFollowing: '关注',
    statFollowers: '粉丝',
    statNonFollowers: '未回关',
    statMutual: '互关',
    statFans: '单向粉丝',
    statWhitelist: '已保护',
    statSelected: '已选择',
    statShown: '显示中',

    tabNonFollowers: '未回关',
    tabMutual: '互关',
    tabFans: '单向粉丝',
    tabWhitelist: '已保护',
    tabHintNonFollowers: '你关注了他们，他们没关注你。',
    tabHintMutual: '你们互相关注。',
    tabHintFans: '他们关注了你，你没有关注他们。',
    tabHintWhitelist: '你永远不想取关的账号。',
    emptyList: '这里什么都没有。',

    filters: '筛选',
    searchPlaceholder: '搜索用户名或昵称',
    fHideVerified: '隐藏认证账号',
    fHidePrivate: '隐藏私密账号',
    fOnlyNoPhoto: '仅显示无头像账号',

    selection: '选择',
    selPage: '本页',
    selAll: '全部显示项',
    selVerified: '认证账号',
    selNoPhoto: '无头像',
    selClear: '清空',

    badgeVerified: '已认证',
    badgePrivate: '私密',
    badgeNoPhoto: '无头像',
    badgeProtected: '已保护',

    actProtect: '保护所选',
    actUnprotect: '取消保护',
    actExport: '导出',
    actCopy: '复制用户名',
    actCopied: '已复制到剪贴板',
    actUnfollow: '取消关注所选（{n}）',
    actNoneSelected: '请先至少选择一个账号。',
    actRescan: '重新扫描',

    pageLabel: '第 {a} / {b} 页',

    unfollowConfirm: '确定要取消关注 {n} 个账号吗？此操作无法在这里撤销。',
    unfollowTitle: '正在取消关注',
    unfollowOk: '已取关 {u}',
    unfollowFail: '失败：{u}',
    unfollowDone: '完成。成功 {ok} 个，失败 {fail} 个。',
    unfollowStop: '停止',
    unfollowStopped: '已被你停止。',

    setTitle: '设置',
    setLanguage: '语言',
    setWhitelist: '受保护的账号',
    setWlCount: '已保护 {n} 个账号',
    setWlExport: '导出列表',
    setWlImport: '导入列表',
    setWlClear: '清空列表',
    setWlMerge: '与现有合并',
    setWlReplace: '替换现有',
    setWlImportOk: '已导入 {n} 个账号。',
    setWlImportErr: '文件无效：{msg}',
    setWlClearConfirm: '删除所有受保护的账号吗？',

    close: '关闭',
    back: '返回',

    doneTitle: '分析完成！🐦',
    doneDesc: '你的关注列表已成功比对，结果已经准备好了。',
    supportTitle: '让 Flocky 继续免费',
    supportBody: '如果你喜欢 Flocky，可以在 Instagram 上关注开发者来支持这个项目。',
    supportDevLabel: '开发者',
    supportFollowBtn: '关注开发者',
    supportFollowPending: '发送中…',
    supportFollowError: '关注请求发送失败。',
    supportOpenProfile: '打开主页',
    mascotLeft: '@{u} 离开了鸟群',
    finaleTitle: 'Flocky 完成任务了！🐦',
    finaleBubble: '我的活儿干完啦！要不要跟开发我的人打个招呼？',
    finaleSupport: '如果 Flocky 帮到了你，关注开发者能帮助它继续免费。',
    waitShort: '短暂的安全暂停',
    waitShortSub: 'Flocky 会拉开操作之间的间隔，帮助降低账号被临时限制的风险。',
    restTitle: 'Flocky 正在休息… 💤',
    restSub: '连续进行太多操作可能导致 Instagram 临时限制，因此 Flocky 会进行一次较长的安全暂停。',
    scanSupportTitle: '让 Flocky 继续免费 🐦',
    scanSupportBody: '如果 Flocky 帮到了你，关注开发者可以支持它继续更新。',
    scanSupportLater: '暂不',
    supportThanksToast: '谢谢你的支持 💜',
    dailyNoticeTitle: '你已达到每日安全阈值',
    dailyNoticeBody: '今天已经完成 {n} 次取关。Flocky 提醒你一下，以帮助降低被临时限制操作的风险。',
    dailyNoticeAdvice: '先休息一段时间，对你的账号可能更安全。',
    homePacing: 'Flocky 以受控的间隔执行操作。',
    unfollowUnverified: '无法确认对 {u} 的操作',
    unfollowRestricted: 'Instagram 暂时限制了这些操作。为保护你的账号，Flocky 已停止。过一段时间可以再试。',
    runVerifying: '正在核对实际发生的变化…',
    runAll: '你选择的账号已经离开鸟群。',
    runPartial: '已完成 — 有些账号未能取关。',
    runNone: '没有任何取关操作成功。',
    runRestricted: 'Instagram 限制了操作，Flocky 提前停止了。',
    pauseRemaining: '{time} 后继续',
    moreInfo: '了解更多',
    trustPassword: '从不索要密码',
    trustPasswordMore: 'Flocky 不会索要也不会保存你的 Instagram 密码、邮箱或登录验证码。',
    trustLocal: '只在此标签页运行',
    trustLocalMore: '你的关注列表在这个浏览器标签页中处理，不会发送到任何属于 Flocky 的服务器。',
    trustControl: '主动权在你',
    trustControlMore: 'Flocky 只对你选中的账号、在你亲自发起的操作中执行动作。',
    homeIndependent: 'Flocky 是独立工具，与 Instagram 或 Meta 无关。',
    pacingMore: 'Flocky 会自动管理操作之间的短暂等待、达到一定次数后的长暂停，以及每日提醒阈值。出于账号安全，这些数值不可由用户更改。它们有助于降低风险，但并非 Instagram 给出的安全保证。',
    protectOn: '保护这个账号',
    protectOff: '取消保护',
    protectWhat: '受保护的账号不会进入批量选择和取关操作。',
    protectToast: '{u} 已受保护 ⭐',
    protectToastFirst: 'Flocky 会在批量选择和取关时跳过这个账号。',
    protectMore: '受保护的账号在批量选择和取关时会被自动跳过。在你取消星标之前，它们会一直安全地留在列表中。',
    restSubShort: '这是一次安全暂停，用来保护你的账号。',
    pauseSupportTitle: '想给 Flocky 一点支持吗？🐦',
    pauseSupportBody: '关注开发者支持这个项目，你的长暂停会缩短一半。',
    pauseSupportNote: '关不关注，所有功能都照常可用。',
    pauseSupportFollow: '关注并缩短暂停',
    pauseSupportStay: '继续暂停',
    supportResults: '查看结果',
    supportNote: '关注操作由你本人在 Instagram 上完成。',
    privacyTitle: '信息与隐私',
    privacyExcluded: 'Flocky 的开发者账号与系统账号不会计入分析结果。',
    privacyIndependent: 'Flocky 是独立的分析工具，与 Instagram 或 Meta 无关。',
    confirmLeave: '扫描正在进行中。现在离开将丢失结果。'
  };

  STRINGS.ko = {
    tagline: '무리를 떠난 사람을 확인하세요.',
    taglineSub: '내가 팔로우하지만 맞팔하지 않는 계정.',

    langTitle: '언어 선택',
    langSub: '나중에 설정에서 변경할 수 있습니다.',
    langContinue: '계속',

    homeDesc: 'Flocky는 이 탭에서 직접 팔로잉과 팔로워 목록을 읽어 비교하고, 언팔로우하기 전에 모든 계정을 확인할 수 있게 해줍니다. 어떤 데이터도 외부로 전송되지 않습니다.',
    homeStart: '스캔 시작',
    homeSettings: '설정',
    homeAccount: '로그인 계정',

    scanFollowingStep: '팔로잉 목록을 읽는 중',
    scanFollowersStep: '팔로워 목록을 읽는 중',
    scanAnalyzing: '목록 비교 중',
    scanCollected: '{n}개 계정 불러옴',
    scanPause: '일시정지',
    scanResume: '계속',
    scanCancel: '취소',

    errAuth: '세션을 읽을 수 없습니다. instagram.com에 로그인했는지 확인 후 다시 시도하세요.',
    errRate: 'Instagram이 이 계정을 제한하고 있습니다. 10~15분 후 다시 스캔하세요.',
    errGeneric: '요청 실패: {msg}',
    errWrongSite: '먼저 instagram.com에 접속해 로그인한 뒤 이 스크립트를 다시 붙여넣으세요.',

    statFollowing: '팔로잉',
    statFollowers: '팔로워',
    statNonFollowers: '맞팔 아님',
    statMutual: '맞팔',
    statFans: '팬',
    statWhitelist: '보호됨',
    statSelected: '선택됨',
    statShown: '표시됨',

    tabNonFollowers: '맞팔 아님',
    tabMutual: '맞팔',
    tabFans: '팬',
    tabWhitelist: '보호됨',
    tabHintNonFollowers: '내가 팔로우하지만 상대는 아닙니다.',
    tabHintMutual: '서로 팔로우하고 있습니다.',
    tabHintFans: '상대가 나를 팔로우하지만 나는 아닙니다.',
    tabHintWhitelist: '절대 언팔로우하고 싶지 않은 계정입니다.',
    emptyList: '표시할 항목이 없습니다.',

    filters: '필터',
    searchPlaceholder: '아이디 또는 이름 검색',
    fHideVerified: '인증 계정 숨기기',
    fHidePrivate: '비공개 계정 숨기기',
    fOnlyNoPhoto: '프로필 사진 없는 계정만',

    selection: '선택',
    selPage: '이 페이지',
    selAll: '표시된 전체',
    selVerified: '인증 계정',
    selNoPhoto: '사진 없음',
    selClear: '선택 해제',

    badgeVerified: '인증됨',
    badgePrivate: '비공개',
    badgeNoPhoto: '사진 없음',
    badgeProtected: '보호됨',

    actProtect: '선택 항목 보호',
    actUnprotect: '보호 해제',
    actExport: '내보내기',
    actCopy: '아이디 복사',
    actCopied: '클립보드에 복사됨',
    actUnfollow: '선택 항목 언팔로우 ({n})',
    actNoneSelected: '먼저 계정을 하나 이상 선택하세요.',
    actRescan: '다시 스캔',

    pageLabel: '{a} / {b} 페이지',

    unfollowConfirm: '{n}개 계정을 언팔로우할까요? 여기서는 되돌릴 수 없습니다.',
    unfollowTitle: '언팔로우 중',
    unfollowOk: '{u} 언팔로우 완료',
    unfollowFail: '실패: {u}',
    unfollowDone: '완료. 성공 {ok}건, 실패 {fail}건.',
    unfollowStop: '중지',
    unfollowStopped: '사용자가 중지했습니다.',

    setTitle: '설정',
    setLanguage: '언어',
    setWhitelist: '보호된 계정',
    setWlCount: '{n}개 계정 보호 중',
    setWlExport: '목록 내보내기',
    setWlImport: '목록 가져오기',
    setWlClear: '목록 비우기',
    setWlMerge: '기존과 병합',
    setWlReplace: '기존을 대체',
    setWlImportOk: '{n}개 계정을 가져왔습니다.',
    setWlImportErr: '잘못된 파일: {msg}',
    setWlClearConfirm: '보호된 계정을 모두 삭제할까요?',

    close: '닫기',
    back: '뒤로',

    doneTitle: '분석 완료! 🐦',
    doneDesc: '팔로워 목록을 성공적으로 비교했습니다. 결과가 준비되었습니다.',
    supportTitle: 'Flocky를 무료로 유지하는 데 힘을 보태주세요',
    supportBody: 'Flocky가 마음에 드셨다면 Instagram에서 개발자를 팔로우해 프로젝트를 응원할 수 있습니다.',
    supportDevLabel: '개발자',
    supportFollowBtn: '개발자 팔로우',
    supportFollowPending: '보내는 중…',
    supportFollowError: '팔로우 요청을 보내지 못했습니다.',
    supportOpenProfile: '프로필 열기',
    mascotLeft: '@{u} 님이 무리를 떠났어요',
    finaleTitle: 'Flocky가 임무를 마쳤어요! 🐦',
    finaleBubble: '제 일은 끝났어요! 저를 만든 사람에게 인사 한번 남겨보실래요?',
    finaleSupport: 'Flocky가 도움이 되었다면, 개발자를 팔로우해 무료 유지에 힘을 보탤 수 있어요.',
    waitShort: '짧은 안전 휴식',
    waitShortSub: 'Flocky는 작업 사이에 간격을 두어 일시적인 계정 제한 위험을 줄이는 데 도움을 줍니다.',
    restTitle: 'Flocky가 쉬는 중이에요… 💤',
    restSub: '연속으로 너무 많은 작업을 하면 Instagram이 일시적으로 제한할 수 있어, Flocky가 조금 더 긴 안전 휴식을 가집니다.',
    scanSupportTitle: 'Flocky를 무료로 유지하는 데 힘을 보태주세요 🐦',
    scanSupportBody: 'Flocky가 도움이 되고 있다면, 개발자를 팔로우해 개발을 응원할 수 있어요.',
    scanSupportLater: '나중에',
    supportThanksToast: '응원해 주셔서 고마워요 💜',
    dailyNoticeTitle: '오늘의 안전 기준에 도달했어요',
    dailyNoticeBody: '오늘 {n}건의 언팔로우가 진행되었습니다. 일시적인 작업 제한 위험을 줄이는 데 도움이 되도록 Flocky가 알려드립니다.',
    dailyNoticeAdvice: '잠시 쉬어 가는 편이 계정에 더 안전할 수 있어요.',
    homePacing: 'Flocky는 통제된 간격으로 작업을 진행합니다.',
    unfollowUnverified: '{u} 에 대한 작업을 확인하지 못했어요',
    unfollowRestricted: 'Instagram이 이 작업을 일시적으로 제한했습니다. 계정을 보호하기 위해 Flocky가 중단했어요. 잠시 후 다시 시도해 보세요.',
    runVerifying: '실제로 무엇이 바뀌었는지 확인하는 중…',
    runAll: '선택한 계정들이 무리를 떠났어요.',
    runPartial: '완료 — 일부 계정은 언팔로우하지 못했어요.',
    runNone: '언팔로우를 하나도 진행하지 못했어요.',
    runRestricted: 'Instagram이 작업을 제한해서 Flocky가 일찍 멈췄어요.',
    pauseRemaining: '{time} 후 계속',
    moreInfo: '자세히 보기',
    trustPassword: '비밀번호를 묻지 않아요',
    trustPasswordMore: 'Flocky는 Instagram 비밀번호, 이메일 주소, 로그인 코드를 요구하지도 저장하지도 않습니다.',
    trustLocal: '이 탭에서 실행돼요',
    trustLocalMore: '팔로워 목록은 이 브라우저 탭에서 처리됩니다. Flocky의 어떤 서버로도 전송되지 않습니다.',
    trustControl: '선택은 사용자 몫',
    trustControlMore: 'Flocky는 사용자가 선택한 계정에 대해, 사용자가 직접 시작한 작업에서만 동작합니다.',
    homeIndependent: 'Flocky는 독립적인 도구이며 Instagram 또는 Meta와 제휴 관계가 없습니다.',
    pacingMore: 'Flocky는 작업 사이의 짧은 대기, 일정 횟수 이후의 긴 휴식, 일일 알림 기준을 자동으로 관리합니다. 계정 안전을 위해 이 값은 사용자가 바꿀 수 없습니다. 위험을 줄이는 데 도움이 되지만, Instagram이 보장하는 안전장치는 아닙니다.',
    protectOn: '이 계정 보호하기',
    protectOff: '보호 해제',
    protectWhat: '보호된 계정은 일괄 선택과 언팔로우에서 제외됩니다.',
    protectToast: '{u} 보호됨 ⭐',
    protectToastFirst: 'Flocky가 일괄 선택과 언팔로우에서 이 계정을 건너뜁니다.',
    protectMore: '보호된 계정은 일괄 선택과 언팔로우 중에 자동으로 제외됩니다. 별표를 해제하기 전까지 목록에서 안전하게 유지됩니다.',
    restSubShort: '계정을 안전하게 지키기 위한 휴식입니다.',
    pauseSupportTitle: 'Flocky에 작은 응원을 보내시겠어요? 🐦',
    pauseSupportBody: '개발자를 팔로우해 프로젝트를 응원하면 긴 휴식 시간이 절반으로 줄어듭니다.',
    pauseSupportNote: '팔로우하지 않아도 모든 기능은 그대로 쓸 수 있어요.',
    pauseSupportFollow: '팔로우하고 휴식 줄이기',
    pauseSupportStay: '휴식 계속하기',
    supportResults: '결과 보기',
    supportNote: '팔로우는 사용자가 Instagram에서 직접 완료합니다.',
    privacyTitle: '정보 및 개인정보',
    privacyExcluded: 'Flocky의 개발자 및 시스템 계정은 분석 결과에 포함되지 않습니다.',
    privacyIndependent: 'Flocky는 독립적인 분석 도구이며 Instagram 또는 Meta와 제휴 관계가 없습니다.',
    confirmLeave: '스캔이 진행 중입니다. 지금 나가면 결과가 사라집니다.'
  };

  // A language the user picked before. Only this skips the picker screen.
  function savedLang() {
    var raw = null;
    try { raw = localStorage.getItem(LS.lang); } catch (e) { /* storage blocked */ }
    if (!raw) return null;
    var code = raw.charAt(0) === '"' ? raw.slice(1, -1) : raw;
    return STRINGS[code] ? code : null;
  }

  // A guess from the browser. Used to pre-highlight an option, never to skip.
  function detectLang() {
    var nav = (navigator.language || 'en').toLowerCase();
    if (nav.indexOf('pt') === 0) return 'pt';
    if (nav.indexOf('zh') === 0) return 'zh';
    var base = nav.split('-')[0];
    return STRINGS[base] ? base : 'en';
  }

  function t(key, vars) {
    var dict = STRINGS[state.lang] || STRINGS.en;
    var str = dict[key];
    if (str === undefined) str = STRINGS.en[key];
    if (str === undefined) return key;
    if (!vars) return str;
    return str.replace(/\{(\w+)\}/g, function (m, name) {
      return vars[name] === undefined ? m : String(vars[name]);
    });
  }


  /* ==========================================================================
   * 3. STATE
   * ========================================================================== */

  var state = {
    lang: 'en',
    screen: 'lang',
    demo: false,
    me: { id: null, username: '' },
    whitelist: {},              // id -> user
    following: [],
    followers: [],
    followerIds: null,          // Set of ids
    followingIds: null,
    scan: {
      phase: '',
      loaded: 0,
      paused: false,
      cancelled: false,
      note: '',
      error: ''
    },
    tab: 'non',
    filters: { search: '', hideVerified: false, hidePrivate: false, onlyNoPhoto: false },
    selected: {},               // id -> user
    page: 1,
    settingsOpen: false,
    popover: null,             // key of the explanation panel currently open
    dailyNoticeOpen: false,     // shown once, the day the tally passes the threshold
    doneOpen: false,            // completion dialog shown once a scan lands
    runDoneOpen: false,         // finale scene shown when a run ends naturally
    // `followed` is read from the raw following list before exclusion runs, so
    // the support card can show the right state without the account ever
    // reaching the results.
    // `followed` is read from the raw following list before exclusion runs.
    // `checked` flips once that read is trustworthy, which is what gates the
    // support card; `queued` defers a follow to the scan's own safe point.
    dev: { followed: false, checked: false, pending: false, queued: false,
           dismissed: false, pauseDismissed: false, error: '', removed: 0 },
    toast: null,
    run: {
      active: false,
      stop: false,
      done: 0,
      total: 0,
      ok: 0,
      fail: 0,
      unverified: 0,
      blocked: false,
      reconciled: false,
      counted: 0,
      note: '',
      phase: '',                // 'acting' | 'waiting' | 'longPause' — read by the mascot
      pause: { start: 0, factor: 1, target: 0 },
      log: []
    }
  };

  /* ==========================================================================
   * 4. UTILITIES
   * ========================================================================== */

  function assign(target) {
    for (var i = 1; i < arguments.length; i++) {
      var src = arguments[i];
      if (!src) continue;
      for (var k in src) if (Object.prototype.hasOwnProperty.call(src, k)) target[k] = src[k];
    }
    return target;
  }

  function sleep(ms) {
    return new Promise(function (resolve) { setTimeout(resolve, ms); });
  }

  // Sleep that stays responsive to pause/cancel and ticks a countdown label.
  function waitWithNote(ms, noteKey, onTick) {
    var end = Date.now() + ms;
    return (function step() {
      var left = end - Date.now();
      if (left <= 0) return Promise.resolve();
      if (state.scan.cancelled || state.run.stop) return Promise.resolve();
      if (onTick) onTick(Math.ceil(left / 1000));
      return sleep(Math.min(500, left)).then(step);
    })();
  }

  function jitter(base) {
    // +/-25% so the request pattern never looks like a metronome.
    return Math.round(base * (0.75 + Math.random() * 0.5));
  }

  function getCookie(name) {
    var parts = ('; ' + document.cookie).split('; ' + name + '=');
    if (parts.length !== 2) return null;
    return parts.pop().split(';').shift();
  }

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function num(n) {
    return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  }

  function initialsOf(user) {
    var src = (user.full_name || user.username || '?').trim();
    var parts = src.split(/\s+/);
    var a = parts[0] ? parts[0][0] : '?';
    var b = parts.length > 1 ? parts[1][0] : '';
    return (a + b).toUpperCase();
  }

  function hashHue(str) {
    var h = 0;
    for (var i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) % 360;
    return h;
  }

  /**
   * Reduces every way a handle can be written down to one comparable form:
   * "@AshVibe", " ashvibe ", "instagram.com/ashvibe", and
   * "https://www.instagram.com/ashvibe/?hl=tr" all become "ashvibe".
   */
  function normalizeHandle(value) {
    if (value == null) return '';
    var s = String(value).trim().toLowerCase().replace(/\s+/g, '');
    s = s.replace(/^https?:\/\//, '').replace(/^www\./, '');
    if (s.indexOf('instagram.com/') === 0) s = s.slice('instagram.com/'.length);
    s = s.split('?')[0].split('#')[0];
    s = s.replace(/^\/+/, '').replace(/\/+$/, '');
    return s.replace(/^@+/, '');
  }

  var DEV_HANDLE = normalizeHandle(DEV.username);

  var EXCLUDED = {};
  EXCLUDED_ACCOUNTS.forEach(function (h) {
    var key = normalizeHandle(h);
    if (key) EXCLUDED[key] = true;
  });

  function isExcluded(user) {
    return !!EXCLUDED[normalizeHandle(user && user.username)];
  }

  function hasNoPhoto(user) {
    if (typeof user.noPhoto === 'boolean') return user.noPhoto;   // demo accounts declare it
    if (!user.pic) return true;
    for (var i = 0; i < BLANK_AVATAR_IDS.length; i++) {
      if (user.pic.indexOf(BLANK_AVATAR_IDS[i]) !== -1) return true;
    }
    return false;
  }

  function downloadFile(filename, content, mime) {
    var blob = new Blob([content], { type: mime || 'application/json;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
  }

  function todayStamp() {
    return new Date().toISOString().slice(0, 10);
  }

  /* ---- persistence -------------------------------------------------------- */

  function lsGet(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch (e) {
      return fallback;
    }
  }

  function lsSet(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* quota or blocked */ }
  }

  /**
   * Earlier versions let people edit the pacing and stored their values. Those
   * must never win over the current constants, so the key is dropped outright.
   * Language, theme and the protected list are untouched.
   */
  function purgeLegacyTimings() {
    try { localStorage.removeItem('flocky.settings'); } catch (e) { /* blocked */ }
  }

  /**
   * Account data is stored per Instagram user id. Before the id is known the
   * unscoped name is used, which only happens before a scan has started.
   */
  function scopedKey(base) {
    return state.me.id ? 'flocky.' + state.me.id + '.' + base : 'flocky.' + base;
  }

  /**
   * Pre-1.0 builds stored one whitelist and one daily tally with no account
   * attached. There is no way to tell whose they are, and handing them to
   * whichever account happens to scan first could protect the wrong people or
   * carry someone else's tally. They are discarded rather than guessed at.
   */
  function dropUnattributedStore() {
    ['whitelist', 'daily'].forEach(function (base) {
      try { localStorage.removeItem('flocky.' + base); } catch (e) { /* blocked */ }
    });
  }

  /* ---- daily tally --------------------------------------------------------
   * Counts unfollows performed today so Flocky can say something once the
   * count passes its own notice threshold. This is Flocky's caution, not a
   * published Instagram limit.
   * ------------------------------------------------------------------------ */

  function readDaily() {
    var raw = lsGet(scopedKey('daily'), null);
    if (!raw || typeof raw !== 'object' || raw.date !== todayStamp()) {
      return { date: todayStamp(), count: 0, noticed: false };
    }
    return {
      date: raw.date,
      count: typeof raw.count === 'number' && raw.count >= 0 ? raw.count : 0,
      noticed: !!raw.noticed
    };
  }

  function writeDaily(d) { lsSet(scopedKey('daily'), d); }

  // Returns true the one time the tally crosses the threshold today.
  function countUnfollowForToday() {
    var d = readDaily();
    d.count += 1;
    var crossed = !d.noticed && d.count >= SAFETY.dailyNotice;
    if (crossed) d.noticed = true;
    writeDaily(d);
    return crossed;
  }

  /**
   * Corrects today's tally after the final verification. Counting happens per
   * request during a run; if the closing check disagrees, the day's number has
   * to follow the truth rather than the attempt.
   */
  function adjustDailyTally(delta) {
    if (!delta) return;
    var d = readDaily();
    d.count = Math.max(0, d.count + delta);
    writeDaily(d);
  }

  function loadWhitelist() {
    var raw = lsGet(scopedKey('whitelist'), []);
    var map = {};
    if (Array.isArray(raw)) {
      raw.forEach(function (u) { if (u && u.id) map[u.id] = u; });
    }
    return map;
  }

  function saveWhitelist() {
    lsSet(scopedKey('whitelist'), Object.keys(state.whitelist).map(function (k) { return state.whitelist[k]; }));
  }

  /* ==========================================================================
   * 5. INSTAGRAM API
   * ========================================================================== */

  function RateLimitError(message) {
    this.name = 'RateLimitError';
    this.message = message || 'rate limited';
  }
  RateLimitError.prototype = Object.create(Error.prototype);

  /**
   * Instagram's own web app sends a www-claim with every API call once its
   * session has been issued one, and rejects writes that arrive without it.
   * Reads mostly tolerate its absence, which is why a broken write can sit
   * next to working reads. It lives in sessionStorage; it is a per-session
   * routing value, and it is never logged.
   */
  function wwwClaim() {
    try {
      return sessionStorage.getItem('www-claim-v2') ||
             sessionStorage.getItem('www-claim') || '0';
    } catch (e) {
      return '0';
    }
  }

  function igHeaders() {
    var csrf = getCookie('csrftoken') || '';
    return {
      'x-ig-app-id': IG.appId,
      'x-csrftoken': csrf,
      'x-requested-with': 'XMLHttpRequest',
      'x-ig-www-claim': wwwClaim(),
      'x-asbd-id': IG.asbdId
    };
  }

  function igGet(url) {
    return fetch(url, {
      method: 'GET',
      headers: igHeaders(),
      credentials: 'include',
      mode: 'cors'
    }).then(function (res) {
      if (res.status === 429) throw new RateLimitError('HTTP 429');
      if (res.status === 401 || res.status === 403) throw new Error('HTTP ' + res.status);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return readBody(res).then(function (parsed) {
        // Same rule as writes: a page served where JSON was expected is an error.
        if (parsed.kind !== 'json') throw new ApiFailure('non-json-' + parsed.kind);
        return parsed.json;
      });
    }).then(function (json) {
      if (json && json.message === 'feedback_required') throw new RateLimitError('feedback_required');
      if (json && json.require_login) throw new Error('login required');
      return json;
    });
  }

  // Normalises both the api/v1 shape and the legacy graphql node shape.
  function normalizeUser(raw) {
    return {
      id: String(raw.pk != null ? raw.pk : (raw.pk_id != null ? raw.pk_id : raw.id)),
      username: raw.username || '',
      full_name: raw.full_name || '',
      pic: raw.profile_pic_url || null,
      private: !!raw.is_private,
      verified: !!raw.is_verified
    };
  }

  /**
   * Walks a friendship list page by page, pushing normalised users into `out`
   * as they arrive so the scan screen can show live progress.
   * kind: 'following' | 'followers'
   */
  function fetchFriendships(kind, out) {
    var uid = state.me.id;
    var maxId = null;
    var pages = 0;

    function nextUrl() {
      var u = 'https://' + IG.host + '/api/v1/friendships/' + uid + '/' + kind +
        '/?count=' + IG.pageSize;
      if (maxId != null) u += '&max_id=' + encodeURIComponent(maxId);
      return u;
    }

    function step() {
      if (state.scan.cancelled) return Promise.resolve(out);

      return igGet(nextUrl()).then(function (json) {
        var users = (json && json.users) || [];
        users.forEach(function (raw) { out.push(normalizeUser(raw)); });
        paintScan();

        maxId = json && json.next_max_id != null ? json.next_max_id : null;
        pages++;

        if (maxId == null || users.length === 0) return out;

        return pauseGate()
          .then(function () { return waitWithNote(jitter(SAFETY.scanDelay)); })
          .then(flushDevFollow)          // the safe point between two pages
          .then(function () {
            if (pages % SAFETY.scanBatchSize !== 0) return null;
            // The break is announced, not counted down.
            state.scan.note = t('waitShort');
            paintScan();
            return waitWithNote(jitter(SAFETY.scanBatchPause)).then(function () {
              state.scan.note = '';
              paintScan();
            });
          })
          .then(step);
      });
    }

    return step();
  }

  function pauseGate() {
    if (!state.scan.paused) return Promise.resolve();
    return sleep(400).then(pauseGate);
  }

  /**
   * The single write path. Both friendship actions go through here so they
   * share one set of headers, one rate-limit detector and one error contract.
   */
  function igPost(url, body, extraHeaders) {
    var csrf = getCookie('csrftoken');
    if (!csrf) return Promise.reject(new Error('missing csrftoken'));

    var headers = assign(igHeaders(), { 'content-type': 'application/x-www-form-urlencoded' });
    if (extraHeaders) assign(headers, extraHeaders);

    return fetch(url, {
      method: 'POST',
      headers: headers,
      body: body || '',
      credentials: 'include',
      mode: 'cors'
    }).then(function (res) {
      return readBody(res).then(function (parsed) {
        var verdict = classifyResponse(res, parsed);
        diag('write', {
          endpoint: url.replace(/\/\d+\//, '/:id/').replace('https://' + IG.host, ''),
          http: res.status,
          body: parsed.kind,            // json | html | empty | text
          bytes: parsed.length,
          apiStatus: parsed.json.status === undefined ? null : parsed.json.status,
          hasFriendship: !!parsed.json.friendship_status,
          verdict: verdict.reason
        });
        if (verdict.blocked) throw new RateLimitError(verdict.reason);
        if (!verdict.accepted) throw new ApiFailure(verdict.reason);
        return parsed.json;
      });
    });
  }

  /**
   * Reads a response without ever guessing. An HTML error page answered with
   * HTTP 200 used to be swallowed into an empty object and treated as success;
   * now its shape is known and reported. Only the shape and size are recorded —
   * never the content, which can carry account data.
   */
  function readBody(res) {
    return res.text().then(function (text) {
      var out = { kind: 'empty', length: text ? text.length : 0, json: {} };
      if (!text) return out;

      var head = text.slice(0, 200).replace(/^for ?\(;;\);/, '').trim();
      if (head.charAt(0) === '{' || head.charAt(0) === '[') {
        try {
          out.json = JSON.parse(text.replace(/^for ?\(;;\);/, ''));
          out.kind = 'json';
          return out;
        } catch (e) { /* looked like JSON, was not */ }
      }
      out.kind = /^<(!doctype|html)/i.test(head) ? 'html' : 'text';
      return out;
    }).catch(function () {
      return { kind: 'unreadable', length: 0, json: {} };
    });
  }

  /* ---- diagnostics ---------------------------------------------------------
   * A short in-memory trail for working out why a run behaved the way it did.
   * Never rendered in the product interface, never persisted, and it records
   * only what happened — no cookies, no CSRF token, no session values.
   * Read it with __flocky.diagnostics().
   * ------------------------------------------------------------------------ */

  var DIAG_MAX = 300;
  var diagLog = [];

  function diag(phase, fields) {
    try {
      var entry = assign({ at: new Date().toISOString(), phase: phase }, fields || {});
      diagLog.push(entry);
      if (diagLog.length > DIAG_MAX) diagLog.shift();
    } catch (e) { /* diagnostics must never break a run */ }
  }

  function ApiFailure(reason) {
    this.name = 'ApiFailure';
    this.message = reason || 'request rejected';
    this.reason = reason;
  }
  ApiFailure.prototype = Object.create(Error.prototype);

  /**
   * Instagram answers a rejected write with HTTP 200 and `status: "fail"` far
   * more often than with an error code, so the HTTP status alone says nothing.
   * Everything checked here is an API constant or a boolean field — never a
   * user-visible sentence, which would break on a Turkish or Korean interface.
   */
  function classifyResponse(res, parsed) {
    var j = (parsed && parsed.json) || {};

    if (res.status === 429) return { blocked: true, reason: 'http-429' };
    if (res.status === 401 || res.status === 403) return { blocked: true, reason: 'http-' + res.status };
    if (j.spam === true) return { blocked: true, reason: 'spam' };
    if (j.message === 'feedback_required') return { blocked: true, reason: 'feedback_required' };
    if (j.message === 'checkpoint_required' || j.checkpoint_url) return { blocked: true, reason: 'checkpoint' };
    if (j.message === 'challenge_required' || j.challenge) return { blocked: true, reason: 'challenge' };
    if (j.message === 'login_required' || j.require_login === true || j.requires_login === true) {
      return { blocked: true, reason: 'login_required' };
    }
    if (j.status === 'fail') return { blocked: false, accepted: false, reason: 'status-fail' };
    if (!res.ok) return { blocked: false, accepted: false, reason: 'http-' + res.status };

    // An HTTP 200 carrying an HTML page is Instagram declining to serve the API
    // at all — a redirect to login or an error page. It is not a success.
    if (parsed && parsed.kind !== 'json') {
      return { blocked: false, accepted: false, reason: 'non-json-' + (parsed.kind || 'unknown') };
    }

    // A real API reply always identifies itself. A 200 with neither a status nor
    // a relationship is the shape that used to be mistaken for success.
    if (j.status === undefined && j.friendship_status === undefined &&
        j.friendship_statuses === undefined) {
      return { blocked: false, accepted: false, reason: 'no-api-payload' };
    }

    return { blocked: false, accepted: true, reason: 'ok' };
  }

  function friendshipBody(id) {
    return 'user_id=' + encodeURIComponent(id) + '&container_module=profile';
  }

  // Read the current page's session context on demand. Keep it out of
  // storage and diagnostics, and do not load another page for it.
  function readUnfollowSession() {
    try {
      if (typeof window.require === 'function') {
        var session = window.require('DTSGInitialData');
        if (session && typeof session.token === 'string' && session.token) {
          var revision;
          try {
            var site = window.require('SiteData');
            revision = site && site.client_revision;
          } catch (e) { /* revision is optional */ }
          return { token: session.token, revision: revision };
        }
      }
    } catch (e) { /* the page may not expose its module loader */ }

    var scripts = document.scripts;
    for (var i = 0; i < scripts.length; i++) {
      var source = scripts[i].textContent || '';
      var sessionMatch = /"DTSGInitialData",\s*\[\s*\],\s*\{\s*"token"\s*:\s*"([^"]+)"/.exec(source) ||
        /"dtsg"\s*:\s*\{\s*"token"\s*:\s*"([^"]+)"/.exec(source);
      if (sessionMatch) {
        var revisionMatch = /"client_revision"\s*:\s*(\d+)/.exec(source);
        return { token: sessionMatch[1], revision: revisionMatch && revisionMatch[1] };
      }
    }
    return null;
  }

  /* ---- relationship reads, used to prove what actually happened ------------ */

  // Authoritative single-account check: does the viewer still follow this id?
  function readFollowing(id, stopOnUnexpectedReply) {
    return igGet('https://' + IG.host + '/api/v1/friendships/show/' + id + '/')
      .then(function (json) {
        if (!json || typeof json.following !== 'boolean') return null;   // unknown
        return json.following;
      })
      .catch(function (err) {
        if (stopOnUnexpectedReply && getUnfollowStop(err)) throw err;
        return null;
      });
  }

  // One request for the whole batch, used for the end-of-run reconciliation.
  function readFollowingMany(ids) {
    if (!ids.length) return Promise.resolve({});
    return igPost('https://' + IG.host + '/api/v1/friendships/show_many/',
      'user_ids=' + encodeURIComponent(ids.join(',')))
      .then(function (json) {
        var map = (json && json.friendship_statuses) || {};
        var out = {};
        Object.keys(map).forEach(function (id) {
          if (map[id] && typeof map[id].following === 'boolean') out[id] = map[id].following;
        });
        return out;
      })
      .catch(function () { return {}; });
  }

  /* ---- the unfollow itself ------------------------------------------------- */

  var OUTCOME = { OK: 'ok', FAILED: 'failed', UNVERIFIED: 'unverified', BLOCKED: 'blocked' };

  function getUnfollowStop(err) {
    if (!err) return null;
    if (err.name === 'RateLimitError') return 'unfollowRestricted';
    if (err.name === 'ApiFailure' && err.reason === 'unfollow-session-unavailable') {
      return 'unfollowSessionUnavailable';
    }
    if (err.name === 'ApiFailure' && /^(non-json-|no-api-payload$|http-404$)/.test(err.reason || '')) {
      return 'unfollowUnexpectedReply';
    }
    return null;
  }

  function sendUnfollow(id) {
    if (!onInstagram || !state.me.id || getCookie('ds_user_id') !== state.me.id ||
        !getCookie('csrftoken')) {
      return Promise.reject(new ApiFailure('unfollow-session-unavailable'));
    }
    var session = readUnfollowSession();
    if (!session) return Promise.reject(new ApiFailure('unfollow-session-unavailable'));

    var checksum = 0;
    for (var i = 0; i < session.token.length; i++) checksum += session.token.charCodeAt(i);

    var body = new URLSearchParams(friendshipBody(id));
    body.set('nav_chain', 'PolarisProfilePostsTabRoot:profilePage:1:via_cold_start');
    body.set('jazoest', '2' + checksum);
    body.set('fb_dtsg', session.token);
    var headers = session.revision ? { 'x-instagram-ajax': String(session.revision) } : {};
    var url = 'https://' + IG.host + '/api/v1/friendships/destroy/' + id + '/';
    return igPost(url, body.toString(), headers);
  }

  /**
   * Performs one unfollow and reports what is actually true afterwards.
   * A request that did not throw is NOT success: the reply must show the
   * relationship ended, or a follow-up read must confirm it.
   */
  function unfollowUser(user) {
    // Recheck protection just before any write, including a retry.
    if (state.whitelist[user.id] || isExcluded(user)) {
      return Promise.resolve({ outcome: OUTCOME.FAILED, reason: 'protected' });
    }

    if (state.demo) return demoUnfollow(user);

    return sendUnfollow(user.id)
      .then(function (json) {
        var fs = json && json.friendship_status;
        if (fs && typeof fs.following === 'boolean') {
          if (fs.following === false) {
            return { outcome: OUTCOME.OK, reason: 'friendship_status' };
          }
          // Accepted, yet the relationship is unchanged — the false positive.
          return { outcome: OUTCOME.FAILED, reason: 'still-following' };
        }
        // No relationship in the reply: ask outright rather than assume.
        return readFollowing(user.id, true).then(function (following) {
          if (following === false) return { outcome: OUTCOME.OK, reason: 'verified-read' };
          if (following === true) return { outcome: OUTCOME.FAILED, reason: 'still-following-read' };
          return { outcome: OUTCOME.UNVERIFIED, reason: 'no-relationship-data' };
        });
      }, function (err) {
        if (getUnfollowStop(err)) throw err;
        // A rejected write may still have landed; confirm before calling it failed.
        return readFollowing(user.id, true).then(function (following) {
          if (following === false) return { outcome: OUTCOME.OK, reason: 'verified-after-error' };
          if (following === true) {
            return { outcome: OUTCOME.FAILED, reason: (err && err.reason) || 'request-failed' };
          }
          return { outcome: OUTCOME.UNVERIFIED, reason: (err && err.reason) || 'request-failed' };
        });
      })
      .catch(function (err) {
        var stopMessage = getUnfollowStop(err);
        if (!stopMessage) throw err;
        return { outcome: OUTCOME.BLOCKED, reason: err.reason || err.message, stopMessage: stopMessage };
      });
  }

  // The harness mirrors the real outcome vocabulary, including the false-positive
  // shape, so the interface paths get exercised without an account.
  function demoUnfollow(user) {
    return sleep(120).then(function () {
      var roll = Math.random();
      if (roll < 0.08) return { outcome: OUTCOME.FAILED, reason: 'still-following' };
      if (roll < 0.12) return { outcome: OUTCOME.UNVERIFIED, reason: 'no-relationship-data' };
      return { outcome: OUTCOME.OK, reason: 'friendship_status' };
    });
  }

  function resolveUserId(username) {
    return igGet('https://' + IG.host + '/api/v1/users/web_profile_info/?username=' +
      encodeURIComponent(username)).then(function (json) {
      var id = json && json.data && json.data.user && json.data.user.id;
      if (!id) throw new Error('profile not found');
      return String(id);
    });
  }

  /**
   * Follows one account. Only ever called from the support card, and only from
   * a click the user made — nothing follows anyone on its own.
   */
  function followUser(username) {
    if (state.demo) {
      return sleep(900).then(function () {
        if (Math.random() < 0.15) throw new Error('demo failure');
        return true;
      });
    }

    // Same rule as unfollowing: a reply that did not throw is not proof. The
    // follow only counts once the relationship says so.
    return resolveUserId(username).then(function (id) {
      return igPost('https://' + IG.host + '/api/v1/friendships/create/' + id + '/',
        friendshipBody(id))
        .then(function (json) {
          var fs = json && json.friendship_status;
          if (fs && (fs.following === true || fs.outgoing_request === true)) return true;
          return readFollowing(id).then(function (following) {
            if (following === true) return true;
            throw new ApiFailure('follow-not-applied');
          });
        });
    });
  }

  /* ==========================================================================
   * 6. DEMO DATA
   * ========================================================================== */

  var DEMO_FIRST = ['Alina', 'Theo', 'Mara', 'Jon', 'Elias', 'Nadia', 'Remy', 'Ivy', 'Sofia', 'Cal',
    'Mina', 'Owen', 'Deniz', 'Aylin', 'Kerem', 'Yuna', 'Ravi', 'Priya', 'Wei', 'Lin',
    'Bruno', 'Lucia', 'Dmitri', 'Katya', 'Budi', 'Sari', 'Jisoo', 'Minho', 'Noor', 'Hugo'];
  var DEMO_LAST = ['Moreno', 'Walsh', 'Kim', 'Bell', 'Noor', 'Reyes', 'Park', 'Chen', 'Grant', 'Reed',
    'Torres', 'Voss', 'Yılmaz', 'Demir', 'Kaya', 'Sharma', 'Patel', 'Zhang', 'Silva', 'Costa',
    'Ivanov', 'Petrova', 'Santoso', 'Wijaya', 'Lee', 'Choi', 'Haddad', 'Marchetti'];
  var DEMO_HANDLE = ['studio', 'daily', 'archive', 'supply', 'labs', 'club', 'press', 'works', 'atlas',
    'field', 'signal', 'market', 'frames', 'notes', 'house'];

  var demoTaken = {};

  function demoUser(i) {
    var first = DEMO_FIRST[i % DEMO_FIRST.length];
    var last = DEMO_LAST[(i * 7) % DEMO_LAST.length];

    // The name pools are small, so disambiguate any handle that repeats.
    var handle = first.toLowerCase() + '.' + DEMO_HANDLE[(i * 3) % DEMO_HANDLE.length];
    if (demoTaken[handle]) handle += ++demoTaken[handle];
    else demoTaken[handle] = 1;

    return {
      id: 'demo-' + i,
      username: handle,
      full_name: first + ' ' + last,
      pic: null,                       // always drawn as an initials tile
      noPhoto: i % 9 === 0,            // only some are flagged, so the badge means something
      private: i % 5 === 0,
      verified: i % 11 === 0
    };
  }

  function buildDemoData() {
    demoTaken = {};
    var following = [];
    var followers = [];
    for (var i = 0; i < 260; i++) following.push(demoUser(i));
    // 60% of the people you follow follow you back.
    for (var j = 0; j < 260; j++) if (j % 5 !== 0 && j % 7 !== 0) followers.push(following[j]);
    // Plus 90 accounts that follow you without being followed back.
    for (var k = 1000; k < 1090; k++) followers.push(demoUser(k));
    return { following: following, followers: followers };
  }


  /* ==========================================================================
   * 7. STYLES
   * ========================================================================== */

  var CSS = [
    '#fl-root{',
    '  all:initial;',
    '  position:fixed;inset:0;z-index:2147483000;',
    '  display:block;overflow:auto;',
    '  font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"Helvetica Neue",Arial,',
    '    "Noto Sans","Noto Sans Devanagari","Noto Sans KR","Noto Sans SC",sans-serif;',
    '  font-size:15px;line-height:1.5;color:#f2f2f7;',
    '  background:',
    '    radial-gradient(900px 600px at 12% -10%,rgba(124,92,255,.22),transparent 60%),',
    '    radial-gradient(820px 540px at 92% 0%,rgba(63,71,201,.26),transparent 62%),',
    '    #070a1a;',
    '  -webkit-font-smoothing:antialiased;',
    '}',
    '#fl-root *,#fl-root *::before,#fl-root *::after{box-sizing:border-box}',
    '#fl-root div,#fl-root section,#fl-root header,#fl-root aside,#fl-root main,#fl-root nav,',
    '#fl-root p,#fl-root h1,#fl-root h2,#fl-root h3,#fl-root h4,#fl-root ul,#fl-root li,',
    '#fl-root label,#fl-root span,#fl-root strong,#fl-root small,#fl-root form{',
    '  margin:0;padding:0;border:0;background:none;color:inherit;font:inherit;',
    '  text-align:left;list-style:none;text-decoration:none;letter-spacing:normal;',
    '}',
    '#fl-root h1{font-size:34px;line-height:1.15;font-weight:750}',
    '#fl-root h2{font-size:21px;font-weight:700}',
    '#fl-root h3{font-size:15px;font-weight:700}',
    '#fl-root small{font-size:12.5px}',
    '#fl-root strong{font-weight:700}',
    '#fl-root button{',
    '  margin:0;font:inherit;color:inherit;cursor:pointer;border:1px solid transparent;',
    '  background:none;border-radius:10px;text-align:center;letter-spacing:normal;',
    '  -webkit-appearance:none;appearance:none;',
    '}',
    '#fl-root button:disabled{cursor:not-allowed;opacity:.45}',
    '#fl-root input[type=text],#fl-root input[type=number]{',
    '  margin:0;font:inherit;color:#f2f2f7;background:rgba(255,255,255,.05);',
    '  border:1px solid rgba(255,255,255,.12);border-radius:10px;padding:9px 12px;',
    '  -webkit-appearance:none;appearance:none;outline:none;width:100%;',
    '}',
    '#fl-root input[type=text]:focus,#fl-root input[type=number]:focus{',
    '  border-color:rgba(124,92,255,.75);background:rgba(124,92,255,.08)',
    '}',
    '#fl-root input[type=checkbox],#fl-root input[type=radio]{',
    '  width:16px;height:16px;accent-color:#7c5cff;cursor:pointer;flex:0 0 auto;margin:0',
    '}',
    '#fl-root img{display:block;max-width:100%;border:0}',
    '#fl-root svg{display:block;flex:0 0 auto;overflow:visible}',

    /* --- shared bits --- */
    '#fl-root .fl-wrap{max-width:1240px;margin:0 auto;padding:0 20px}',
    '#fl-root .fl-center{min-height:100vh;display:flex;align-items:center;justify-content:center;padding:32px 20px}',
    '#fl-root .fl-card{background:rgba(255,255,255,.045);border:1px solid rgba(255,255,255,.09);',
    '  border-radius:18px;padding:24px;backdrop-filter:blur(8px)}',
    '#fl-root .fl-muted{color:#9d9dad}',
    '#fl-root .fl-accent{color:#a78bff}',
    '#fl-root .fl-row{display:flex;align-items:center;gap:10px}',
    '#fl-root .fl-col{display:flex;flex-direction:column;gap:10px}',
    '#fl-root .fl-spread{display:flex;align-items:center;justify-content:space-between;gap:12px}',
    '#fl-root .fl-wrapflex{display:flex;flex-wrap:wrap;gap:8px}',
    '#fl-root .fl-hr{height:1px;background:rgba(255,255,255,.09);margin:16px 0}',

    '#fl-root .fl-btn{padding:10px 16px;font-weight:650;font-size:14px;',
    '  background:rgba(255,255,255,.07);border-color:rgba(255,255,255,.12);',
    '  transition:background .15s ease,border-color .15s ease,transform .1s ease}',
    '#fl-root .fl-btn:hover:not(:disabled){background:rgba(255,255,255,.13);border-color:rgba(255,255,255,.22)}',
    '#fl-root .fl-btn:active:not(:disabled){transform:translateY(1px)}',
    '#fl-root .fl-btn-primary{background:linear-gradient(135deg,#4b52e0,#8b5cf6);border-color:transparent;color:#fff}',
    '#fl-root .fl-btn-primary:hover:not(:disabled){background:linear-gradient(135deg,#5a61ee,#9a6dff)}',
    '#fl-root .fl-btn-danger{background:#e0324a;border-color:transparent;color:#fff}',
    '#fl-root .fl-btn-danger:hover:not(:disabled){background:#f03d56}',
    '#fl-root .fl-btn-lg{padding:14px 24px;font-size:16px;border-radius:12px}',
    '#fl-root .fl-btn-sm{padding:6px 11px;font-size:12.5px;border-radius:8px}',
    '#fl-root .fl-btn-block{width:100%}',

    '#fl-root .fl-pill{display:inline-flex;align-items:center;gap:6px;padding:4px 10px;border-radius:999px;',
    '  font-size:11.5px;font-weight:650;border:1px solid rgba(255,255,255,.14);',
    '  background:rgba(255,255,255,.06);white-space:nowrap}',
    '#fl-root .fl-pill-verified{color:#6fc5ff;border-color:rgba(111,197,255,.35);background:rgba(111,197,255,.1)}',
    '#fl-root .fl-pill-private{color:#6ee7a8;border-color:rgba(110,231,168,.35);background:rgba(110,231,168,.1)}',
    '#fl-root .fl-pill-nophoto{color:#ffc46b;border-color:rgba(255,196,107,.35);background:rgba(255,196,107,.1)}',
    '#fl-root .fl-pill-protected{color:#c9a6ff;border-color:rgba(201,166,255,.4);background:rgba(201,166,255,.12)}',

    '#fl-root .fl-mark{flex:0 0 auto;filter:drop-shadow(0 6px 16px rgba(124,92,255,.35))}',
    '#fl-root .fl-brand{display:flex;align-items:center;gap:11px}',
    '#fl-root .fl-brand-name{font-size:17px;font-weight:750;letter-spacing:-.2px}',
    '#fl-root .fl-brand-ver{font-size:11px;color:#7f7f90;font-weight:600}',

    /* --- language screen --- */
    '#fl-root .fl-lang-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-top:22px}',
    '#fl-root .fl-lang{display:flex;align-items:center;gap:11px;padding:13px 14px;border-radius:12px;',
    '  background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.1);text-align:left}',
    '#fl-root .fl-lang:hover{background:rgba(255,255,255,.1);border-color:rgba(255,255,255,.22)}',
    '#fl-root .fl-lang-on{background:rgba(124,92,255,.18);border-color:#7c5cff}',
    '#fl-root .fl-lang-flag{font-size:22px;line-height:1}',
    '#fl-root .fl-lang-label{font-weight:650;font-size:14.5px}',

    /* --- home --- */
    '#fl-root .fl-hero{max-width:640px;text-align:center}',
    '#fl-root .fl-hero h1{margin-bottom:14px;background:linear-gradient(120deg,#fff,#b3c1ff);',
    '  -webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent}',
    '#fl-root .fl-hero p{color:#a2a6bd;font-size:15.5px;margin-bottom:26px}',
    '#fl-root .fl-hero .fl-lede{color:#c7cdf0;font-size:17px;font-weight:600;margin-bottom:12px}',
    '#fl-root .fl-hero-actions{display:flex;gap:10px;justify-content:center;flex-wrap:wrap}',
    '#fl-root .fl-note{margin-top:22px;font-size:12.5px;color:#8b8b9b}',
    '#fl-root .fl-pacing{margin-top:18px;padding:13px 16px;border-radius:12px;text-align:left;',
    '  background:rgba(124,92,255,.08);border:1px solid rgba(124,92,255,.24)}',
    '#fl-root .fl-pacing p{font-size:13px;color:#c8ccea}',
    '#fl-root .fl-pacing small{display:block;margin-top:5px;font-size:11.5px;color:#8b90ad}',
    '#fl-root .fl-warn{margin-top:14px;padding:12px 14px;border-radius:12px;font-size:13px;',
    '  color:#ffd39a;background:rgba(255,176,32,.1);border:1px solid rgba(255,176,32,.28);text-align:left}',

    /* --- scan --- */
    '#fl-root .fl-scan{width:100%;max-width:520px;text-align:center}',
    '#fl-root .fl-scan h2{margin-bottom:6px}',
    '#fl-root .fl-steps{margin:22px 0 6px;display:flex;flex-direction:column;gap:10px;text-align:left}',
    '#fl-root .fl-step{display:flex;align-items:center;gap:11px;padding:11px 13px;border-radius:12px;',
    '  background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.08);font-size:14px}',
    '#fl-root .fl-step-on{border-color:rgba(124,92,255,.55);background:rgba(124,92,255,.1)}',
    '#fl-root .fl-step-done{color:#8fe8b6}',
    '#fl-root .fl-dot{width:9px;height:9px;border-radius:50%;background:#4a4a58;flex:0 0 auto}',
    '#fl-root .fl-step-on .fl-dot{background:#a78bff;box-shadow:0 0 0 4px rgba(167,139,255,.2)}',
    '#fl-root .fl-step-done .fl-dot{background:#37d67a}',
    '#fl-root .fl-step-count{margin-left:auto;font-variant-numeric:tabular-nums;color:#9d9dad;font-size:13px}',
    '#fl-root .fl-bar{height:6px;border-radius:999px;background:rgba(255,255,255,.08);overflow:hidden;margin:18px 0 10px}',
    '#fl-root .fl-bar-fill{height:100%;border-radius:999px;background:linear-gradient(90deg,#4b6bff,#a06bff);',
    '  width:0;transition:width .4s ease}',
    '#fl-root .fl-bar-idle{background:linear-gradient(90deg,transparent,rgba(167,139,255,.9),transparent);',
    '  width:35%;animation:fl-slide 1.4s ease-in-out infinite}',
    '@keyframes fl-slide{0%{transform:translateX(-100%)}100%{transform:translateX(330%)}}',

    /* --- app shell --- */
    '#fl-root .fl-top{position:sticky;top:0;z-index:5;background:rgba(10,10,15,.82);',
    '  backdrop-filter:blur(14px);border-bottom:1px solid rgba(255,255,255,.09)}',
    '#fl-root .fl-top-in{display:flex;align-items:center;gap:14px;height:62px}',
    '#fl-root .fl-search{flex:1;max-width:340px;margin-left:auto}',
    '#fl-root .fl-icon-btn{width:38px;height:38px;display:inline-flex;align-items:center;justify-content:center;',
    '  border-radius:10px;background:rgba(255,255,255,.07);border-color:rgba(255,255,255,.12);',
    '  font-size:17px;line-height:1;flex:0 0 auto}',
    '#fl-root .fl-icon-btn:hover{background:rgba(255,255,255,.14)}',

    '#fl-root .fl-stats{display:flex;gap:8px;flex-wrap:wrap;padding:16px 0 4px}',
    '#fl-root .fl-stat{flex:1 1 140px;min-width:120px;padding:12px 14px;border-radius:14px;',
    '  background:rgba(255,255,255,.045);border:1px solid rgba(255,255,255,.08)}',
    '#fl-root .fl-stat b{display:block;font-size:22px;font-weight:750;font-variant-numeric:tabular-nums}',
    '#fl-root .fl-stat span{font-size:12px;color:#9d9dad}',
    '#fl-root .fl-stat-hot b{color:#ff8fa3}',

    '#fl-root .fl-layout{display:grid;grid-template-columns:264px minmax(0,1fr);gap:18px;padding:16px 0 40px;align-items:start}',
    '#fl-root .fl-side{position:sticky;top:78px;display:flex;flex-direction:column;gap:14px}',
    '#fl-root .fl-panel{background:rgba(255,255,255,.045);border:1px solid rgba(255,255,255,.08);',
    '  border-radius:16px;padding:14px}',
    '#fl-root .fl-panel h3{margin-bottom:10px;font-size:11.5px;text-transform:uppercase;',
    '  letter-spacing:.09em;color:#8b8b9b}',
    '#fl-root .fl-check{display:flex;align-items:center;gap:9px;padding:7px 8px;border-radius:9px;',
    '  font-size:13.5px;cursor:pointer}',
    '#fl-root .fl-check:hover{background:rgba(255,255,255,.05)}',
    '#fl-root .fl-grid2{display:grid;grid-template-columns:1fr 1fr;gap:7px}',

    '#fl-root .fl-tabs{display:flex;gap:7px;flex-wrap:wrap;margin-bottom:12px}',
    '#fl-root .fl-tab{padding:9px 14px;border-radius:11px;font-size:13.5px;font-weight:650;color:#9d9dad;',
    '  background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.08)}',
    '#fl-root .fl-tab:hover{color:#f2f2f7;background:rgba(255,255,255,.09)}',
    '#fl-root .fl-tab-on{color:#fff;background:rgba(124,92,255,.2);border-color:#7c5cff}',
    '#fl-root .fl-tab-count{margin-left:6px;opacity:.75;font-variant-numeric:tabular-nums}',
    '#fl-root .fl-tabhint{font-size:12.5px;color:#8b8b9b;margin-bottom:12px}',

    /* --- list --- */
    '#fl-root .fl-list{display:flex;flex-direction:column;gap:8px}',
    '#fl-root .fl-item{display:flex;align-items:center;gap:13px;padding:11px 13px;border-radius:14px;',
    '  background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.07);cursor:pointer}',
    '#fl-root .fl-item:hover{background:rgba(255,255,255,.075);border-color:rgba(255,255,255,.15)}',
    '#fl-root .fl-item-on{background:rgba(124,92,255,.14);border-color:rgba(124,92,255,.6)}',
    '#fl-root .fl-av{width:46px;height:46px;border-radius:14px;flex:0 0 auto;object-fit:cover;',
    '  background:rgba(255,255,255,.08)}',
    '#fl-root .fl-av-txt{display:flex;align-items:center;justify-content:center;font-weight:750;font-size:15px;color:#fff}',
    '#fl-root .fl-meta{min-width:0;flex:1}',
    '#fl-root .fl-uname{font-weight:700;font-size:14.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '#fl-root .fl-uname a{color:inherit;text-decoration:none}',
    '#fl-root .fl-uname a:hover{text-decoration:underline}',
    '#fl-root .fl-fname{font-size:12.5px;color:#9d9dad;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '#fl-root .fl-badges{display:flex;gap:5px;flex-wrap:wrap;margin-top:5px}',
    '#fl-root .fl-shield{font-size:17px;padding:6px;border-radius:9px;background:rgba(255,255,255,.06);',
    '  border-color:rgba(255,255,255,.1);line-height:1}',
    '#fl-root .fl-shield:hover{background:rgba(201,166,255,.2)}',
    '#fl-root .fl-empty{padding:44px 20px;text-align:center;color:#8b8b9b;font-size:14px}',
    '#fl-root .fl-pager{display:flex;align-items:center;justify-content:center;gap:12px;padding:20px 0 4px;',
    '  font-size:13.5px;color:#9d9dad;font-variant-numeric:tabular-nums}',

    /* --- unfollow run --- */
    '#fl-root .fl-run{max-width:720px;margin:0 auto;padding:26px 0 40px}',
    '#fl-root .fl-log{display:flex;flex-direction:column;gap:5px;margin-top:16px;max-height:52vh;overflow:auto;',
    '  padding-right:4px}',
    '#fl-root .fl-log-row{display:flex;align-items:center;gap:9px;padding:8px 11px;border-radius:10px;',
    '  font-size:13.5px;background:rgba(255,255,255,.04)}',
    '#fl-root .fl-log-ok{color:#8fe8b6}',
    '#fl-root .fl-log-fail{color:#ff9aa8;background:rgba(224,50,74,.1)}',
    '#fl-root .fl-log-idx{margin-left:auto;font-size:12px;color:#7f7f90;font-variant-numeric:tabular-nums}',

    /* --- modal --- */
    '#fl-root .fl-backdrop{position:fixed;inset:0;z-index:20;background:rgba(4,4,8,.72);',
    '  backdrop-filter:blur(6px);display:flex;align-items:flex-start;justify-content:center;',
    '  padding:40px 20px;overflow:auto}',
    '#fl-root .fl-modal{width:100%;max-width:620px;background:#14141c;border:1px solid rgba(255,255,255,.11);',
    '  border-radius:18px;padding:22px}',
    '#fl-root .fl-field{display:flex;align-items:center;gap:12px;padding:9px 0}',
    '#fl-root .fl-field label{flex:1;font-size:13.5px}',
    '#fl-root .fl-field input{width:110px;flex:0 0 auto;text-align:right}',
    '#fl-root .fl-field small{width:34px;color:#8b8b9b}',

    /* --- completion dialog --- */
    '#fl-root .fl-done{position:relative;max-width:470px;padding:26px 24px 22px}',
    '#fl-root .fl-done-x{position:absolute;top:14px;right:14px}',
    '#fl-root .fl-done-head{text-align:center;display:flex;flex-direction:column;align-items:center;gap:9px}',
    '#fl-root .fl-done-head h2{font-size:23px;text-align:center}',
    '#fl-root .fl-done-head p{font-size:14.5px;text-align:center;max-width:34ch}',
    '#fl-root .fl-support{margin-top:22px;padding:18px;border-radius:14px;',
    '  border:1px solid rgba(124,92,255,.32);background:rgba(124,92,255,.09)}',
    '#fl-root .fl-support h3{font-size:15.5px;margin-bottom:7px}',
    '#fl-root .fl-support p{font-size:13.5px;color:#c2c6e2;margin-bottom:14px}',
    '#fl-root .fl-dev{display:flex;align-items:center;gap:12px;padding:11px 13px;border-radius:12px;',
    '  border:1px solid rgba(255,255,255,.14);background:rgba(0,0,0,.28);text-decoration:none;color:inherit}',
    '#fl-root .fl-dev:hover{border-color:rgba(110,231,200,.55);background:rgba(0,0,0,.4)}',
    '#fl-root .fl-dev-avatar{display:flex;align-items:center;justify-content:center;width:40px;height:40px;',
    '  border-radius:50%;background:linear-gradient(135deg,#3f47c9,#8b5cf6);font-size:20px;flex:0 0 auto}',
    '#fl-root .fl-dev-meta{display:flex;flex-direction:column;min-width:0;flex:1}',
    '#fl-root .fl-dev-label{font-size:11px;text-transform:uppercase;letter-spacing:.09em;color:#9aa0c0}',
    '#fl-root .fl-dev-meta strong{font-size:16px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '#fl-root .fl-dev-go{color:#6ee7c8;font-size:16px;flex:0 0 auto}',
    '#fl-root .fl-done-actions{display:flex;gap:9px;margin-top:15px}',
    '#fl-root .fl-done-cta{flex:1;display:inline-flex;align-items:center;justify-content:center;',
    '  text-decoration:none;text-align:center}',
    '#fl-root .fl-done-note{display:block;margin-top:12px;text-align:center;color:#8b90ad;font-size:11.5px}',
    '#fl-root .fl-done-ok{background:rgba(53,185,142,.16);border:1px solid rgba(53,185,142,.5);',
    '  color:#8fe8b6;cursor:default;font-weight:650}',
    '#fl-root .fl-done-error{margin-top:13px;padding:10px 12px;border-radius:10px;font-size:12.5px;',
    '  color:#ffb3bd;background:rgba(224,50,74,.12);border:1px solid rgba(224,50,74,.4)}',
    '#fl-root .fl-done-error a{color:#fff;text-decoration:underline}',
    '@media (max-width:520px){',
    ' #fl-root .fl-done{padding:22px 16px 18px}',
    ' #fl-root .fl-done-head h2{font-size:20px}',
    ' #fl-root .fl-done-actions{flex-direction:column}',
    '}',

    /* --- mascot stage ---
     * transform/opacity only, no blur, no shadows, no per-action DOM. */
    '#fl-root .fl-stage-slot{display:flex;justify-content:center;width:100%;margin:14px 0 12px}',
    '#fl-root .fl-stage{position:relative;flex:0 0 auto;width:208px;max-width:100%;height:112px;',
    '  border-radius:16px;overflow:hidden;',
    '  background:rgba(124,92,255,.09);border:1px solid rgba(124,92,255,.24)}',
    '#fl-root .fl-stage-lg .fl-stage{width:220px;height:124px}',
    '#fl-root .fl-bird{position:absolute;left:2px;bottom:2px;width:126px;height:88px}',
    '#fl-root .fl-perch{opacity:0}',
    '#fl-root .fl-ring{opacity:.9}',

    '@keyframes fl-bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-2.5px)}}',
    '@keyframes fl-look{0%,100%{transform:rotate(-3.5deg)}50%{transform:rotate(3.5deg)}}',
    '@keyframes fl-blink{0%,92%,100%{transform:scaleY(1)}96%{transform:scaleY(.08)}}',
    /* carry: Flocky steps up to the card, closes its beak on the edge, and
     * flies it out of the flock. Bird and card share the same translate during
     * the carry so they read as one moving group. */
    '@keyframes fl-carry-bird{',
    '  0%{transform:translate(0,0) rotate(0)}',
    '  14%{transform:translate(9px,0) rotate(4deg)}',
    '  22%{transform:translate(13px,3px) rotate(8deg)}',
    '  30%{transform:translate(12px,1px) rotate(6deg)}',
    '  46%{transform:translate(26px,-14px) rotate(-3deg)}',
    '  62%{transform:translate(44px,-26px) rotate(-6deg)}',
    '  76%{transform:translate(58px,-34px) rotate(-7deg)}',
    '  88%{transform:translate(58px,-34px) rotate(-7deg)}',
    '  100%{transform:translate(0,0) rotate(0)}}',
    '@keyframes fl-carry-head{0%,12%{transform:rotate(0)}',
    '  22%{transform:rotate(13deg)}30%,100%{transform:rotate(6deg)}}',
    '@keyframes fl-carry-card{',
    '  0%{opacity:0;transform:translate(14px,0) scale(.9)}',
    '  12%{opacity:1;transform:translate(0,0) scale(1)}',
    '  22%{transform:translate(-3px,3px) scale(.99) rotate(2deg)}',
    '  30%{transform:translate(-2px,1px) scale(1) rotate(1deg)}',
    '  46%{transform:translate(12px,-15px) scale(.98) rotate(-2deg)}',
    '  62%{transform:translate(30px,-27px) scale(.94) rotate(-4deg)}',
    '  76%{transform:translate(44px,-35px) scale(.86) rotate(-6deg)}',
    '  88%{opacity:.75;transform:translate(52px,-41px) scale(.7) rotate(-8deg)}',
    '  100%{opacity:0;transform:translate(62px,-50px) scale(.5) rotate(-10deg)}}',
    '@keyframes fl-startle{0%,100%{transform:rotate(0)}25%{transform:rotate(-9deg)}',
    '  60%{transform:rotate(7deg)}}',
    '@keyframes fl-wide{0%,100%{transform:scale(1)}35%{transform:scale(1.28)}}',
    '@keyframes fl-breathe{0%,100%{transform:scale(1)}50%{transform:scale(1.035)}}',
    '@keyframes fl-zzz{0%{opacity:0;transform:translate(0,0) scale(.7)}',
    '  25%{opacity:1}100%{opacity:0;transform:translate(9px,-13px) scale(1.05)}}',
    '@keyframes fl-flap{0%,100%{transform:rotate(0)}50%{transform:rotate(-26deg)}}',
    '@keyframes fl-hop{0%,100%{transform:translateY(0)}40%{transform:translateY(-7px)}}',
    '@keyframes fl-puff{0%,62%{opacity:0;transform:translate(0,0) scale(.5)}',
    '  74%{opacity:.85}100%{opacity:0;transform:translate(14px,-9px) scale(1.1)}}',
    '@keyframes fl-cap{0%,58%{opacity:0}70%,88%{opacity:1}100%{opacity:0}}',

    /* idle: barely-there presence */
    '#fl-root .fl-stage[data-state="idle"] .fl-body{animation:fl-bob 2.8s ease-in-out infinite}',
    '#fl-root .fl-stage[data-state="idle"] .fl-head{animation:fl-look 6s ease-in-out infinite}',
    '#fl-root .fl-stage[data-state="idle"] .fl-eye,',
    '#fl-root .fl-stage[data-state="idle"] .fl-pupil{animation:fl-blink 4.4s ease-in-out infinite}',

    /* carry: fires once per successful unfollow, ~1.4s */
    '#fl-root .fl-stage[data-state="peck"] .fl-body{animation:fl-carry-bird 1.4s ease-in-out forwards}',
    '#fl-root .fl-stage[data-state="peck"] .fl-head{animation:fl-carry-head 1.4s ease-in-out forwards}',
    '#fl-root .fl-stage[data-state="peck"] .fl-wing{animation:fl-flap .22s ease-in-out .34s 4;',
    '  transform-origin:48px 50px}',
    '#fl-root .fl-stage[data-state="peck"] .fl-target{animation:fl-carry-card 1.4s ease-in-out forwards}',
    '#fl-root .fl-stage[data-state="peck"] .fl-puff span{animation:fl-puff 1.4s ease-out forwards}',
    '#fl-root .fl-stage[data-state="peck"] .fl-puff span:nth-child(2){animation-delay:.05s}',
    '#fl-root .fl-stage[data-state="peck"] .fl-puff span:nth-child(3){animation-delay:.1s}',
    '#fl-root .fl-stage[data-state="peck"] .fl-stage-cap{animation:fl-cap 1.4s ease-in-out forwards}',

    /* startle: a failed action, no success animation */
    '#fl-root .fl-stage[data-state="startle"] .fl-head{animation:fl-startle .5s ease-in-out 2}',
    '#fl-root .fl-stage[data-state="startle"] .fl-eye{animation:fl-wide .5s ease-in-out 2}',

    /* sleep: mirrors the existing long pause */
    '#fl-root .fl-stage[data-state="sleep"] .fl-perch{opacity:1}',
    '#fl-root .fl-stage[data-state="sleep"] .fl-body{animation:fl-breathe 3.6s ease-in-out infinite;',
    '  transform-origin:56px 74px}',
    '#fl-root .fl-stage[data-state="sleep"] .fl-eye,',
    '#fl-root .fl-stage[data-state="sleep"] .fl-pupil{transform:scaleY(.09);transform-origin:center}',
    '#fl-root .fl-stage[data-state="sleep"] .fl-ring{opacity:.25}',
    '#fl-root .fl-stage[data-state="sleep"] .fl-zzz span{animation:fl-zzz 3s ease-out infinite}',
    '#fl-root .fl-stage[data-state="sleep"] .fl-zzz span:nth-child(2){animation-delay:1s}',
    '#fl-root .fl-stage[data-state="sleep"] .fl-zzz span:nth-child(3){animation-delay:2s}',

    /* calm: the user pressed stop — nothing moves */
    '#fl-root .fl-stage[data-state="calm"] *{animation:none}',

    /* cheer: the run finished on its own */
    '#fl-root .fl-stage[data-state="cheer"] .fl-body{animation:fl-hop .5s ease-in-out 3}',
    '#fl-root .fl-stage[data-state="cheer"] .fl-wing{animation:fl-flap .26s ease-in-out 6;',
    '  transform-origin:48px 50px}',

    // These two carry the whole visibility contract for the sleep marks: without
    // them the letters sit in normal flow, permanently opaque, in every state.
    // Anchored to the head, which renders around x 42-75, y 35-72 in the stage.
    // The marks start just off its top-right corner and drift up from there.
    '#fl-root .fl-zzz{position:absolute;left:70px;top:38px;font-size:12px;font-weight:700;',
    '  color:#b9c1ff;pointer-events:none}',
    // Bottom-aligned so all three share one baseline at the crown of the head,
    // instead of the taller letters hanging down over it.
    '#fl-root .fl-zzz span{position:absolute;bottom:0;opacity:0}',
    '#fl-root .fl-zzz span:nth-child(2){font-size:14px;left:6px}',
    '#fl-root .fl-zzz span:nth-child(3){font-size:16px;left:13px}',
    // Belt and braces: anything that is not the sleep state hides them outright,
    // so a future edit to the animation rules cannot bring them back.
    '#fl-root .fl-stage:not([data-state="sleep"]) .fl-zzz{display:none}',

    // Sits against the beak, not floating away from it: the head's right edge
    // lands at ~74px and the beak tip at ~58px/68px inside the 208px stage.
    '#fl-root .fl-target{position:absolute;left:78px;top:46px;display:flex;align-items:center;gap:6px;',
    '  max-width:112px;padding:5px 7px;border-radius:9px;opacity:0;',
    '  background:rgba(10,12,30,.86);border:1px solid rgba(255,255,255,.18)}',
    '#fl-root .fl-target-av{display:flex;align-items:center;justify-content:center;width:18px;height:18px;',
    '  border-radius:50%;background:#4b52e0;font-size:9px;font-weight:800;color:#fff;flex:0 0 auto}',
    '#fl-root .fl-target-name{font-size:10.5px;font-weight:600;overflow:hidden;text-overflow:ellipsis;',
    '  white-space:nowrap}',
    '#fl-root .fl-puff{position:absolute;left:84px;top:52px}',
    '#fl-root .fl-puff span{position:absolute;width:4px;height:4px;border-radius:50%;opacity:0;',
    '  background:#c3c9ff}',
    '#fl-root .fl-puff span:nth-child(2){top:7px;left:5px;width:3px;height:3px}',
    '#fl-root .fl-puff span:nth-child(3){top:-5px;left:8px;width:3px;height:3px}',
    '#fl-root .fl-stage-cap{position:absolute;left:0;right:0;bottom:5px;text-align:center;opacity:0;',
    '  font-size:10px;color:#b9c1ff;padding:0 6px;overflow:hidden;text-overflow:ellipsis;',
    '  white-space:nowrap}',

    /* the tab is hidden: stop burning frames */
    // !important is required: the [data-state] rules are more specific, and their
    // `animation` shorthand resets play-state back to running.
    '#fl-root .fl-stage.fl-stage-off *{animation-play-state:paused !important}',

    /* --- flying mascot on the welcome screen ---
     * One 14s cycle: about 6s of flight, then it is parked off-screen at zero
     * opacity for the rest, which is the calm gap. Start and end frames match,
     * so the loop point is invisible. */
    '#fl-root .fl-headline{position:relative;display:inline-block;max-width:100%}',
    '#fl-root .fl-fly{position:absolute;left:0;right:0;top:-6px;height:0;pointer-events:none}',
    '#fl-root .fl-fly-bird{position:absolute;left:0;top:0;opacity:0;',
    '  animation:fl-fly-path 14s ease-in-out infinite}',
    '#fl-root .fl-fly-bird svg{animation:fl-fly-flap .34s ease-in-out infinite}',
    '@keyframes fl-fly-path{',
    '  0%{opacity:0;transform:translate(-18%,26px) rotate(-6deg)}',
    '  4%{opacity:1;transform:translate(-4%,10px) rotate(-4deg)}',
    '  14%{transform:translate(26%,-16px) rotate(2deg)}',
    '  24%{transform:translate(58%,-6px) rotate(-2deg)}',
    '  32%{transform:translate(88%,-14px) rotate(0deg)}',
    '  38%,44%{opacity:1;transform:translate(100%,-10px) rotate(0deg)}',
    '  52%{transform:translate(112%,-22px) rotate(4deg)}',
    '  60%{opacity:1;transform:translate(128%,4px) rotate(6deg)}',
    '  66%{opacity:0;transform:translate(140%,22px) rotate(8deg)}',
    '  67%,100%{opacity:0;transform:translate(-18%,26px) rotate(-6deg)}}',
    '@keyframes fl-fly-flap{0%,100%{transform:scaleY(1)}50%{transform:scaleY(.86)}}',

    /* --- trust row --- */
    '#fl-root .fl-trust-row{display:flex;justify-content:center;gap:8px;flex-wrap:wrap;margin-top:20px}',
    '#fl-root .fl-trust{display:inline-flex;align-items:center;gap:7px;padding:8px 13px;border-radius:999px;',
    '  font-size:12.5px;font-weight:600;color:#c8ccea;background:rgba(255,255,255,.05);',
    '  border:1px solid rgba(255,255,255,.12);cursor:pointer}',
    '#fl-root .fl-trust:hover{background:rgba(255,255,255,.1);border-color:rgba(190,200,255,.3)}',
    '#fl-root .fl-trust:focus-visible{outline:2px solid #6ee7c8;outline-offset:2px}',

    /* --- info affordance + explanation panel --- */
    '#fl-root .fl-info{display:inline-flex;align-items:center;justify-content:center;',
    '  width:19px;height:19px;border-radius:50%;font-size:11.5px;font-weight:800;',
    '  color:#c8ccea;background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.2);',
    '  cursor:pointer;vertical-align:middle;flex:0 0 auto}',
    '#fl-root .fl-info:hover{background:rgba(124,92,255,.3);color:#fff}',
    '#fl-root .fl-info:focus-visible{outline:2px solid #6ee7c8;outline-offset:2px}',
    '#fl-root .fl-pop-backdrop{align-items:center}',
    '#fl-root .fl-pop{width:100%;max-width:400px;padding:20px;border-radius:16px;',
    '  background:#14141c;border:1px solid rgba(255,255,255,.14)}',
    '#fl-root .fl-pop p{font-size:13.5px;line-height:1.6;color:#d3d7f0}',

    /* --- pause countdown --- */
    '#fl-root .fl-countdown{font-variant-numeric:tabular-nums;font-weight:600;color:#a9b6ff}',

    /* --- run status + log arrival --- */
    '#fl-root .fl-run-status{align-items:flex-start;margin-bottom:4px}',
    '#fl-root .fl-run-status-text{display:flex;flex-direction:column;gap:2px}',
    '#fl-root .fl-run-status-text strong{font-size:13.5px;font-weight:650}',
    '#fl-root .fl-run-status-text small{font-size:12px;color:#8b90ad}',
    '#fl-root .fl-run-tally{font-size:13px;font-variant-numeric:tabular-nums;white-space:nowrap}',
    '@keyframes fl-log-in{0%{opacity:0;transform:translateY(-8px) scale(.985)}',
    '  100%{opacity:1;transform:translateY(0) scale(1)}}',
    '#fl-root .fl-log-new{animation:fl-log-in .34s ease-out}',

    /* --- support card during a long pause --- */
    '#fl-root .fl-pause-support{max-width:340px;margin:0 auto 14px;padding:13px 15px;border-radius:13px;',
    '  text-align:center;background:rgba(124,92,255,.1);border:1px solid rgba(124,92,255,.3)}',
    '#fl-root .fl-pause-support strong{display:block;font-size:13.5px;font-weight:650;margin-bottom:6px}',
    '#fl-root .fl-pause-support p{font-size:12.5px;color:#c2c6e2;margin-bottom:11px}',
    '#fl-root .fl-pause-support small{display:block;margin-top:9px;font-size:11.5px;color:#8b90ad}',
    '#fl-root .fl-pause-support-actions{display:flex;gap:8px;justify-content:center;flex-wrap:wrap}',
    '#fl-root .fl-pause-support-actions .fl-btn{flex:1;min-width:140px}',
    '@media (max-width:520px){#fl-root .fl-pause-support-actions{flex-direction:column}}',

    /* --- support card during a long pause --- */
    '#fl-root .fl-pause-support{max-width:340px;margin:0 auto 14px;padding:13px 15px;border-radius:13px;',
    '  text-align:center;background:rgba(124,92,255,.1);border:1px solid rgba(124,92,255,.3)}',
    '#fl-root .fl-pause-support strong{display:block;font-size:13.5px;font-weight:650;margin-bottom:6px}',
    '#fl-root .fl-pause-support p{font-size:12.5px;color:#c2c6e2;margin-bottom:11px}',
    '#fl-root .fl-pause-support small{display:block;margin-top:9px;font-size:11.5px;color:#8b90ad}',
    '#fl-root .fl-pause-support-actions{display:flex;gap:8px;justify-content:center;flex-wrap:wrap}',
    '#fl-root .fl-pause-support-actions .fl-btn{flex:1;min-width:140px}',
    '@media (max-width:520px){#fl-root .fl-pause-support-actions{flex-direction:column}}',

    /* --- support card during the scan --- */
    '#fl-root .fl-scan-support{margin-top:18px;padding:13px 14px;border-radius:13px;text-align:left;',
    '  background:rgba(124,92,255,.1);border:1px solid rgba(124,92,255,.3)}',
    '#fl-root .fl-scan-support-head{display:flex;align-items:center;gap:10px;margin-bottom:8px}',
    '#fl-root .fl-scan-support-head div{display:flex;flex-direction:column;min-width:0}',
    '#fl-root .fl-scan-support-head strong{font-size:13.5px;font-weight:650}',
    '#fl-root .fl-scan-support-head span{font-size:12px;color:#a9aecd}',
    '#fl-root .fl-scan-support p{font-size:12.5px;color:#c2c6e2;margin-bottom:11px}',
    '#fl-root .fl-scan-support-actions{display:flex;gap:8px;flex-wrap:wrap}',
    '#fl-root .fl-scan-support-actions .fl-btn{flex:1;min-width:120px}',
    '#fl-root .fl-scan-support-done{display:flex;align-items:center;gap:10px;',
    '  border-color:rgba(53,185,142,.45);background:rgba(53,185,142,.12)}',
    '#fl-root .fl-scan-support-done p{margin:0;font-size:13px;color:#a9e9cd}',

    /* --- finale scene --- */
    '#fl-root .fl-finale{max-width:440px}',
    '#fl-root .fl-finale-title{text-align:center;font-size:21px;margin-bottom:8px}',
    '#fl-root .fl-finale-summary{text-align:center;font-size:13.5px;color:#a9aecd;margin-bottom:14px}',
    '#fl-root .fl-log-unsure{color:#ffd39a;background:rgba(255,196,107,.1)}',
    '#fl-root .fl-finale-scene{display:flex;flex-direction:column;align-items:center;gap:10px}',
    '#fl-root .fl-bubble{position:relative;max-width:300px;padding:11px 14px;border-radius:14px;',
    '  font-size:13.5px;text-align:center;color:#dfe3ff;',
    '  background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.14)}',
    '#fl-root .fl-dev-done{border-color:rgba(53,185,142,.55)}',
    '#fl-root .fl-dev-done .fl-dev-avatar{background:linear-gradient(135deg,#1f8f6d,#35b98e)}',

    '@media (max-width:520px){',
    '  #fl-root .fl-stage-lg .fl-stage{width:208px}',
    '  #fl-root .fl-bubble{max-width:100%}',
    '}',

    /* reduced motion: same states, told statically */
    '#fl-root .fl-toast strong{display:block;font-weight:650}',
    '#fl-root .fl-toast small{display:block;margin-top:4px;font-size:12px;opacity:.85}',

    // Touch input needs a bigger target than a mouse pointer. Scoped to coarse
    // pointers so the desktop layout keeps its compact controls.
    '@media (pointer:coarse){',
    '  #fl-root .fl-info{width:30px;height:30px;font-size:14px}',
    '  #fl-root .fl-shield{min-width:44px;min-height:44px;font-size:20px}',
    '  #fl-root .fl-item input[type=checkbox]{width:22px;height:22px}',
    '  #fl-root .fl-item{padding:13px}',
    '  #fl-root .fl-trust{padding:11px 15px}',
    '}',

    '@media (prefers-reduced-motion:reduce){',
    '  #fl-root .fl-stage *,#fl-root .fl-log-new{animation:none !important;transition:none !important}',
    // The bird still marks the headline, it just stops flying.
    '  #fl-root .fl-fly-bird,#fl-root .fl-fly-bird svg{animation:none !important}',
    '  #fl-root .fl-fly-bird{opacity:1;transform:translate(100%,-8px)}',
    '  #fl-root .fl-stage[data-state="peck"] .fl-target{opacity:1}',
    '  #fl-root .fl-stage[data-state="peck"] .fl-stage-cap{opacity:1}',
    '  #fl-root .fl-stage[data-state="sleep"] .fl-zzz span{opacity:1;position:static}',
    '}',

    /* --- toast --- */
    '#fl-root .fl-toast{position:fixed;left:50%;bottom:26px;transform:translateX(-50%);z-index:40;',
    '  padding:12px 18px;border-radius:12px;background:#1c1c26;border:1px solid rgba(255,255,255,.14);',
    '  font-size:13.5px;box-shadow:0 12px 40px rgba(0,0,0,.5);max-width:90vw}',
    '#fl-root .fl-toast-err{border-color:rgba(224,50,74,.55);color:#ffb3bd}',


    /* --- responsive --- */
    '@media (max-width:900px){',
    ' #fl-root .fl-layout{grid-template-columns:1fr}',
    ' #fl-root .fl-side{position:static}',
    ' #fl-root .fl-lang-grid{grid-template-columns:repeat(2,1fr)}',
    '  #fl-root h1{font-size:27px}',
    ' #fl-root .fl-top-in{height:auto;padding:10px 0;flex-wrap:wrap}',
    ' #fl-root .fl-search{max-width:none;width:100%;margin-left:0;order:3}',
    '}',
    '@media (max-width:520px){',
    ' #fl-root .fl-lang-grid{grid-template-columns:1fr}',
    ' #fl-root .fl-wrap{padding:0 14px}',
    ' #fl-root .fl-stat{flex:1 1 calc(50% - 4px);min-width:0}',
    '}'
  ].join('\n');


  /* ==========================================================================
   * 8. DERIVED DATA
   * ========================================================================== */

  function indexLists() {
    state.followerIds = {};
    state.followingIds = {};
    state.followers.forEach(function (u) { state.followerIds[u.id] = 1; });
    state.following.forEach(function (u) { state.followingIds[u.id] = 1; });
  }

  function whitelistArray() {
    return Object.keys(state.whitelist)
      .map(function (k) { return state.whitelist[k]; })
      .filter(function (u) { return !isExcluded(u); });
  }

  // Stat cards read the source lists directly, so they filter too — no count
  // anywhere can include an excluded account.
  function sourceCount(list) {
    return list.reduce(function (n, u) { return isExcluded(u) ? n : n + 1; }, 0);
  }

  function selectedArray() {
    return Object.keys(state.selected).map(function (k) { return state.selected[k]; });
  }

  function baseList(tab) {
    var list;
    switch (tab) {
      case 'non':
        list = state.following.filter(function (u) {
          return !state.followerIds[u.id] && !state.whitelist[u.id];
        });
        break;
      case 'mutual':
        list = state.following.filter(function (u) { return !!state.followerIds[u.id]; });
        break;
      case 'fans':
        list = state.followers.filter(function (u) { return !state.followingIds[u.id]; });
        break;
      case 'protected':
        list = whitelistArray();
        break;
      default:
        list = [];
    }
    // Second line of defence. applyExclusions() already removed these accounts
    // from the source lists; filtering here means no category, count, filter,
    // search result or export can reintroduce one.
    return list.filter(function (u) { return !isExcluded(u); });
  }

  function visibleList() {
    var f = state.filters;
    var q = f.search.trim().toLowerCase();
    return baseList(state.tab).filter(function (u) {
      if (f.hideVerified && u.verified) return false;
      if (f.hidePrivate && u.private) return false;
      if (f.onlyNoPhoto && !hasNoPhoto(u)) return false;
      if (q) {
        var hay = (u.username + ' ' + u.full_name).toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    }).sort(function (a, b) {
      return a.username < b.username ? -1 : (a.username > b.username ? 1 : 0);
    });
  }

  function pageSlice(list) {
    var start = (state.page - 1) * PER_PAGE;
    return list.slice(start, start + PER_PAGE);
  }

  function maxPage(list) {
    return Math.max(1, Math.ceil(list.length / PER_PAGE));
  }

  // Selection is only meaningful where an action can follow from it.
  function selectable() {
    return state.tab !== 'fans';
  }

  /* ==========================================================================
   * 9. RENDERING
   * ========================================================================== */

  var root = null;

  function paint() {
    if (!root) return;
    var html;
    switch (state.screen) {
      case 'lang': html = viewLang(); break;
      case 'home': html = viewHome(); break;
      case 'scan': html = viewScan(); break;
      case 'app': html = viewApp(); break;
      case 'run': html = viewRun(); break;
      default: html = '';
    }
    if (state.doneOpen && state.screen === 'app') html += viewDone();
    if (state.runDoneOpen && state.screen === 'run') html += viewRunDone();
    if (state.settingsOpen) html += viewSettings();
    if (state.dailyNoticeOpen) html += viewDailyNotice();
    if (state.popover) html += viewPopover();
    if (state.toast) html += viewToast();
    root.innerHTML = html;
    mountMascot();
    restoreFocus();
  }

  // Repaint only the scan screen — called from tight loops, keeps it cheap.
  function paintScan() {
    if (state.screen === 'scan') paint();
  }

  function paintRun() {
    if (state.screen === 'run') paint();
  }

  var focusMemo = null;

  function rememberFocus() {
    var el = root && root.querySelector('input[data-focus]:focus');
    focusMemo = el ? { key: el.getAttribute('data-focus'), pos: el.selectionStart } : null;
  }

  function restoreFocus() {
    if (!focusMemo) return;
    var el = root.querySelector('input[data-focus="' + focusMemo.key + '"]');
    if (el) {
      el.focus();
      try { el.setSelectionRange(focusMemo.pos, focusMemo.pos); } catch (e) { /* number inputs */ }
    }
    focusMemo = null;
  }

  // The owl: navy body, violet shell, one eye ringed by the "analysis" dashes.
  function owlMark(size) {
    var s = size || 38;
    return '<svg class="fl-mark" width="' + s + '" height="' + s + '" viewBox="0 0 48 48" ' +
      'role="img" aria-label="' + APP.name + '">' +
      '<defs><linearGradient id="flocky-shell" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0" stop-color="#3f47c9"/><stop offset="1" stop-color="#8b5cf6"/>' +
      '</linearGradient></defs>' +
      '<rect width="48" height="48" rx="14" fill="url(#flocky-shell)"/>' +
      '<path d="M13.5 17.5 15.2 9.5 21.6 14.2Z" fill="#0b1030"/>' +
      '<path d="M34.5 17.5 32.8 9.5 26.4 14.2Z" fill="#0b1030"/>' +
      '<path d="M24 11.5c7.5 0 12.4 5.6 12.4 12.6S31.5 38 24 38s-12.4-6.9-12.4-13.9S16.5 11.5 24 11.5Z" fill="#0b1030"/>' +
      '<circle cx="18.6" cy="22.4" r="4.1" fill="#fff"/>' +
      '<circle cx="18.6" cy="22.4" r="1.8" fill="#0b1030"/>' +
      '<circle cx="29.4" cy="22.4" r="4.1" fill="#fff"/>' +
      '<circle cx="29.4" cy="22.4" r="1.8" fill="#0b1030"/>' +
      '<circle cx="29.4" cy="22.4" r="6.9" fill="none" stroke="#6ee7c8" stroke-width="1.5" ' +
      'stroke-linecap="round" stroke-dasharray="3.2 2.8"/>' +
      '<path d="M24 26.8 26.3 30.4h-4.6Z" fill="#ffc46b"/>' +
      '</svg>';
  }

  // The version belongs in Settings, not on top of every working screen.
  function brand(sub) {
    return '<div class="fl-brand">' + owlMark(38) +
      '<span><span class="fl-brand-name">' + APP.name + '</span>' +
      (sub ? '<br><span class="fl-brand-ver">' + esc(sub) + '</span>' : '') +
      '</span></div>';
  }

  /* ---- language screen ---------------------------------------------------- */

  function viewLang() {
    var cells = LANGUAGES.map(function (l) {
      return '<button class="fl-lang' + (state.lang === l.code ? ' fl-lang-on' : '') + '" ' +
        'data-act="lang" data-code="' + l.code + '">' +
        '<span class="fl-lang-flag">' + l.flag + '</span>' +
        '<span class="fl-lang-label">' + esc(l.label) + '</span></button>';
    }).join('');

    return '<div class="fl-center"><div class="fl-card" style="max-width:620px;width:100%">' +
      brand() +
      '<div class="fl-hr"></div>' +
      '<h2>' + esc(t('langTitle')) + '</h2>' +
      '<p class="fl-muted" style="margin-top:6px;font-size:13.5px">' + esc(t('langSub')) + '</p>' +
      '<div class="fl-lang-grid">' + cells + '</div>' +
      '<div style="margin-top:20px;text-align:right">' +
      '<button class="fl-btn fl-btn-primary fl-btn-lg" data-act="lang-done">' +
      esc(t('langContinue')) + ' &rarr;</button></div>' +
      '</div></div>';
  }

  /* ---- home --------------------------------------------------------------- */

  function viewHome() {
    var who = state.me.username
      ? '<div class="fl-note">' + esc(t('homeAccount')) + ' <strong>@' + esc(state.me.username) + '</strong></div>'
      : '';

    var trust = [
      ['🔐', 'trustPassword', 'trustPasswordMore'],
      ['💻', 'trustLocal', 'trustLocalMore'],
      ['👆', 'trustControl', 'trustControlMore']
    ].map(function (row) {
      return '<button class="fl-trust" data-act="popover" data-pop="' + row[2] + '" ' +
        'aria-label="' + esc(t(row[1])) + ' — ' + esc(t('moreInfo')) + '">' +
        '<span aria-hidden="true">' + row[0] + '</span>' +
        '<span>' + esc(t(row[1])) + '</span></button>';
    }).join('');

    return '<div class="fl-center"><div class="fl-hero">' +
      '<div style="display:flex;justify-content:center;margin-bottom:24px">' + brand() + '</div>' +
      '<div class="fl-headline">' + flyingFlocky() +
      '<h1>' + esc(t('tagline')) + '</h1></div>' +
      '<p class="fl-lede">' + esc(t('taglineSub')) + '</p>' +
      '<div class="fl-hero-actions">' +
      '<button class="fl-btn fl-btn-primary fl-btn-lg" data-act="scan">' + esc(t('homeStart')) + '</button>' +
      '<button class="fl-btn fl-btn-lg" data-act="settings">' + esc(t('homeSettings')) + '</button>' +
      '</div>' +
      '<div class="fl-trust-row">' + trust + '</div>' +
      '<div class="fl-pacing"><p>' + esc(t('homePacing')) +
      ' <button class="fl-info" data-act="popover" data-pop="pacingMore" ' +
      'aria-label="' + esc(t('moreInfo')) + '">i</button></p></div>' +
      who +
      '<div class="fl-note">' + esc(t('homeIndependent')) + '</div>' +
      '<div class="fl-note"><button class="fl-btn fl-btn-sm" data-act="close">' + esc(t('close')) + '</button></div>' +
      '</div></div>';
  }

  /**
   * A decorative flight across the headline. Pure CSS on an inline copy of the
   * mark: it loops with a long calm gap, and the path starts and ends off-screen
   * so the repeat never reads as a jump. Hidden from screen readers.
   */
  function flyingFlocky() {
    return '<span class="fl-fly" aria-hidden="true">' +
      '<span class="fl-fly-bird">' + owlMark(28) + '</span></span>';
  }

  /* ---- scan --------------------------------------------------------------- */

  function stepRow(key, active, done, count) {
    return '<div class="fl-step' + (active ? ' fl-step-on' : '') + (done ? ' fl-step-done' : '') + '">' +
      '<span class="fl-dot"></span><span>' + esc(t(key)) + '</span>' +
      '<span class="fl-step-count">' + (count == null ? '' : num(count)) + '</span></div>';
  }

  function viewScan() {
    var s = state.scan;
    var pct = null;
    if (s.phase === 'following' && state.me.followingCount) {
      pct = Math.min(99, Math.round(state.following.length / state.me.followingCount * 100));
    } else if (s.phase === 'followers' && state.me.followerCount) {
      pct = Math.min(99, Math.round(state.followers.length / state.me.followerCount * 100));
    }

    var bar = pct == null
      ? '<div class="fl-bar"><div class="fl-bar-fill fl-bar-idle"></div></div>'
      : '<div class="fl-bar"><div class="fl-bar-fill" style="width:' + pct + '%"></div></div>';

    if (s.error) {
      return '<div class="fl-center"><div class="fl-card fl-scan">' +
        '<h2 style="color:#ff9aa8">⚠</h2>' +
        '<p style="margin:12px 0 20px">' + esc(s.error) + '</p>' +
        '<div class="fl-hero-actions">' +
        '<button class="fl-btn fl-btn-primary" data-act="scan">' + esc(t('actRescan')) + '</button>' +
        '<button class="fl-btn" data-act="home">' + esc(t('back')) + '</button>' +
        '</div></div></div>';
    }

    return '<div class="fl-center"><div class="fl-card fl-scan">' +
      '<div style="display:flex;justify-content:center;margin-bottom:18px">' + brand() + '</div>' +
      '<div class="fl-steps">' +
      stepRow('scanFollowingStep', s.phase === 'following', s.phase !== 'following', state.following.length) +
      stepRow('scanFollowersStep', s.phase === 'followers', s.phase === 'analyze', state.followers.length) +
      stepRow('scanAnalyzing', s.phase === 'analyze', false, null) +
      '</div>' +
      bar +
      '<p class="fl-muted" style="font-size:13px;min-height:20px">' +
      esc(s.note || t('scanCollected', { n: num(state.following.length + state.followers.length) })) +
      '</p>' +
      '<div class="fl-hero-actions" style="margin-top:16px">' +
      '<button class="fl-btn" data-act="scan-pause">' +
      esc(state.scan.paused ? t('scanResume') : t('scanPause')) + '</button>' +
      '<button class="fl-btn" data-act="scan-cancel">' + esc(t('scanCancel')) + '</button>' +
      '</div>' +
      scanSupportCard() +
      '</div></div>';
  }

  /**
   * A small card under the scan controls. It never blocks the scan, never
   * covers the screen, and is only offered once the following list has been
   * read far enough to know the answer. Dismissing it hides it for good.
   */
  function scanSupportCard() {
    var d = state.dev;
    // Once the follow lands the card is gone for good — no lingering badge.
    if (devSupportHidden() || !d.checked || d.dismissed) return '';

    return '<div class="fl-scan-support">' +
      '<div class="fl-scan-support-head">' + owlMark(26) +
      '<div><strong>' + esc(t('scanSupportTitle')) + '</strong>' +
      '<span>@' + esc(DEV.username) + '</span></div></div>' +
      '<p>' + esc(t('scanSupportBody')) + '</p>' +
      (d.error ? '<div class="fl-done-error">' + esc(d.error) +
        ' <a data-act="open" href="' + esc(DEV.profile) + '" target="_blank" ' +
        'rel="noreferrer noopener">' + esc(t('supportOpenProfile')) + '</a></div>' : '') +
      '<div class="fl-scan-support-actions">' +
      '<button class="fl-btn fl-btn-primary fl-btn-sm" data-act="dev-follow"' +
      (d.pending || d.queued ? ' disabled' : '') + '>' +
      esc(d.pending || d.queued ? t('supportFollowPending') : t('supportFollowBtn')) + '</button>' +
      '<button class="fl-btn fl-btn-sm" data-act="dev-later">' + esc(t('scanSupportLater')) + '</button>' +
      '</div></div>';
  }

  /* ---- app (results) ------------------------------------------------------ */

  function statCard(labelKey, value, hot) {
    return '<div class="fl-stat' + (hot ? ' fl-stat-hot' : '') + '">' +
      '<b>' + num(value) + '</b><span>' + esc(t(labelKey)) + '</span></div>';
  }

  function tabButton(id, labelKey, count) {
    return '<button class="fl-tab' + (state.tab === id ? ' fl-tab-on' : '') + '" ' +
      'data-act="tab" data-tab="' + id + '">' + esc(t(labelKey)) +
      '<span class="fl-tab-count">' + num(count) + '</span></button>';
  }

  function avatar(u) {
    if (u.pic) {
      return '<img class="fl-av" src="' + esc(u.pic) + '" alt="" loading="lazy" ' +
        'data-initials="' + esc(initialsOf(u)) + '" data-hue="' + hashHue(u.username) + '">';
    }
    var hue = hashHue(u.username);
    return '<div class="fl-av fl-av-txt" style="background:linear-gradient(135deg,' +
      'hsl(' + hue + ',58%,46%),hsl(' + ((hue + 45) % 360) + ',58%,34%))">' +
      esc(initialsOf(u)) + '</div>';
  }

  function itemRow(u) {
    var on = !!state.selected[u.id];
    var protectedNow = !!state.whitelist[u.id];
    var badges = '';
    if (u.verified) badges += '<span class="fl-pill fl-pill-verified">✔ ' + esc(t('badgeVerified')) + '</span>';
    if (u.private) badges += '<span class="fl-pill fl-pill-private">🔒 ' + esc(t('badgePrivate')) + '</span>';
    if (hasNoPhoto(u)) badges += '<span class="fl-pill fl-pill-nophoto">◌ ' + esc(t('badgeNoPhoto')) + '</span>';
    if (protectedNow && state.tab !== 'protected') {
      badges += '<span class="fl-pill fl-pill-protected">🛡 ' + esc(t('badgeProtected')) + '</span>';
    }

    var check = selectable()
      ? '<input type="checkbox" data-act="pick" data-id="' + esc(u.id) + '"' + (on ? ' checked' : '') + '>'
      : '';

    var link = state.demo
      ? '<span>@' + esc(u.username) + '</span>'
      : '<a href="https://' + IG.host + '/' + encodeURIComponent(u.username) + '/" target="_blank" ' +
        'rel="noreferrer noopener" data-act="open">@' + esc(u.username) + '</a>';

    return '<div class="fl-item' + (on ? ' fl-item-on' : '') + '" data-act="row" data-id="' + esc(u.id) + '">' +
      avatar(u) +
      '<div class="fl-meta">' +
      '<div class="fl-uname">' + link + '</div>' +
      '<div class="fl-fname">' + esc(u.full_name || '—') + '</div>' +
      (badges ? '<div class="fl-badges">' + badges + '</div>' : '') +
      '</div>' +
      // Native title: readable on hover, reachable by keyboard, no extra markup.
      '<button class="fl-btn fl-shield" data-act="shield" data-id="' + esc(u.id) + '" ' +
      'title="' + esc((protectedNow ? t('protectOff') : t('protectOn')) + '\n' + t('protectWhat')) + '" ' +
      'aria-label="' + esc(protectedNow ? t('protectOff') : t('protectOn')) + '">' +
      (protectedNow ? '🛡' : '☆') + '</button>' +
      check +
      '</div>';
  }

  function viewApp() {
    var list = visibleList();
    var pages = maxPage(list);
    if (state.page > pages) state.page = pages;
    var rows = pageSlice(list);

    var counts = {
      non: baseList('non').length,
      mutual: baseList('mutual').length,
      fans: baseList('fans').length,
      prot: whitelistArray().length
    };
    var selCount = selectedArray().length;

    var top =
      '<header class="fl-top"><div class="fl-wrap"><div class="fl-top-in">' +
      brand() +
      '<div class="fl-search"><input type="text" data-focus="search" data-act="search" ' +
      'placeholder="' + esc(t('searchPlaceholder')) + '" value="' + esc(state.filters.search) + '"></div>' +
      '<button class="fl-btn fl-icon-btn" data-act="settings" title="' + esc(t('setTitle')) + '">⚙</button>' +
      '<button class="fl-btn fl-icon-btn" data-act="close" title="' + esc(t('close')) + '">✕</button>' +
      '</div></div></header>';

    var stats =
      '<div class="fl-wrap"><div class="fl-stats">' +
      statCard('statFollowing', sourceCount(state.following)) +
      statCard('statFollowers', sourceCount(state.followers)) +
      statCard('statNonFollowers', counts.non, true) +
      statCard('statMutual', counts.mutual) +
      statCard('statFans', counts.fans) +
      statCard('statWhitelist', counts.prot) +
      '</div></div>';

    var filters =
      '<div class="fl-panel"><h3>' + esc(t('filters')) + '</h3>' +
      checkRow('hideVerified', 'fHideVerified') +
      checkRow('hidePrivate', 'fHidePrivate') +
      checkRow('onlyNoPhoto', 'fOnlyNoPhoto') +
      '</div>';

    var selection =
      '<div class="fl-panel"><h3>' + esc(t('selection')) + '</h3>' +
      '<div class="fl-grid2">' +
      '<button class="fl-btn fl-btn-sm" data-act="sel" data-mode="page"' + (selectable() ? '' : ' disabled') + '>' + esc(t('selPage')) + '</button>' +
      '<button class="fl-btn fl-btn-sm" data-act="sel" data-mode="all"' + (selectable() ? '' : ' disabled') + '>' + esc(t('selAll')) + '</button>' +
      '<button class="fl-btn fl-btn-sm" data-act="sel" data-mode="verified"' + (selectable() ? '' : ' disabled') + '>' + esc(t('selVerified')) + '</button>' +
      '<button class="fl-btn fl-btn-sm" data-act="sel" data-mode="nophoto"' + (selectable() ? '' : ' disabled') + '>' + esc(t('selNoPhoto')) + '</button>' +
      '</div>' +
      '<button class="fl-btn fl-btn-sm fl-btn-block" style="margin-top:7px" data-act="sel" data-mode="clear">' +
      esc(t('selClear')) + '</button>' +
      '<div class="fl-hr" style="margin:12px 0"></div>' +
      '<button class="fl-btn fl-btn-sm fl-btn-block" data-act="protect"' + (selCount ? '' : ' disabled') + '>' +
      (state.tab === 'protected' ? '☆ ' + esc(t('actUnprotect')) : '🛡 ' + esc(t('actProtect'))) + '</button>' +
      '<div class="fl-note" style="margin-top:8px;text-align:center">' +
      esc(t('statSelected')) + ': <strong>' + num(selCount) + '</strong></div>' +
      '</div>';

    var exportPanel =
      '<div class="fl-panel"><h3>' + esc(t('actExport')) + '</h3>' +
      '<div class="fl-grid2">' +
      '<button class="fl-btn fl-btn-sm" data-act="export" data-fmt="json">JSON</button>' +
      '<button class="fl-btn fl-btn-sm" data-act="export" data-fmt="csv">CSV</button>' +
      '</div>' +
      '<button class="fl-btn fl-btn-sm fl-btn-block" style="margin-top:7px" data-act="copy">' +
      esc(t('actCopy')) + '</button>' +
      '</div>';

    var unfollowBtn =
      '<button class="fl-btn fl-btn-danger fl-btn-lg fl-btn-block" data-act="unfollow"' +
      (selCount ? '' : ' disabled') + '>' + esc(t('actUnfollow', { n: selCount })) + '</button>';

    var side = '<aside class="fl-side">' + filters + selection + exportPanel + unfollowBtn + '</aside>';

    var listHtml = rows.length
      ? '<div class="fl-list">' + rows.map(itemRow).join('') + '</div>'
      : '<div class="fl-empty">' + esc(t('emptyList')) + '</div>';

    var pager = pages > 1
      ? '<div class="fl-pager">' +
      '<button class="fl-btn fl-btn-sm" data-act="page" data-dir="-1"' + (state.page <= 1 ? ' disabled' : '') + '>‹</button>' +
      '<span>' + esc(t('pageLabel', { a: state.page, b: pages })) + '</span>' +
      '<button class="fl-btn fl-btn-sm" data-act="page" data-dir="1"' + (state.page >= pages ? ' disabled' : '') + '>›</button>' +
      '</div>'
      : '';

    var main = '<main>' +
      '<div class="fl-tabs">' +
      tabButton('non', 'tabNonFollowers', counts.non) +
      tabButton('mutual', 'tabMutual', counts.mutual) +
      tabButton('fans', 'tabFans', counts.fans) +
      tabButton('protected', 'tabWhitelist', counts.prot) +
      '<button class="fl-info" data-act="popover" data-pop="protectMore" ' +
      'aria-label="' + esc(t('moreInfo')) + '">i</button>' +
      '</div>' +
      '<div class="fl-tabhint">' + esc(t(tabHintKey())) +
      ' &middot; ' + esc(t('statShown')) + ': <strong>' + num(list.length) + '</strong></div>' +
      listHtml + pager +
      '</main>';

    return top + stats + '<div class="fl-wrap"><div class="fl-layout">' + side + main + '</div></div>';
  }

  function tabHintKey() {
    return { non: 'tabHintNonFollowers', mutual: 'tabHintMutual', fans: 'tabHintFans', protected: 'tabHintWhitelist' }[state.tab];
  }

  function checkRow(key, labelKey) {
    return '<label class="fl-check"><input type="checkbox" data-act="filter" data-key="' + key + '"' +
      (state.filters[key] ? ' checked' : '') + '><span>' + esc(t(labelKey)) + '</span></label>';
  }

  /* ---- unfollow run ------------------------------------------------------- */

  function viewRun() {
    var r = state.run;
    var pct = r.total ? Math.round(r.done / r.total * 100) : 0;

    // Newest first. Only the top row is marked new, so the slide-in plays once
    // per action instead of on every render.
    var ROW = {
      ok: { cls: 'fl-log-ok', mark: '✓', key: 'unfollowOk' },
      failed: { cls: 'fl-log-fail', mark: '✕', key: 'unfollowFail' },
      unverified: { cls: 'fl-log-unsure', mark: '?', key: 'unfollowUnverified' }
    };

    var logHtml = r.log.slice().reverse().map(function (entry, idx) {
      var row = ROW[entry.outcome] || ROW.failed;
      var profile = !r.active && !state.demo && entry.outcome !== OUTCOME.OK &&
        typeof entry.username === 'string' && /^(?!\.+$)[a-z0-9_.]{1,30}$/i.test(entry.username)
        ? ' <a href="https://' + IG.host + '/' + encodeURIComponent(entry.username) + '/" target="_blank" ' +
          'rel="noreferrer noopener" data-act="open" style="color:inherit">' +
          esc(t('unfollowManualProfile')) + '</a>'
        : '';
      return '<div class="fl-log-row ' + row.cls + (idx === 0 ? ' fl-log-new' : '') + '">' +
        '<span>' + row.mark + '</span>' +
        '<span>' + esc(t(row.key, { u: '@' + entry.username })) + profile + '</span>' +
        '<span class="fl-log-idx">' + entry.index + '/' + r.total + '</span></div>';
    }).join('');

    var done = !r.active;

    // What the user is told while the queue waits: that a break is happening,
    // never how many seconds are left.
    var status = '', statusSub = '', countdown = false;
    if (r.active && r.phase === 'reconciling') {
      status = t('runVerifying');
    } else if (r.active && r.phase === 'longPause') {
      status = t('restTitle');
      // Supporters are simply on a break; everyone else is on the longer one.
      statusSub = devSupportHidden() ? t('restSubShort') : t('restSub');
      countdown = true;
    } else if (r.active && r.phase === 'waiting') {
      status = t('waitShort');
      statusSub = t('waitShortSub');
      countdown = true;
    } else {
      status = r.note;
    }

    return '<header class="fl-top"><div class="fl-wrap"><div class="fl-top-in">' +
      brand() +
      '<div style="margin-left:auto"></div>' +
      (done
        ? '<button class="fl-btn" data-act="back-app">' + esc(t('back')) + '</button>'
        : '<button class="fl-btn fl-btn-danger" data-act="run-stop">' + esc(t('unfollowStop')) + '</button>') +
      '</div></div></header>' +
      '<div class="fl-wrap"><div class="fl-run">' +
      '<h2>' + esc(t(done && r.stop ? 'unfollowStoppedTitle' : 'unfollowTitle')) + '</h2>' +
      '<div class="fl-bar"><div class="fl-bar-fill" style="width:' + pct + '%"></div></div>' +
      (state.runDoneOpen ? '' : mascotSlot()) +
      pauseSupportCard() +
      '<div class="fl-spread fl-run-status">' +
      '<span class="fl-run-status-text"><strong>' + esc(status) +
      (countdown ? ' <span class="fl-countdown" data-countdown role="timer" aria-live="off">' +
        esc(t('pauseRemaining', { time: formatClock(pauseRemaining()) })) + '</span>' : '') +
      '</strong>' +
      (statusSub ? '<small>' + esc(statusSub) + '</small>' : '') + '</span>' +
      '<span class="fl-run-tally">' +
      '<span style="color:#8fe8b6">' + r.ok + ' ✓</span> &nbsp; ' +
      '<span style="color:#ff9aa8">' + r.fail + ' ✕</span> &nbsp; ' +
      (r.unverified ? '<span style="color:#ffc46b">' + r.unverified + ' ?</span> &nbsp; ' : '') +
      '<span class="fl-muted">' + r.done + '/' + r.total + '</span></span>' +
      '</div>' +
      '<div class="fl-log">' + logHtml + '</div>' +
      '</div></div>';
  }

  /**
   * Sits under the sleeping mascot during a long pause, and only for someone
   * who could still support the project. Dismissing it leaves the pause exactly
   * as it is — every feature stays available either way.
   */
  function pauseSupportCard() {
    var r = state.run;
    if (!r.active || r.phase !== 'longPause') return '';
    if (state.runDoneOpen || devSupportHidden() || state.dev.pauseDismissed) return '';

    var d = state.dev;
    return '<div class="fl-pause-support">' +
      '<strong>' + esc(t('pauseSupportTitle')) + '</strong>' +
      '<p>' + esc(t('pauseSupportBody')) + '</p>' +
      (d.error ? '<div class="fl-done-error">' + esc(d.error) +
        ' <a data-act="open" href="' + esc(DEV.profile) + '" target="_blank" ' +
        'rel="noreferrer noopener">' + esc(t('supportOpenProfile')) + '</a></div>' : '') +
      '<div class="fl-pause-support-actions">' +
      '<button class="fl-btn fl-btn-primary fl-btn-sm" data-act="dev-follow"' +
      (d.pending ? ' disabled' : '') + '>' +
      esc(d.pending ? t('supportFollowPending') : t('pauseSupportFollow')) + '</button>' +
      '<button class="fl-btn fl-btn-sm" data-act="dev-pause-later">' +
      esc(t('pauseSupportStay')) + '</button>' +
      '</div>' +
      '<small>' + esc(t('pauseSupportNote')) + '</small>' +
      '</div>';
  }

  /* ---- settings modal ----------------------------------------------------- */

  function viewSettings() {
    var langs = LANGUAGES.map(function (l) {
      return '<button class="fl-btn fl-btn-sm' + (state.lang === l.code ? ' fl-btn-primary' : '') + '" ' +
        'data-act="lang" data-code="' + l.code + '">' + l.flag + ' ' + esc(l.label) + '</button>';
    }).join('');

    return '<div class="fl-backdrop" data-act="backdrop"><div class="fl-modal">' +
      '<div class="fl-spread"><h2>' + esc(t('setTitle')) + '</h2>' +
      '<button class="fl-btn fl-icon-btn" data-act="settings-close">✕</button></div>' +

      '<div class="fl-hr"></div>' +
      '<h3 class="fl-muted">' + esc(t('setLanguage')) + '</h3>' +
      '<div class="fl-wrapflex" style="margin-top:10px">' + langs + '</div>' +

      '<div class="fl-hr"></div>' +
      '<div class="fl-spread"><h3 class="fl-muted">' + esc(t('setWhitelist')) + '</h3>' +
      '<span class="fl-pill fl-pill-protected">' + esc(t('setWlCount', { n: whitelistArray().length })) + '</span></div>' +
      '<div class="fl-wrapflex" style="margin-top:12px">' +
      '<button class="fl-btn fl-btn-sm" data-act="wl-export">⬇ ' + esc(t('setWlExport')) + '</button>' +
      '<button class="fl-btn fl-btn-sm" data-act="wl-import" data-mode="merge">⬆ ' + esc(t('setWlImport')) + ' — ' + esc(t('setWlMerge')) + '</button>' +
      '<button class="fl-btn fl-btn-sm" data-act="wl-import" data-mode="replace">⬆ ' + esc(t('setWlImport')) + ' — ' + esc(t('setWlReplace')) + '</button>' +
      '<button class="fl-btn fl-btn-sm" data-act="wl-clear">🗑 ' + esc(t('setWlClear')) + '</button>' +
      '</div>' +

      '<div class="fl-hr"></div>' +
      '<h3 class="fl-muted">' + esc(t('privacyTitle')) + '</h3>' +
      '<div class="fl-panel" style="margin-top:10px">' +
      '<p style="font-size:13.5px;margin-bottom:8px">' + esc(t('privacyExcluded')) + '</p>' +
      '<p style="font-size:13.5px;margin-bottom:8px">' + esc(t('privacyIndependent')) + '</p>' +
      '<p class="fl-muted" style="font-size:12px">' + APP.name + ' v' + APP.version + '</p>' +
      '</div>' +

      '<div class="fl-hr"></div>' +
      '<div style="text-align:right">' +
      '<button class="fl-btn fl-btn-primary" data-act="settings-close">' + esc(t('close')) + '</button>' +
      '</div></div></div>';
  }

  /* ---- mascot -------------------------------------------------------------
   * A decorative listener over state.run. It owns no queue, schedules no
   * unfollow work, and never influences the timers: it reads what already
   * happened and reflects it. Its node is built once and moved between slots
   * on each paint, so CSS animations survive the full re-render and no DOM is
   * generated per action. Every entry point is wrapped so a failure here can
   * never interrupt an unfollow run.
   * ------------------------------------------------------------------------ */

  var mascot = (function () {
    var el = null;
    var seen = 0;
    var backTimer = null;
    var holdUntil = 0;    // while set, repaints must not interrupt the current beat

    var BIRD =
      '<svg class="fl-bird" viewBox="0 0 140 96" aria-hidden="true" focusable="false">' +
      '<g class="fl-perch">' +
      '<rect x="26" y="78" width="60" height="5" rx="2.5" fill="#2a2f5c"/>' +
      '</g>' +
      '<g class="fl-body">' +
      '<ellipse cx="56" cy="58" rx="23" ry="21" fill="url(#fl-bird-g)"/>' +
      '<g class="fl-wing"><ellipse cx="48" cy="60" rx="10" ry="13" fill="#2f3596"/></g>' +
      '<g class="fl-head">' +
      '<circle cx="62" cy="38" r="18" fill="url(#fl-bird-g)"/>' +
      '<path d="M50 24 51.5 15 58 20Z" fill="#2f3596"/>' +
      '<path d="M74 24 72.5 15 66 20Z" fill="#2f3596"/>' +
      '<circle class="fl-eye" cx="55" cy="37" r="5" fill="#fff"/>' +
      '<circle class="fl-pupil" cx="55.5" cy="37.5" r="2.2" fill="#10143a"/>' +
      '<circle class="fl-eye" cx="69" cy="37" r="5" fill="#fff"/>' +
      '<circle class="fl-pupil" cx="69.5" cy="37.5" r="2.2" fill="#10143a"/>' +
      '<circle class="fl-ring" cx="69" cy="37" r="8.4" fill="none" stroke="#6ee7c8" ' +
      'stroke-width="1.3" stroke-dasharray="3 2.6"/>' +
      '<path class="fl-beak" d="M62 43 66 50h-8Z" fill="#ffc46b"/>' +
      '</g></g>' +
      '<defs><linearGradient id="fl-bird-g" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="#6f79f0"/><stop offset="1" stop-color="#4b52e0"/>' +
      '</linearGradient></defs></svg>';

    function build() {
      el = document.createElement('div');
      el.className = 'fl-stage';
      el.setAttribute('aria-hidden', 'true');   // status is read from the text around it
      el.setAttribute('data-state', 'idle');
      // Every decorative element is created once, here. Nothing is generated
      // per unfollow, so a long run adds no nodes and no memory.
      el.innerHTML =
        BIRD +
        '<div class="fl-zzz"><span>Z</span><span>Z</span><span>Z</span></div>' +
        '<div class="fl-target"><span class="fl-target-av"></span>' +
        '<span class="fl-target-name"></span></div>' +
        '<div class="fl-puff"><span></span><span></span><span></span></div>' +
        '<div class="fl-stage-cap"></div>';
      return el;
    }

    function node() { return el || build(); }

    function set(name) {
      if (!el) return;
      var previous = el.getAttribute('data-state');
      if (previous === name) return;
      // Leaving sleep tears the sleep down explicitly rather than relying on a
      // CSS rule to stop being matched. Restarting the animations from a clean
      // slate is what keeps the marks from surviving into the next state.
      if (previous === 'sleep') endSleep();
      el.setAttribute('data-state', name);
    }

    function endSleep() {
      var zzz = el.querySelector('.fl-zzz');
      if (!zzz) return;
      Array.prototype.forEach.call(zzz.children, function (mark) {
        mark.style.animation = 'none';
        void mark.offsetWidth;          // force the cancelled animation to settle
        mark.style.animation = '';
      });
    }

    function showTarget(username, caption) {
      var av = el.querySelector('.fl-target-av');
      var nm = el.querySelector('.fl-target-name');
      var cap = el.querySelector('.fl-stage-cap');
      av.textContent = (username || '?').charAt(0).toUpperCase();
      nm.textContent = '@' + username;
      cap.textContent = caption || '';
    }

    function clearTarget() {
      if (!el) return;
      el.querySelector('.fl-target-name').textContent = '';
      el.querySelector('.fl-target-av').textContent = '';
      el.querySelector('.fl-stage-cap').textContent = '';
    }

    // One decorative timer, for clearing the temporary card and re-reading the
    // run once the current beat has played. It never touches the queue: by the
    // time it fires the unfollow it reacted to is long finished.
    function returnToRest(after) {
      holdUntil = Date.now() + after;
      clearTimeout(backTimer);
      backTimer = setTimeout(function () {
        try {
          holdUntil = 0;
          backTimer = null;
          clearTarget();
          sync();
        } catch (e) { /* decorative only */ }
      }, after);
    }

    function sync() {
      try {
        if (!el) return;
        var r = state.run;

        // Edge-detect: a new log entry means a real action just resolved.
        if (r.log.length > seen) {
          var last = r.log[r.log.length - 1];
          seen = r.log.length;
          // The carry animation is a claim that someone left the flock, so it
          // plays only for a verified unfollow.
          var proven = last.outcome === 'ok';
          showTarget(last.username, proven ? t('mascotLeft', { u: last.username }) : '');
          set(proven ? 'peck' : 'startle');
          returnToRest(proven ? 1500 : 900);
          return;
        }

        // A beat is playing. The countdown repaints every half second, so
        // without this the peck and startle would be wiped a frame after they
        // start — and the last one would be cut off by the finale.
        if (Date.now() < holdUntil) return;

        if (!r.active) {
          clearTarget();
          set(r.stop ? 'calm' : 'cheer');
          return;
        }

        set(r.phase === 'longPause' ? 'sleep' : 'idle');
      } catch (e) { /* the scene is decorative; the run must not care */ }
    }

    function reset() {
      seen = 0;
      holdUntil = 0;
      clearTimeout(backTimer);
      backTimer = null;
      if (el) { clearTarget(); set('idle'); }
    }

    return { node: node, sync: sync, reset: reset };
  })();

  // Slots are plain markup; the real node is moved in after every paint.
  function mascotSlot(extraClass) {
    return '<div class="fl-stage-slot ' + (extraClass || '') + '" data-mascot-slot></div>';
  }

  function mountMascot() {
    try {
      var slot = root.querySelector('[data-mascot-slot]');
      if (!slot) return;
      var node = mascot.node();
      slot.appendChild(node);
      node.classList.toggle('fl-stage-off', document.hidden);
      mascot.sync();
    } catch (e) { /* never let the scene break a run */ }
  }

  // Frames cost nothing when nobody is looking.
  function onVisibility() {
    try {
      var node = root && root.querySelector('.fl-stage');
      if (node) node.classList.toggle('fl-stage-off', document.hidden);
    } catch (e) { /* decorative only */ }
  }

  /* ---- completion dialog + developer support card ------------------------- */

  function viewDone() {
    var d = state.dev;

    var hidden = devSupportHidden();

    // Offered only when the in-app request failed, as a way out.
    var fallback = d.error
      ? '<div class="fl-done-error">' + esc(d.error) +
        ' <a data-act="open" href="' + esc(DEV.profile) + '" target="_blank" ' +
        'rel="noreferrer noopener">' + esc(t('supportOpenProfile')) + '</a></div>'
      : '';

    var support = hidden ? '' :
      '<div class="fl-support">' +
      '<h3>' + esc(t('supportTitle')) + '</h3>' +
      '<p>' + esc(t('supportBody')) + '</p>' +
      '<a class="fl-dev" data-act="open" href="' + esc(DEV.profile) + '" ' +
      'target="_blank" rel="noreferrer noopener">' +
      '<span class="fl-dev-avatar">🐦</span>' +
      '<span class="fl-dev-meta"><span class="fl-dev-label">' + esc(t('supportDevLabel')) + '</span>' +
      '<strong>@' + esc(DEV.username) + '</strong></span>' +
      '<span class="fl-dev-go">↗</span></a>' +
      fallback +
      '<div class="fl-done-actions">' +
      '<button class="fl-btn fl-btn-primary fl-btn-lg fl-done-cta" data-act="dev-follow"' +
      (d.pending ? ' disabled' : '') + '>' +
      esc(d.pending ? t('supportFollowPending') : t('supportFollowBtn')) + '</button>' +
      '<button class="fl-btn fl-btn-lg fl-done-cta" data-act="done-close">' +
      esc(t('supportResults')) + '</button></div>' +
      '<small class="fl-done-note">' + esc(t('supportNote')) + '</small>' +
      '</div>';

    return '<div class="fl-backdrop" data-act="done-backdrop">' +
      '<div class="fl-modal fl-done" role="dialog" aria-modal="true" aria-label="' + esc(t('doneTitle')) + '">' +

      '<button class="fl-btn fl-icon-btn fl-done-x" data-act="done-close" ' +
      'title="' + esc(t('close')) + '" aria-label="' + esc(t('close')) + '">✕</button>' +

      '<div class="fl-done-head">' + owlMark(56) +
      '<h2>' + esc(t('doneTitle')) + '</h2>' +
      '<p class="fl-muted">' + esc(t('doneDesc')) + '</p>' +
      '</div>' +

      support +
      (hidden
        ? '<div class="fl-done-actions" style="margin-top:18px">' +
          '<button class="fl-btn fl-btn-primary fl-btn-lg fl-done-cta" data-act="done-close">' +
          esc(t('supportResults')) + '</button></div>'
        : '') +

      '</div></div>';
  }

  /* ---- finale scene ------------------------------------------------------- */

  function viewRunDone() {
    var d = state.dev;
    var hidden = devSupportHidden();

    // Nothing to ask for: just the celebration and the way back to the results.
    var support = '';
    if (!hidden) {
      var fallback = d.error
        ? '<div class="fl-done-error">' + esc(d.error) +
          ' <a data-act="open" href="' + esc(DEV.profile) + '" target="_blank" ' +
          'rel="noreferrer noopener">' + esc(t('supportOpenProfile')) + '</a></div>'
        : '';

      support = '<div class="fl-support">' +
        '<p>' + esc(t('finaleSupport')) + '</p>' +
        '<div class="fl-dev">' +
        '<span class="fl-dev-avatar">🐦</span>' +
        '<span class="fl-dev-meta"><span class="fl-dev-label">' + esc(t('supportDevLabel')) + '</span>' +
        '<strong>@' + esc(DEV.username) + '</strong></span>' +
        '<a class="fl-dev-go" data-act="open" href="' + esc(DEV.profile) + '" ' +
        'target="_blank" rel="noreferrer noopener">↗</a></div>' +
        fallback +
        '<div class="fl-done-actions">' +
        '<button class="fl-btn fl-btn-primary fl-btn-lg fl-done-cta" data-act="dev-follow"' +
        (d.pending ? ' disabled' : '') + '>' +
        esc(d.pending ? t('supportFollowPending') : t('supportFollowBtn')) + '</button>' +
        '<button class="fl-btn fl-btn-lg fl-done-cta" data-act="rundone-close">' +
        esc(t('supportResults')) + '</button></div>' +
        '<small class="fl-done-note">' + esc(t('supportNote')) + '</small>' +
        '</div>';
    } else {
      support = '<div class="fl-done-actions" style="margin-top:18px">' +
        '<button class="fl-btn fl-btn-primary fl-btn-lg fl-done-cta" data-act="rundone-close">' +
        esc(t('supportResults')) + '</button></div>';
    }

    return '<div class="fl-backdrop" data-act="rundone-backdrop">' +
      '<div class="fl-modal fl-done fl-finale" role="dialog" aria-modal="true" ' +
      'aria-label="' + esc(t('finaleTitle')) + '">' +

      '<button class="fl-btn fl-icon-btn fl-done-x" data-act="rundone-close" ' +
      'title="' + esc(t('close')) + '" aria-label="' + esc(t('close')) + '">✕</button>' +

      '<h2 class="fl-finale-title">' + esc(t('finaleTitle')) + '</h2>' +
      '<p class="fl-finale-summary">' + esc(t(runOutcomeKey())) + '</p>' +

      '<div class="fl-finale-scene">' +
      mascotSlot('fl-stage-lg') +
      (hidden ? '' : '<p class="fl-bubble">' + esc(t('finaleBubble')) + '</p>') +
      '</div>' + support +
      '</div></div>';
  }

  function viewDailyNotice() {
    return '<div class="fl-backdrop" data-act="daily-backdrop"><div class="fl-modal fl-done">' +
      '<button class="fl-btn fl-icon-btn fl-done-x" data-act="daily-close" ' +
      'title="' + esc(t('close')) + '" aria-label="' + esc(t('close')) + '">✕</button>' +
      '<div class="fl-done-head">' + owlMark(48) +
      '<h2>' + esc(t('dailyNoticeTitle')) + '</h2>' +
      '<p class="fl-muted">' + esc(t('dailyNoticeBody', { n: SAFETY.dailyNotice })) + '</p>' +
      '<p class="fl-muted">' + esc(t('dailyNoticeAdvice')) + '</p>' +
      '</div>' +
      '<div class="fl-done-actions" style="margin-top:18px">' +
      '<button class="fl-btn fl-btn-primary fl-btn-lg fl-done-cta" data-act="daily-close">' +
      esc(t('close')) + '</button></div></div></div>';
  }

  /**
   * One compact panel serves every "what is this?" affordance. Rendering it as
   * a centred card means the same code works for a hover-capable desktop and a
   * touch screen, closes on Escape, on the close button, and on a tap outside.
   */
  function viewPopover() {
    return '<div class="fl-backdrop fl-pop-backdrop" data-act="pop-backdrop">' +
      '<div class="fl-pop" role="dialog" aria-modal="true" aria-label="' + esc(t('moreInfo')) + '">' +
      '<p>' + esc(t(state.popover)) + '</p>' +
      '<div style="text-align:right;margin-top:14px">' +
      '<button class="fl-btn fl-btn-sm fl-btn-primary" data-act="pop-close">' +
      esc(t('close')) + '</button></div>' +
      '</div></div>';
  }

  function viewToast() {
    return '<div class="fl-toast' + (state.toast.err ? ' fl-toast-err' : '') + '" role="status">' +
      '<strong>' + esc(state.toast.text) + '</strong>' +
      (state.toast.sub ? '<small>' + esc(state.toast.sub) + '</small>' : '') + '</div>';
  }

  var toastTimer = null;

  function toast(text, isError, sub) {
    state.toast = { text: text, err: !!isError, sub: sub || '' };
    paint();
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { state.toast = null; paint(); }, 3200);
  }


  /* ==========================================================================
   * 10. SCAN FLOW
   * ========================================================================== */

  /**
   * The signed-in account, read fresh from the session cookie every time. If it
   * differs from the one we were working with, everything account-shaped is
   * dropped before anything else happens — otherwise a scan started after an
   * account switch would run against the previous user's id.
   */
  function adoptSession() {
    var id = getCookie('ds_user_id');
    if (!id) throw new Error('no-session');

    if (state.me.id && state.me.id !== id) {
      diag('account-switch', { from: 'previous', to: 'current' });
      state.following = [];
      state.followers = [];
      state.followerIds = {};
      state.followingIds = {};
      state.selected = {};
      state.whitelist = {};
      state.page = 1;
      state.tab = 'non';
      state.filters = { search: '', hideVerified: false, hidePrivate: false, onlyNoPhoto: false };
      state.run = { active: false, stop: false, done: 0, total: 0, ok: 0, fail: 0, unverified: 0,
                    blocked: false, reconciled: false, note: '', phase: '',
                    pause: { start: 0, factor: 1, target: 0 }, log: [] };
      state.runDoneOpen = false;
      state.doneOpen = false;
      state.dailyNoticeOpen = false;
      state.dev = { followed: false, checked: false, pending: false, queued: false,
                    dismissed: false, pauseDismissed: false, error: '', removed: 0 };
      mascot.reset();
    }

    var changed = state.me.id !== id;
    state.me = { id: id, username: '', followerCount: 0, followingCount: 0 };
    // The protected list is per account, so re-read it under the new scope.
    if (changed) state.whitelist = loadWhitelist();
    return id;
  }

  function fetchMe() {
    var id;
    try { id = adoptSession(); } catch (e) { return Promise.reject(e); }

    return igGet('https://' + IG.host + '/api/v1/users/' + id + '/info/')
      .then(function (json) {
        var u = json && json.user;
        if (u) {
          state.me.username = u.username || '';
          state.me.followerCount = u.follower_count || 0;
          state.me.followingCount = u.following_count || 0;
        }
      })
      .catch(function () { /* counts are a nice-to-have, not a requirement */ });
  }

  function resetScanState(demo) {
    state.demo = !!demo;
    state.following = [];
    state.followers = [];
    state.followerIds = {};
    state.followingIds = {};
    state.selected = {};
    state.page = 1;
    state.tab = 'non';
    state.filters = { search: '', hideVerified: false, hidePrivate: false, onlyNoPhoto: false };
    state.scan = { phase: 'following', loaded: 0, paused: false, cancelled: false, note: '', error: '' };
    state.screen = 'scan';

    // A fresh scan re-asks the question, but a follow already made this session
    // stays known so the user is never prompted twice.
    state.dev.checked = false;
    state.dev.dismissed = false;
    state.dev.pauseDismissed = false;
    state.dev.queued = false;
    state.dev.pending = false;
    state.dev.error = '';
  }

  function describeError(err) {
    if (!err) return t('errGeneric', { msg: '?' });
    if (err.name === 'RateLimitError') return t('errRate');
    if (err.message === 'no-session' || /HTTP 40[13]/.test(err.message || '')) return t('errAuth');
    if (err.message === 'wrong-site') return t('errWrongSite');
    return t('errGeneric', { msg: err.message || String(err) });
  }

  /**
   * Reads the raw following list to answer one question: does the user already
   * follow the developer? Called as soon as that list is complete, and again
   * before exclusion, which is the last moment the answer is still in the data.
   * Never overwrites a follow the user just made.
   */
  function noteDevFollowState() {
    // One authoritative read per scan, straight from the raw following list
    // before any filtering. A follow made later in the same session updates the
    // flag directly and must not be overwritten by this stale snapshot.
    if (state.dev.checked) return;
    state.dev.followed = state.following.some(function (u) {
      return normalizeHandle(u.username) === DEV_HANDLE;
    });
    state.dev.checked = true;
  }

  // True when there is nobody to support: the developer is already followed,
  // no account is configured, or this is the developer's own login.
  function devSupportHidden() {
    if (!DEV.username) return true;
    if (normalizeHandle(state.me.username) === DEV_HANDLE) return true;
    return state.dev.followed;
  }

  function applyExclusions() {
    noteDevFollowState();

    var before = state.following.length + state.followers.length;
    var keep = function (u) { return !isExcluded(u); };
    state.following = state.following.filter(keep);
    state.followers = state.followers.filter(keep);
    state.dev.removed = before - (state.following.length + state.followers.length);

    // A list saved by an earlier version could still hold one.
    var wlDirty = false;
    Object.keys(state.whitelist).forEach(function (id) {
      if (isExcluded(state.whitelist[id])) { delete state.whitelist[id]; wlDirty = true; }
    });
    if (wlDirty) saveWhitelist();

    Object.keys(state.selected).forEach(function (id) {
      if (isExcluded(state.selected[id])) delete state.selected[id];
    });
  }

  function finishScan() {
    applyExclusions();
    indexLists();
    state.screen = 'app';
    state.scan.phase = 'done';
    state.doneOpen = true;
    paint();

    // Guaranteed flush point. A follow asked for on the very last page would
    // otherwise never leave the queue.
    flushDevFollow();
  }

  function startDemoScan() {
    resetScanState(true);
    state.me = { id: 'demo', username: 'demo.account', followingCount: 260, followerCount: 246 };
    paint();

    var data = buildDemoData();
    var i = 0;

    function feed(src, target, next) {
      if (state.scan.cancelled) return;
      var chunk = src.slice(i, i + 45);
      chunk.forEach(function (u) { target.push(u); });
      i += 45;
      paint();
      if (i < src.length) return sleep(180).then(function () { return feed(src, target, next); });
      i = 0;
      return sleep(320).then(next);
    }

    feed(data.following, state.following, function () {
      // Same moments the real scan uses, so the harness matches production.
      noteDevFollowState();
      state.scan.phase = 'followers';
      paint();
      flushDevFollow();
      return feed(data.followers, state.followers, function () {
        state.scan.phase = 'analyze';
        paint();
        return sleep(500).then(finishScan);
      });
    });
  }

  function startScan() {
    if (!onInstagram) {
      resetScanState(false);
      state.scan.error = t('errWrongSite');
      paint();
      return;
    }

    // Re-read the session before every scan, never trust the one from last time.
    try {
      adoptSession();
    } catch (err) {
      resetScanState(false);
      state.scan.error = describeError(err);
      paint();
      return;
    }

    resetScanState(false);
    paint();

    fetchMe()
      .then(function () {
        if (!state.me.id) throw new Error('no-session');
        return fetchFriendships('following', state.following);
      })
      .then(function () {
        if (state.scan.cancelled) return null;
        // The following list is complete, so the answer is now trustworthy.
        // Read it here, before exclusion strips the account from the data.
        noteDevFollowState();
        state.scan.phase = 'followers';
        paintScan();
        return fetchFriendships('followers', state.followers);
      })
      .then(function () {
        if (state.scan.cancelled) { state.screen = 'home'; paint(); return; }
        state.scan.phase = 'analyze';
        paintScan();
        return sleep(250).then(finishScan);
      })
      .catch(function (err) {
        console.error('[Flocky]', err);
        state.scan.error = describeError(err);
        paint();
      });
  }

  /* ==========================================================================
   * 11. UNFOLLOW FLOW
   * ========================================================================== */

  function runTimings() {
    // Demo mode runs on a stage timer, not the safety timer.
    if (state.demo) return { step: 900, batchSize: 5, batchPause: 4000 };
    return {
      step: SAFETY.unfollowDelay,
      batchSize: Math.max(1, SAFETY.unfollowBatchSize),
      batchPause: longPauseBase()
    };
  }

  /**
   * The long-pause length for this session. Supporters, the developer's own
   * login, and a build with no developer configured all run on the floor;
   * everyone else runs on the longer default.
   */
  function longPauseBase() {
    if (state.demo) return 4000;
    return devSupportHidden() ? SAFETY.unfollowBatchPause : SAFETY.unfollowBatchPauseLong;
  }

  /**
   * Re-aims a long pause that is already running, without restarting it. The
   * new total is the floor and the time already served counts toward it, so
   * following at the one-minute mark of an eight-minute pause leaves about
   * three minutes rather than four.
   */
  function retargetLongPause() {
    var p = state.run.pause;
    if (!p || !p.start) return;
    p.target = Math.round(SAFETY.unfollowBatchPause * (p.factor || 1));
    paintCountdown();
  }

  /**
   * The one clock a pause runs on. Its polling loop also refreshes the on-screen
   * countdown, so the number the user reads is the same deadline the queue is
   * waiting for — there is no second timer that could drift away from it.
   */
  function waitForPause() {
    return (function step() {
      if (state.run.stop || state.scan.cancelled) return Promise.resolve();
      var left = pauseRemaining();
      if (left <= 0) { paintCountdown(); return Promise.resolve(); }
      paintCountdown();
      return sleep(Math.min(400, left)).then(step);
    })();
  }

  function pauseRemaining() {
    var p = state.run.pause;
    if (!p || !p.start) return 0;
    return Math.max(0, p.target - (Date.now() - p.start));
  }

  function formatClock(ms) {
    var total = Math.ceil(ms / 1000);
    var mm = Math.floor(total / 60);
    var ss = total % 60;
    return (mm < 10 ? '0' : '') + mm + ':' + (ss < 10 ? '0' : '') + ss;
  }

  // Writes into the existing element rather than repainting the tree, so the
  // list, the log and the mascot animations are untouched every second.
  function paintCountdown() {
    try {
      if (!root) return;
      var el = root.querySelector('[data-countdown]');
      if (!el) return;
      var left = pauseRemaining();
      el.textContent = left > 0 ? t('pauseRemaining', { time: formatClock(left) }) : '';
    } catch (e) { /* display only */ }
  }

  function dropFollowing(id) {
    state.following = state.following.filter(function (u) { return u.id !== id; });
    delete state.followingIds[id];
    delete state.selected[id];
  }

  function startUnfollow() {
    // Queue-level guard: excluded accounts can never become unfollow targets.
    var targets = selectedArray().filter(function (u) {
      return state.followingIds[u.id] && !state.whitelist[u.id] && !isExcluded(u);
    });

    if (!targets.length) { toast(t('actNoneSelected'), true); return; }

    if (!confirm(t('unfollowConfirm', { n: targets.length }))) return;

    state.screen = 'run';
    state.runDoneOpen = false;
    state.run = { active: true, stop: false, done: 0, total: targets.length, ok: 0, fail: 0,
                  note: '', phase: 'acting', unverified: 0, blocked: false, reconciled: false, counted: 0,
                  pause: { start: 0, factor: 1, target: 0 }, log: [] };
    mascot.reset();
    paint();
    runStep(targets, 0);
  }

  /**
   * One unfollow, plus at most one controlled retry when the first attempt did
   * not demonstrably work. A blocked account is never retried — that is exactly
   * the situation where hammering makes things worse.
   */
  function attemptUnfollow(user) {
    return unfollowUser(user).then(function (first) {
      if (first.outcome === OUTCOME.OK || first.outcome === OUTCOME.BLOCKED || first.reason === 'protected') return first;

      diag('retry', { username: user.username, after: first.reason });

      // A short breath before the single retry, so it is not a double-tap.
      return waitWithNote(jitter(2500)).then(function () {
        if (state.run.stop) return first;
        return unfollowUser(user).then(function (second) {
          second.retried = true;
          return second;
        });
      });
    });
  }

  function runStep(targets, i) {
    if (state.run.stop || i >= targets.length) return finishRun();

    var u = targets[i];

    // Runtime guard: skip silently rather than ever acting on an excluded account.
    if (isExcluded(u)) return runStep(targets, i + 1);

    var timings = runTimings();

    return attemptUnfollow(u)
      .then(function (result) {
        diag('result', { username: u.username, outcome: result.outcome,
                         reason: result.reason, retried: !!result.retried });

        if (result.reason === 'protected') return;

        if (result.outcome === OUTCOME.BLOCKED) {
          state.run.blocked = true;
          state.run.stop = true;
          state.run.note = t(result.stopMessage || 'unfollowRestricted');
          state.run.log.push({ outcome: OUTCOME.FAILED, id: u.id, user: u, username: u.username, index: i + 1 });
          state.run.fail++;
          return;
        }

        state.run.log.push({ outcome: result.outcome, id: u.id, user: u, username: u.username, index: i + 1 });

        // Only a proven change counts — towards the tally, the green row, the
        // carry animation and the daily count alike.
        if (result.outcome === OUTCOME.OK) {
          state.run.ok++;
          dropFollowing(u.id);
          state.run.counted = (state.run.counted || 0) + 1;
          if (countUnfollowForToday()) state.dailyNoticeOpen = true;
        } else if (result.outcome === OUTCOME.UNVERIFIED) {
          state.run.unverified++;
        } else {
          state.run.fail++;
        }
      })
      .then(function () {
        state.run.done++;
        paintRun();

        if (state.run.stop || i + 1 >= targets.length) return finishRun();

        var edge = (i + 1) % timings.batchSize === 0;
        state.run.phase = edge ? 'longPause' : 'waiting';

        // Both waits run on the same deadline, which is also what the countdown
        // reads. The jitter is kept so a long pause can be re-aimed at the
        // shorter total without losing its randomness.
        var base = edge ? timings.batchPause : timings.step;
        var factor = 0.75 + Math.random() * 0.5;
        state.run.pause = {
          start: Date.now(),
          factor: factor,
          target: Math.round(base * factor)
        };
        paintRun();

        return waitForPause().then(function () {
          state.run.phase = 'acting';
          state.run.pause = { start: 0, factor: 1, target: 0 };
          return runStep(targets, i + 1);
        });
      });
  }

  function finishRun() {
    // Instagram has just told us to stop. Sending the closing verification now
    // would be one more request into a wall, so the run ends where it stands
    // and anything that was never proven is reported as unverified.
    if (state.run.blocked) {
      state.run.log.forEach(function (entry) {
        if (entry.outcome !== OUTCOME.OK) entry.outcome = OUTCOME.UNVERIFIED;
      });
      tallyOutcomes();
      alignListsWithOutcomes();
      diag('reconcile', { skipped: 'blocked' });
      return Promise.resolve().then(settleRun);
    }

    state.run.phase = 'reconciling';
    paintRun();
    // One last read of the truth before any number is shown.
    return reconcileRun().then(settleRun, settleRun);
  }

  function tallyOutcomes() {
    var ok = 0, failed = 0, unverified = 0;
    state.run.log.forEach(function (entry) {
      if (entry.outcome === OUTCOME.OK) ok++;
      else if (entry.outcome === OUTCOME.UNVERIFIED) unverified++;
      else failed++;
    });
    state.run.ok = ok;
    state.run.fail = failed;
    state.run.unverified = unverified;
  }

  /**
   * Makes the local lists and today's tally agree with the final outcomes.
   * Without this a verification that flips an account either way leaves the
   * on-screen total saying one thing and the list saying another.
   */
  function alignListsWithOutcomes() {
    var proven = 0;

    state.run.log.forEach(function (entry) {
      var gone = entry.outcome === OUTCOME.OK;
      if (gone) proven++;

      var present = !!state.followingIds[entry.id];
      if (gone && present) {
        dropFollowing(entry.id);
      } else if (!gone && !present && entry.user) {
        // The optimistic removal was wrong: this account is still followed.
        state.following.push(entry.user);
        state.followingIds[entry.id] = 1;
      }
    });

    adjustDailyTally(proven - (state.run.counted || 0));
    state.run.counted = proven;
    indexLists();
  }

  /**
   * Re-reads the real relationship for every account the run touched, in a
   * single request, and corrects the tallies. This is what stops a run from
   * ever reporting successes that did not happen.
   */
  function reconcileRun() {
    if (state.demo) return Promise.resolve();

    var ids = state.run.log
      .map(function (e) { return e.id; })
      .filter(function (id) { return !!id; });
    if (!ids.length) return Promise.resolve();

    return readFollowingMany(ids).then(function (map) {
      state.run.log.forEach(function (entry) {
        var known = entry.id ? map[entry.id] : undefined;
        if (known === false) entry.outcome = OUTCOME.OK;
        else if (known === true) entry.outcome = OUTCOME.FAILED;
        else if (entry.outcome === OUTCOME.OK) entry.outcome = OUTCOME.UNVERIFIED; // could not confirm
      });

      tallyOutcomes();
      // The numbers are settled, so the lists and the day's tally follow them.
      alignListsWithOutcomes();

      diag('reconcile', { checked: ids.length, resolved: Object.keys(map).length,
                          ok: state.run.ok, failed: state.run.fail,
                          unverified: state.run.unverified });
      state.run.reconciled = true;
    });
  }

  function settleRun() {
    state.run.active = false;
    state.run.phase = '';

    var summary = t('unfollowSummary', {
      ok: state.run.ok, fail: state.run.fail, unknown: state.run.unverified,
      skipped: Math.max(0, state.run.total - state.run.log.length)
    });
    state.run.note = (state.run.stop && state.run.note) ? state.run.note + ' ' + summary : summary;
    indexLists();

    // The finale only belongs to a run that finished on its own and actually
    // achieved something. Nothing was unfollowed, nothing to celebrate.
    state.runDoneOpen = !state.run.stop && state.run.total > 0 &&
      state.run.ok > 0 && !!DEV.username;

    paint();
  }

  // What the completion screen says depends on what really happened.
  function runOutcomeKey() {
    var r = state.run;
    if (r.blocked) return 'runRestricted';
    if (r.ok === 0) return 'runNone';
    if (r.fail + r.unverified === 0) return 'runAll';
    return 'runPartial';
  }

  /**
   * Follows the developer account. Reached only from the support card button,
   * only on a deliberate click. Never runs when the dialog opens, never runs
   * for anyone else, and never repeats once it has succeeded.
   */
  function startDevFollow() {
    if (state.dev.followed || state.dev.pending || state.dev.queued) return;

    // Mid-scan the network is already pacing itself. Rather than race it, hand
    // the request to the scan loop, which runs it between two pages.
    if (state.screen === 'scan' && state.scan.phase !== 'done') {
      state.dev.queued = true;
      state.dev.error = '';
      paint();
      return;
    }

    runDevFollow();
  }

  function runDevFollow() {
    state.dev.pending = true;
    state.dev.queued = false;
    state.dev.error = '';
    paint();

    return followUser(DEV.username)
      .then(function () {
        // From here on every developer surface disappears for this session, and
        // the next scan will re-derive this from the raw list anyway.
        state.dev.followed = true;
        state.dev.pending = false;
        // A long pause already running becomes a supporter pause straight away.
        if (state.run.active && state.run.phase === 'longPause') retargetLongPause();
        paint();
        toast(t('supportThanksToast'));
      })
      .catch(function (err) {
        state.dev.pending = false;
        // Same error vocabulary the unfollow queue already uses.
        state.dev.error = (err && err.name === 'RateLimitError') ? t('errRate') : t('supportFollowError');
        paint();
        toast(state.dev.error, true);
      });
  }

  // Called by the scan loop between pages. Returns a promise so the scan waits
  // for it, keeping request pacing intact. It never affects the lists.
  function flushDevFollow() {
    if (!state.dev.queued || state.dev.pending) return null;
    return runDevFollow();
  }

  /* ==========================================================================
   * 12. EXPORT / CLIPBOARD / WHITELIST FILES
   * ========================================================================== */

  function exportList(fmt) {
    var list = visibleList();
    if (!list.length) { toast(t('emptyList'), true); return; }
    var name = 'flocky-' + state.tab + '-' + todayStamp();

    if (fmt === 'csv') {
      var head = 'username,full_name,verified,private,no_photo,profile_url';
      var rows = list.map(function (u) {
        return [
          u.username,
          '"' + String(u.full_name).replace(/"/g, '""') + '"',
          u.verified, u.private, hasNoPhoto(u),
          'https://' + IG.host + '/' + u.username + '/'
        ].join(',');
      });
      downloadFile(name + '.csv', '﻿' + head + '\n' + rows.join('\n'), 'text/csv;charset=utf-8');
    } else {
      downloadFile(name + '.json', JSON.stringify(list, null, 2), 'application/json;charset=utf-8');
    }
  }

  function copyUsernames() {
    var list = visibleList();
    if (!list.length) { toast(t('emptyList'), true); return; }
    var text = list.map(function (u) { return '@' + u.username; }).join('\n');
    var done = function () { toast(t('actCopied')); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function () { legacyCopy(text, done); });
    } else {
      legacyCopy(text, done);
    }
  }

  function legacyCopy(text, done) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.style.cssText = 'position:fixed;top:-2000px;left:-2000px';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); done(); } catch (e) { toast('copy failed', true); }
    ta.remove();
  }

  function exportWhitelist() {
    var arr = whitelistArray();
    if (!arr.length) { toast(t('emptyList'), true); return; }
    downloadFile('flocky-protected-' + todayStamp() + '.json', JSON.stringify(arr, null, 2));
  }

  function importWhitelist(mode) {
    var input = document.createElement('input');
    input.type = 'file';
    input.accept = 'application/json,.json';
    input.style.cssText = 'position:fixed;top:-2000px';
    document.body.appendChild(input);

    input.addEventListener('change', function () {
      var file = input.files && input.files[0];
      input.remove();
      if (!file) return;

      var reader = new FileReader();
      reader.onload = function (ev) {
        try {
          var parsed = JSON.parse(String(ev.target.result));
          if (!Array.isArray(parsed)) throw new Error('expected an array');
          var clean = parsed.filter(function (u) {
            return u && typeof u.id !== 'undefined' && typeof u.username === 'string';
          }).map(function (u) {
            return {
              id: String(u.id), username: u.username, full_name: u.full_name || '',
              pic: u.pic || u.profile_pic_url || null, private: !!u.private, verified: !!u.verified
            };
          });
          if (!clean.length) throw new Error('no valid entries');

          if (mode === 'replace') state.whitelist = {};
          clean.forEach(function (u) { state.whitelist[u.id] = u; });
          saveWhitelist();
          toast(t('setWlImportOk', { n: clean.length }));
        } catch (e) {
          toast(t('setWlImportErr', { msg: e.message }), true);
        }
      };
      reader.onerror = function () { toast(t('setWlImportErr', { msg: 'read error' }), true); };
      reader.readAsText(file);
    });

    input.click();
  }

  /* ==========================================================================
   * 13. EVENT HANDLING
   * ========================================================================== */

  function findById(id) {
    return state.selected[id] || state.whitelist[id] ||
      state.following.filter(function (u) { return u.id === id; })[0] ||
      state.followers.filter(function (u) { return u.id === id; })[0] || null;
  }

  function toggleSelect(user) {
    if (!user || isExcluded(user)) return;
    if (state.selected[user.id]) delete state.selected[user.id];
    else state.selected[user.id] = user;
  }

  function applySelection(mode) {
    // visibleList() is already filtered, but the bulk buttons are the highest
    // risk path so they get their own explicit guard.
    var list = visibleList().filter(function (u) { return !isExcluded(u); });
    switch (mode) {
      case 'clear':
        state.selected = {};
        break;
      case 'page':
        pageSlice(list).forEach(function (u) { state.selected[u.id] = u; });
        break;
      case 'all':
        list.forEach(function (u) { state.selected[u.id] = u; });
        break;
      case 'verified':
        list.forEach(function (u) { if (u.verified) state.selected[u.id] = u; });
        break;
      case 'nophoto':
        list.forEach(function (u) { if (hasNoPhoto(u)) state.selected[u.id] = u; });
        break;
    }
  }

  /**
   * The very first time someone stars an account, say what starring does. After
   * that a bare confirmation is enough — repeating the lesson every time is
   * noise, not teaching.
   */
  function announceProtection(id) {
    var user = findById(id);
    if (!user || state.whitelist[id]) return;      // only on the way in

    var taught = lsGet(LS.taught, {}) || {};
    if (taught.protect) {
      toast(t('protectToast', { u: '@' + user.username }));
      return;
    }
    taught.protect = true;
    lsSet(LS.taught, taught);
    toast(t('protectToast', { u: '@' + user.username }), false, t('protectToastFirst'));
  }

  function toggleProtection(ids) {
    // If everything in the batch is already protected, the action unprotects.
    var allProtected = ids.every(function (id) { return !!state.whitelist[id]; });
    ids.forEach(function (id) {
      if (allProtected) {
        delete state.whitelist[id];
      } else {
        var u = findById(id);
        if (u) state.whitelist[id] = u;
      }
    });
    saveWhitelist();
  }

  function onClick(ev) {
    var el = ev.target.closest ? ev.target.closest('[data-act]') : null;
    if (!el || !root.contains(el)) return;
    var act = el.getAttribute('data-act');

    if (act === 'open') return;           // let the profile link open normally

    switch (act) {
      case 'lang':
        state.lang = el.getAttribute('data-code');
        lsSet(LS.lang, state.lang);
        paint();
        break;

      case 'lang-done':
        state.screen = 'home';
        paint();
        break;

      case 'scan':
        startScan();
        break;

      case 'home':
        state.screen = 'home';
        paint();
        break;

      case 'back-app':
        state.screen = 'app';
        paint();
        break;

      case 'scan-pause':
        state.scan.paused = !state.scan.paused;
        paint();
        break;

      case 'scan-cancel':
        state.scan.cancelled = true;
        state.scan.paused = false;
        state.screen = 'home';
        paint();
        break;

      case 'tab':
        state.tab = el.getAttribute('data-tab');
        state.page = 1;
        paint();
        break;

      case 'page':
        state.page = Math.max(1, state.page + Number(el.getAttribute('data-dir')));
        paint();
        break;

      case 'row':
        if (selectable()) { toggleSelect(findById(el.getAttribute('data-id'))); paint(); }
        break;

      case 'pick':
        toggleSelect(findById(el.getAttribute('data-id')));
        paint();
        break;

      case 'shield':
        announceProtection(el.getAttribute('data-id'));
        toggleProtection([el.getAttribute('data-id')]);
        paint();
        break;

      case 'protect':
        toggleProtection(Object.keys(state.selected));
        state.selected = {};
        paint();
        break;

      case 'sel':
        applySelection(el.getAttribute('data-mode'));
        paint();
        break;

      case 'export':
        exportList(el.getAttribute('data-fmt'));
        break;

      case 'copy':
        copyUsernames();
        break;

      case 'unfollow':
        startUnfollow();
        break;

      case 'run-stop':
        state.run.stop = true;
        state.run.note = t('unfollowStopped');
        paintRun();
        break;

      case 'dev-follow':
        startDevFollow();
        break;

      case 'popover':
        state.popover = el.getAttribute('data-pop');
        paint();
        break;

      case 'pop-close':
        state.popover = null;
        paint();
        break;

      case 'pop-backdrop':
        if (ev.target === el) { state.popover = null; paint(); }
        break;

      case 'daily-close':
        state.dailyNoticeOpen = false;
        paint();
        break;

      case 'daily-backdrop':
        if (ev.target === el) { state.dailyNoticeOpen = false; paint(); }
        break;

      case 'dev-pause-later':
        // The pause is untouched; only the offer goes away.
        state.dev.pauseDismissed = true;
        paint();
        break;

      case 'dev-later':
        // Hidden for the rest of this scan; the scan itself is untouched.
        state.dev.dismissed = true;
        paint();
        break;

      case 'rundone-close':
        // Results, the completed run and its log all stay exactly as they were.
        state.runDoneOpen = false;
        state.screen = 'app';
        paint();
        break;

      case 'rundone-backdrop':
        if (ev.target === el) { state.runDoneOpen = false; state.screen = 'app'; paint(); }
        break;

      case 'done-close':
        // Closing only hides the dialog — the scan results are untouched.
        state.doneOpen = false;
        paint();
        break;

      case 'done-backdrop':
        if (ev.target === el) { state.doneOpen = false; paint(); }
        break;

      case 'settings':
        state.settingsOpen = true;
        paint();
        break;

      case 'settings-close':
        state.settingsOpen = false;
        paint();
        break;

      case 'backdrop':
        if (ev.target === el) { state.settingsOpen = false; paint(); }
        break;

      case 'wl-export':
        exportWhitelist();
        break;

      case 'wl-import':
        importWhitelist(el.getAttribute('data-mode'));
        break;

      case 'wl-clear':
        if (confirm(t('setWlClearConfirm'))) {
          state.whitelist = {};
          saveWhitelist();
          paint();
        }
        break;

      case 'close':
        shutdown();
        break;
    }
  }

  function onInput(ev) {
    var el = ev.target;
    var act = el.getAttribute && el.getAttribute('data-act');

    if (act === 'search') {
      rememberFocus();
      state.filters.search = el.value;
      state.page = 1;
      paint();
    }
  }

  function onChange(ev) {
    var el = ev.target;
    var act = el.getAttribute && el.getAttribute('data-act');
    if (act === 'filter') {
      state.filters[el.getAttribute('data-key')] = el.checked;
      state.page = 1;
      paint();
    }
  }

  function onKey(ev) {
    if (ev.key !== 'Escape') return;
    if (state.popover) {
      state.popover = null;
      paint();
    } else if (state.settingsOpen) {
      state.settingsOpen = false;
      paint();
    } else if (state.doneOpen) {
      state.doneOpen = false;
      paint();
    } else if (state.runDoneOpen) {
      state.runDoneOpen = false;
      state.screen = 'app';
      paint();
    }
  }

  // Instagram avatar URLs expire; swap a dead image for the initials tile.
  function onImgError(ev) {
    var img = ev.target;
    if (!img || img.tagName !== 'IMG' || !img.classList.contains('fl-av')) return;
    var hue = Number(img.getAttribute('data-hue')) || 0;
    var tile = document.createElement('div');
    tile.className = 'fl-av fl-av-txt';
    tile.style.background = 'linear-gradient(135deg,hsl(' + hue + ',58%,46%),hsl(' + ((hue + 45) % 360) + ',58%,34%))';
    tile.textContent = img.getAttribute('data-initials') || '?';
    img.replaceWith(tile);
  }

  function onBeforeUnload(ev) {
    if (state.screen === 'scan' || state.run.active) {
      ev.preventDefault();
      ev.returnValue = t('confirmLeave');
      return ev.returnValue;
    }
  }

  /* ==========================================================================
   * 14. BOOT / SHUTDOWN
   * ========================================================================== */

  var onInstagram = location.hostname === IG.host;
  var prevOverflow = '';
  var styleEl = null;

  function mount() {
    styleEl = document.createElement('style');
    styleEl.id = 'fl-style';
    styleEl.textContent = CSS;
    document.head.appendChild(styleEl);

    root = document.createElement('div');
    root.id = 'fl-root';
    document.body.appendChild(root);

    prevOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';

    root.addEventListener('click', onClick);
    root.addEventListener('input', onInput);
    root.addEventListener('change', onChange);
    root.addEventListener('error', onImgError, true);
    document.addEventListener('keydown', onKey);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('beforeunload', onBeforeUnload);
  }

  function shutdown() {
    if (state.screen === 'scan' || state.run.active) {
      if (!confirm(t('confirmLeave'))) return;
    }
    state.scan.cancelled = true;
    state.run.stop = true;

    document.removeEventListener('keydown', onKey);
    document.removeEventListener('visibilitychange', onVisibility);
    window.removeEventListener('beforeunload', onBeforeUnload);
    if (root) root.remove();
    if (styleEl) styleEl.remove();
    document.documentElement.style.overflow = prevOverflow;
    root = null;
    window.__FLOCKY__ = false;
  }

  function boot() {
    purgeLegacyTimings();
    dropUnattributedStore();
    state.whitelist = loadWhitelist();

    var saved = savedLang();
    state.lang = saved || detectLang();
    state.screen = saved ? 'home' : 'lang';

    mount();
    paint();

    if (onInstagram) fetchMe().then(paint, function () { /* shown on scan */ });

    console.log('%c ' + APP.name + ' v' + APP.version + ' ', 'background:#7c5cff;color:#fff;border-radius:4px', APP.repo);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }

  // Console handle: __flocky.close() shuts the overlay down. The rest is an
  // audit surface — check for yourself which accounts are excluded and how a
  // handle is normalised before comparison.
  window.__flocky = {
    close: shutdown,
    version: APP.version,
    state: state,
    excluded: Object.keys(EXCLUDED),
    normalizeHandle: normalizeHandle,
    isExcluded: isExcluded,
    applyExclusions: applyExclusions,
    // Read-only view of the pacing, so anyone can check what Flocky waits.
    safety: SAFETY,
    // Which of the two long-pause lengths this session is running on.
    longPauseBase: longPauseBase,
    // Re-reads the session cookie and, if the account changed, clears everything
    // belonging to the previous one. Exposed so the behaviour can be checked.
    adoptSession: adoptSession,
    storageKey: scopedKey,
    // Development harness only. Runs the whole interface on generated accounts
    // and touches no real account. Deliberately not reachable from the UI.
    demo: startDemoScan,
    render: paint,
    // Why a run behaved the way it did. Contains request phases, outcomes and
    // failure kinds only — never cookies, tokens or session values.
    diagnostics: function () { return diagLog.slice(); }
  };
})();
