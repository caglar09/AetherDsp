import type { Language } from "../types/audio";

export interface UiStrings {
  brand: string;
  nav: {
    mixer: string;
    export: string;
    youtube: string;
    revenue: string;
    mcp: string;
  };
  topAction: string;
  toolbar: {
    play: string;
    stop: string;
    playing: string;
    stopped: string;
    duration: string;
    customDuration: string;
    hours: string;
    minutes: string;
    seconds: string;
    remaining: string;
    saveRecipe: string;
    recipeNamePlaceholder: string;
    saveConfirm: string;
    cancel: string;
    exportJson: string;
    importJson: string;
    randomizeSeed: string;
    seed: string;
    masterVol: string;
    fadeIn: string;
    fadeOut: string;
    crossfade: string;
    aiSettings: string;
  };
  sidebar: {
    presetsTitle: string;
    savedTitle: string;
    noSaved: string;
    addLayerTitle: string;
    categories: {
      frequency: string;
      nature: string;
      mechanical: string;
    };
    layersCount: string;
    deleteRecipe: string;
    loadRecipe: string;
  };
  mixer: {
    analyzerTitle: string;
    spectrum: string;
    waveform: string;
    both: string;
    activeLayersTitle: string;
    emptyLayersTitle: string;
    emptyLayersDesc: string;
    addStarterMix: string;
    volume: string;
    pan: string;
    lowpass: string;
    highpass: string;
    evolution: string;
    mute: string;
    solo: string;
    remove: string;
    masterBusTitle: string;
    normalizeWeights: string;
    resetMix: string;
    zeroCostNote: string;
    peakLevel: string;
    activeSources: string;
  };
  exportView: {
    title: string;
    subtitle: string;
    wavCardTitle: string;
    wavCardDesc: string;
    loopLengthLabel: string;
    sampleRateLabel: string;
    channelsLabel: string;
    estimatedSize: string;
    renderButton: string;
    rendering: string;
    downloadReady: string;
    seamlessHint: string;
    ffmpegCardTitle: string;
    ffmpegCardDesc: string;
    pipelineMode: string;
    modeMasterLoop: string;
    modePureNoise: string;
    outputFormat: string;
    bitrateLabel: string;
    includeCoverVideo: string;
    copyCommand: string;
    copied: string;
    downloadSh: string;
    downloadBat: string;
    targetDuration: string;
    pureNoiseNotice: string;
    stepGuideTitle: string;
    step1: string;
    step2: string;
    step3: string;
  };
  youtubeView: {
    coverTitle: string;
    coverSubtitle: string;
    backdropLabel: string;
    uploadImage: string;
    clearUpload: string;
    headlineLabel: string;
    sublineLabel: string;
    showDurationToggle: string;
    showWaveformToggle: string;
    darknessLabel: string;
    alignLabel: string;
    alignLeft: string;
    alignCenter: string;
    downloadCoverPng: string;
    seoTitle: string;
    seoSubtitle: string;
    audienceLabel: string;
    audiencePlaceholder: string;
    generateSeoBtn: string;
    generatingSeo: string;
    titlesHeading: string;
    descriptionHeading: string;
    chaptersHeading: string;
    tagsHeading: string;
    tipsHeading: string;
    audioPromptsHeading: string;
    visualPromptHeading: string;
    copy: string;
    copied: string;
    emptySeoHint: string;
    retry: string;
    providerLabel: string;
    modelLabel: string;
    customModelPlaceholder: string;
    manageProviders: string;
    generatedBy: string;
  };
  revenueView: {
    title: string;
    subtitle: string;
    monthlyViews: string;
    assumedRpm: string;
    avgWatchMinutes: string;
    estMonthlyRevenue: string;
    estYearlyRevenue: string;
    viewsFor4000h: string;
    disclaimer: string;
    tableTitle: string;
    tableSubtitle: string;
    colAvgDuration: string;
    colRequiredViews: string;
    colWatchHoursPer1k: string;
    monetizationNoteTitle: string;
    monetizationNoteBody: string;
    subCategoryTitle: string;
  };
  mcpView: {
    title: string;
    subtitle: string;
    endpointLabel: string;
    transportLabel: string;
    authLabel: string;
    authOpen: string;
    authProtected: string;
    copy: string;
    copied: string;
    clientConfigTitle: string;
    clientConfigDesc: string;
    tabJsonConfig: string;
    tabCurlTest: string;
    toolsTitle: string;
    colTool: string;
    colParams: string;
    colDesc: string;
    testerTitle: string;
    testerDesc: string;
    renderLengthLabel: string;
    runTestBtn: string;
    runningTest: string;
    jsonRpcResponse: string;
    rendersTitle: string;
    rendersSubtitle: string;
    refreshBtn: string;
    emptyRenders: string;
    loadInMixer: string;
    downloadWav: string;
    deleteRender: string;
  };
  settingsView: {
    title: string;
    subtitle: string;
    defaultsTitle: string;
    defaultsDesc: string;
    activeProviderLabel: string;
    providerGemini: string;
    providerOpenAiCompat: string;
    geminiModelLabel: string;
    geminiAutoNote: string;
    addEditTitle: string;
    addEditDesc: string;
    quickPresetLabel: string;
    profileNameLabel: string;
    profileNamePlaceholder: string;
    baseUrlLabel: string;
    apiKeyLabel: string;
    apiKeyPlaceholder: string;
    apiKeyKeepHint: string;
    defaultModelLabel: string;
    defaultModelPlaceholder: string;
    fetchModelsBtn: string;
    fetchingModels: string;
    testBtn: string;
    testingBtn: string;
    saveProfileBtn: string;
    savingProfile: string;
    resetFormBtn: string;
    savedProfilesTitle: string;
    noProfiles: string;
    setDefault: string;
    defaultActive: string;
    edit: string;
    delete: string;
    modelsCount: string;
    keySaved: string;
    noKey: string;
    clearKeyBtn: string;
    clearAllBtn: string;
    securityNote: string;
  };
  toast: {
    recipeSaved: string;
    recipeDeleted: string;
    recipeImported: string;
    importFailed: string;
    wavExported: string;
    coverDownloaded: string;
    scriptDownloaded: string;
    copiedClipboard: string;
    timerCompleted: string;
    mcpRenderReady: string;
    mcpLoadedToMixer: string;
    providerSaved: string;
    providerDeleted: string;
    defaultsUpdated: string;
  };
}

export const I18N: Record<Language, UiStrings> = {
  tr: {
    brand: "AetherDSP",
    nav: {
      mixer: "Mikser",
      export: "Dışa Aktar",
      youtube: "YouTube SEO",
      revenue: "Gelir Hesapla",
      mcp: "MCP",
    },
    topAction: "WAV & FFmpeg",
    toolbar: {
      play: "Oynat",
      stop: "Durdur",
      playing: "Canlı Sentez",
      stopped: "Hazır",
      duration: "Hedef Süre",
      customDuration: "Özel Süre",
      hours: "Saat",
      minutes: "Dk",
      seconds: "Sn",
      remaining: "Kalan",
      saveRecipe: "Reçeteyi Kaydet",
      recipeNamePlaceholder: "Reçete adı (ör. Gece Yağmuru 8s)",
      saveConfirm: "Kaydet",
      cancel: "Vazgeç",
      exportJson: "JSON Yedekle",
      importJson: "JSON Yükle",
      randomizeSeed: "Yeni Seed",
      seed: "Seed",
      masterVol: "Ana Ses",
      fadeIn: "Giriş (Fade In)",
      fadeOut: "Çıkış (Fade Out)",
      crossfade: "Döngü Crossfade",
      aiSettings: "AI Ayarları",
    },
    sidebar: {
      presetsTitle: "Hazır Stüdyo Şablonları",
      savedTitle: "Kayıtlı Reçetelerim",
      noSaved: "Henüz yerel kayıtlı reçeteniz yok. Aktif miksajı üst araç çubuğundan kaydedebilirsiniz.",
      addLayerTitle: "Ses Katmanı Ekle",
      categories: {
        frequency: "Frekans Gürültüleri",
        nature: "Doğa & Ortam",
        mechanical: "Mekanik & Bebek",
      },
      layersCount: "katman",
      deleteRecipe: "Sil",
      loadRecipe: "Yükle",
    },
    mixer: {
      analyzerTitle: "Gerçek Zamanlı Frekans Spektrumu & Osiloskop",
      spectrum: "Spektrum",
      waveform: "Dalga",
      both: "İkisi",
      activeLayersTitle: "Çok Katmanlı Prosedürel Mikser",
      emptyLayersTitle: "Aktif ses katmanı bulunmuyor",
      emptyLayersDesc: "Sol katalogdan dilediğiniz prosedürel sesleri ekleyin veya hazır bir stüdyo şablonu yükleyin.",
      addStarterMix: "Yağmurlu Orman Şablonunu Yükle",
      volume: "Seviye",
      pan: "Pan",
      lowpass: "Alçak Geçiren (LPF)",
      highpass: "Yüksek Geçiren (HPF)",
      evolution: "Doğal Modülasyon",
      mute: "Sustur",
      solo: "Solo",
      remove: "Kaldır",
      masterBusTitle: "Master Kanal & Süre Parametreleri",
      normalizeWeights: "Ağırlıkları Dengele",
      resetMix: "Varsayılana Dön",
      zeroCostNote: "Tüm ses katmanları tarayıcıda gerçek zamanlı matematiksel DSP ile sıfır API maliyetiyle üretilir.",
      peakLevel: "Tepe Seviye",
      activeSources: "Aktif Katman",
    },
    exportView: {
      title: "Ses Dışa Aktarım ve 1–12 Saat FFmpeg Üretim Hattı",
      subtitle: "Tarayıcıda kusursuz döngülü 48kHz Stereo WAV master dosyası oluşturun ve FFmpeg ile GPU gerekmeden 1–12 saatlik MP3, WAV veya 1080p YouTube MP4 çıktısı alın.",
      wavCardTitle: "1. Tarayıcı İçi WAV Master Üretimi",
      wavCardDesc: "Seçili katmanlar, filtreler, seed ve crossfade ayarlarıyla gerçek 48kHz 16-bit Stereo WAV dosyasını doğrudan bilgisayarınıza indirin.",
      loopLengthLabel: "WAV Render Süresi",
      sampleRateLabel: "Örnekleme Hızı",
      channelsLabel: "Kanal & Bit",
      estimatedSize: "Tahmini Dosya Boyutu",
      renderButton: "WAV Master Oluştur ve İndir",
      rendering: "Prosedürel ses işleniyor...",
      downloadReady: "WAV hazırlandı ve indirildi",
      seamlessHint: "1–12 saatlik YouTube çıktıları için 60 sn veya 180 sn kusursuz crossfade döngü master indirip sağdaki FFmpeg komutuyla hedef süreye uzatmanız önerilir.",
      ffmpegCardTitle: "2. Otomatik FFmpeg 1–12 Saat Render Betiği",
      ffmpegCardDesc: "Seçili hedef süreye göre MP3, WAV veya kapak görselli 1080p MP4 videosunu kayıpsız döngü ve fade-in/fade-out ile üreten hazır FFmpeg komutu.",
      pipelineMode: "Üretim Yöntemi",
      modeMasterLoop: "Master WAV Döngü (Tüm Katmanlar)",
      modePureNoise: "Doğrudan FFmpeg anoisesrc (Saf Gürültü)",
      outputFormat: "Hedef Format",
      bitrateLabel: "Ses Bit Hızı",
      includeCoverVideo: "Kapak görseliyle (cover.png) 1080p MP4 oluştur",
      copyCommand: "Komutu Kopyala",
      copied: "Kopyalandı",
      downloadSh: ".sh Betiği İndir (macOS/Linux)",
      downloadBat: ".bat Betiği İndir (Windows)",
      targetDuration: "Hedef Render Süresi",
      pureNoiseNotice: "Not: Doğrudan anoisesrc modu yalnızca frekans gürültüsü katmanlarını (White, Pink, Brown, Blue, Violet, Velvet) işler. Yağmur, şömine veya uzay gemisi gibi karmaşık katmanlar için 'Master WAV Döngü' modunu kullanın.",
      stepGuideTitle: "3 Adımda 10 Saatlik YouTube Videosu Üretimi",
      step1: "Soldaki panelden prosedürel ses miksajınızı 60 sn veya 180 sn kusursuz WAV master olarak indirin.",
      step2: "YouTube SEO sekmesinden 1280×720 kapak görselini (cover.png) indirip aynı klasöre koyun.",
      step3: "Yukarıdaki FFmpeg komutunu veya .sh/.bat dosyasını çalıştırarak dakikalar içinde 10 saatlik MP4 çıktınızı alın.",
    },
    youtubeView: {
      coverTitle: "16:9 YouTube Kapak (Thumbnail) Stüdyosu",
      coverSubtitle: "1280×720 çözünürlükte sinematik ortam kapağı tasarlayın ve FFmpeg MP4 hattında kullanmak üzere PNG olarak indirin.",
      backdropLabel: "Ortam Arka Planı",
      uploadImage: "Kendi Görselini Yükle",
      clearUpload: "Özel Görseli Kaldır",
      headlineLabel: "Kapak Ana Başlığı",
      sublineLabel: "Alt Başlık / Açıklama",
      showDurationToggle: "Süre etiketini göster",
      showWaveformToggle: "Minimal ses dalgası çizgisi",
      darknessLabel: "Karartma Katmanı",
      alignLabel: "Metin Hizalama",
      alignLeft: "Sol",
      alignCenter: "Orta",
      downloadCoverPng: "1280×720 PNG İndir (cover.png)",
      seoTitle: "Yapay Zekâ YouTube SEO & Prompt Üreticisi",
      seoSubtitle: "Aktif ses katmanlarınız ve seçtiğiniz süreye özel YouTube başlıkları, açıklaması, zaman damgalı bölümler, etiketler ve özgünleştirme tavsiyeleri oluşturun.",
      audienceLabel: "Hedef Kullanım / İzleyici Odağı",
      audiencePlaceholder: "Ör. Derin uyku, ders çalışma, bebek uyutma, stres azaltma",
      generateSeoBtn: "YouTube SEO Paketi Üret",
      generatingSeo: "SEO ve prompt paketi hazırlanıyor...",
      titlesHeading: "Önerilen YouTube Başlıkları",
      descriptionHeading: "Yayın Açıklaması",
      chaptersHeading: "Süreye Uyumlu Zaman Damgaları (Chapters)",
      tagsHeading: "SEO Etiketleri",
      tipsHeading: "Para Kazanma & Özgünleştirme Tavsiyeleri",
      audioPromptsHeading: "Text-to-Audio (Stable Audio / AudioLDM) Promptları",
      visualPromptHeading: "Sinematik Sahne Görsel Promptu",
      copy: "Kopyala",
      copied: "Kopyalandı",
      emptySeoHint: "Aktif miksaj katmanlarınız ve seçili süreniz baz alınarak eksiksiz YouTube yayın paketi oluşturmak için yukarıdaki butona tıklayın.",
      retry: "Tekrar Dene",
      providerLabel: "AI Sağlayıcı",
      modelLabel: "Model",
      customModelPlaceholder: "Özel model adı (ör. gpt-4o-mini)",
      manageProviders: "Sağlayıcı Ayarları",
      generatedBy: "Üreten",
    },
    revenueView: {
      title: "YouTube Gelir (RPM) & 4.000 Saat Hesaplayıcısı",
      subtitle: "White noise ve ortam sesi kanallarında izlenme süresi avantajını, 4.000 saatlik para kazanma eşiğini ve farklı RPM senaryolarını değerlendirin.",
      monthlyViews: "Aylık İzlenme",
      assumedRpm: "Varsayımsal RPM (1.000 İzlenme)",
      avgWatchMinutes: "Ortalama İzlenme Süresi (Dakika)",
      estMonthlyRevenue: "Tahmini Aylık Gelir",
      estYearlyRevenue: "Tahmini Yıllık Gelir",
      viewsFor4000h: "4.000 Saat İçin Gereken İzlenme",
      disclaimer: "RPM değerleri örnek senaryodur; doğrulanmış White Noise sektör ortalaması değildir. Gerçek gelir izleyici ülkesi, izlenme süresi ve reklam yoğunluğuna göre değişir.",
      tableTitle: "4.000 Saat Eşiği — İzlenme Süresi Karşılaştırması",
      tableSubtitle: "Uzun formatlı uyku ve odaklanma videolarında izlenme süresi arttıkça gereken izlenme sayısı dramatik biçimde düşer.",
      colAvgDuration: "Ortalama İzlenme Süresi",
      colRequiredViews: "4.000 Saat İçin Gerekli İzlenme",
      colWatchHoursPer1k: "1.000 İzlenmede Saat Katkısı",
      monetizationNoteTitle: "Para Kazanma Onayı ve Özgünlük Notu",
      monetizationNoteBody: "Aynı ses döngüsünü yalnızca farklı görsellerle yayınlamak YouTube'un tekrarlayıcı içerik politikasına takılabilir. Her video için benzersiz bir Seed, farklı filtre eğrileri, özgün katman ağırlıkları ve sinematik ortam tasarımları kullanmanız önerilir.",
      subCategoryTitle: "Öne Çıkan Yüksek Potansiyelli Alt Kategoriler",
    },
    mcpView: {
      title: "Model Context Protocol (MCP) Ses Üretim Sunucusu",
      subtitle: "Bu uygulama aynı Express sunucusu üzerinden /mcp uç noktasında standart Streamable HTTP MCP servisi sunar. Harici yapay zekâ istemcileri (Claude Desktop, Cursor, Gemini CLI, Windsurf) doğrudan MCP araçlarıyla gerçek 48kHz Stereo WAV ses üretebilir.",
      endpointLabel: "MCP Uç Noktası",
      transportLabel: "Aktarım Protokolü",
      authLabel: "Erişim Modu",
      authOpen: "Açık (MCP_API_KEY tanımlı değil)",
      authProtected: "Bearer Token Korumalı",
      copy: "Kopyala",
      copied: "Kopyalandı",
      clientConfigTitle: "AI İstemci Bağlantı Yapılandırması",
      clientConfigDesc: "Aşağıdaki yapılandırmayı MCP destekli yapay zekâ istemcinize ekleyerek ses üretim araçlarını anında etkinleştirin.",
      tabJsonConfig: "MCP İstemci JSON",
      tabCurlTest: "cURL JSON-RPC",
      toolsTitle: "Sunulan MCP Araçları (Tools)",
      colTool: "Araç Adı",
      colParams: "Parametreler",
      colDesc: "Açıklama",
      testerTitle: "Canlı MCP Test Aracı (POST /mcp)",
      testerDesc: "Aktif mikser katmanlarınızı gerçek bir JSON-RPC 2.0 MCP isteğiyle /mcp uç noktasına göndererek sunucu taraflı 48kHz WAV üretimini anında doğrulayın.",
      renderLengthLabel: "Test WAV Süresi",
      runTestBtn: "MCP ile Ses Üret (generate_audio)",
      runningTest: "MCP üzerinden sentezleniyor...",
      jsonRpcResponse: "JSON-RPC 2.0 Yanıtı",
      rendersTitle: "AI / MCP Tarafından Üretilen Sesler",
      rendersSubtitle: "Harici bir AI istemcisi veya test aracı MCP üzerinden ses ürettiğinde burada otomatik görünür; dinleyebilir, WAV indirebilir veya miksere yükleyebilirsiniz.",
      refreshBtn: "Yenile",
      emptyRenders: "Henüz MCP üzerinden üretilmiş ses yok. Yukarıdaki test butonuyla veya bir AI istemcisinden generate_audio çağırarak ilk sesinizi üretin.",
      loadInMixer: "Mikserde Aç",
      downloadWav: "WAV İndir",
      deleteRender: "Sil",
    },
    settingsView: {
      title: "Yapay Zekâ Sağlayıcı ve Model Ayarları",
      subtitle: "YouTube SEO ve prompt üretimi için yerleşik Google Gemini yanında dilediğiniz OpenAI-compatible API sağlayıcılarını (OpenAI, OpenRouter, Groq, DeepSeek, Together, Mistral vb.) yapılandırın.",
      defaultsTitle: "Varsayılan Sağlayıcı ve Gemini Modeli",
      defaultsDesc: "YouTube SEO sekmesinde varsayılan olarak seçili gelecek sağlayıcıyı ve modeli belirleyin.",
      activeProviderLabel: "Varsayılan Sağlayıcı",
      providerGemini: "Google Gemini",
      providerOpenAiCompat: "OpenAI-Compatible API",
      geminiModelLabel: "Varsayılan Gemini Modeli",
      geminiAutoNote: "Google Gemini bağlantısı sunucu ortam değişkenleri üzerinden otomatik yönetilir.",
      addEditTitle: "OpenAI-Compatible Sağlayıcı Ekle / Düzenle",
      addEditDesc: "Lokal (Ollama, LM Studio, vLLM) veya uzak HTTP/HTTPS OpenAI-compatible uç noktanızı doğrudan ekrandan ekleyin, model listesini çekin ve test edin.",
      quickPresetLabel: "Hızlı Sağlayıcı Şablonu",
      profileNameLabel: "Sağlayıcı Adı",
      profileNamePlaceholder: "Ör. Ollama (Local) veya OpenRouter",
      baseUrlLabel: "Base URL (HTTP / HTTPS)",
      apiKeyLabel: "API Anahtarı (Opsiyonel)",
      apiKeyPlaceholder: "Lokal modeller için boş bırakılabilir (sk-...)",
      apiKeyKeepHint: "Mevcut anahtarı korumak için boş bırakabilirsiniz.",
      defaultModelLabel: "Varsayılan Model ID",
      defaultModelPlaceholder: "Ör. llama3.2, qwen2.5:7b veya gpt-4o-mini",
      fetchModelsBtn: "Modelleri Çek (/models)",
      fetchingModels: "Modeller çekiliyor...",
      testBtn: "Bağlantıyı Test Et",
      testingBtn: "Test ediliyor...",
      saveProfileBtn: "Sağlayıcıyı Kaydet",
      savingProfile: "Kaydediliyor...",
      resetFormBtn: "Yeni Form",
      savedProfilesTitle: "Kayıtlı OpenAI-Compatible Sağlayıcılar",
      noProfiles: "Henüz OpenAI-compatible sağlayıcı eklemediniz. Yukarıdaki formdan Ollama, LM Studio veya uzak bir sağlayıcı seçerek hemen ekleyebilirsiniz.",
      setDefault: "Varsayılan Yap",
      defaultActive: "Varsayılan",
      edit: "Düzenle",
      delete: "Sil",
      modelsCount: "model",
      keySaved: "Tarayıcıda kayıtlı",
      noKey: "Anahtarsız (Lokal)",
      clearKeyBtn: "Anahtarı Kaldır",
      clearAllBtn: "Tümünü Temizle",
      securityNote: "Gizlilik: Tüm OpenAI-compatible sağlayıcı ayarları ve API anahtarları yalnızca sizin tarayıcınızda (localStorage) saklanır; sunucu belleğinde tutulmaz ve diğer ziyaretçilerle paylaşılmaz. Sunucu yeniden başlasa veya yeniden deploy edilse bile ayarlarınız silinmez. İstekler CORS engelini aşmak için durumsuz (stateless) sunucu vekili üzerinden anlık iletilir.",
    },
    toast: {
      recipeSaved: "Ses reçetesi yerel olarak kaydedildi.",
      recipeDeleted: "Kayıtlı reçete silindi.",
      recipeImported: "Reçete JSON dosyasından yüklendi.",
      importFailed: "Geçersiz reçete JSON dosyası.",
      wavExported: "48kHz Stereo WAV dosyası oluşturuldu.",
      coverDownloaded: "1280×720 PNG kapak görseli indirildi.",
      scriptDownloaded: "FFmpeg üretim betiği indirildi.",
      copiedClipboard: "Panoya kopyalandı.",
      timerCompleted: "Süre tamamlandı — ses yumuşak biçimde durduruldu.",
      mcpRenderReady: "MCP üzerinden 48kHz Stereo WAV ses üretildi.",
      mcpLoadedToMixer: "MCP ses reçetesi miksere yüklendi.",
      providerSaved: "OpenAI-compatible sağlayıcı kaydedildi.",
      providerDeleted: "Sağlayıcı profili silindi.",
      defaultsUpdated: "Varsayılan AI sağlayıcı güncellendi.",
    },
  },
  en: {
    brand: "AetherDSP",
    nav: {
      mixer: "Mixer",
      export: "Export",
      youtube: "YouTube SEO",
      revenue: "Revenue",
      mcp: "MCP",
    },
    topAction: "WAV & FFmpeg",
    toolbar: {
      play: "Play",
      stop: "Stop",
      playing: "Live Synth",
      stopped: "Ready",
      duration: "Target Duration",
      customDuration: "Custom",
      hours: "Hrs",
      minutes: "Min",
      seconds: "Sec",
      remaining: "Remaining",
      saveRecipe: "Save Recipe",
      recipeNamePlaceholder: "Recipe name (e.g. Night Rain 8h)",
      saveConfirm: "Save",
      cancel: "Cancel",
      exportJson: "Export JSON",
      importJson: "Import JSON",
      randomizeSeed: "New Seed",
      seed: "Seed",
      masterVol: "Master",
      fadeIn: "Fade In",
      fadeOut: "Fade Out",
      crossfade: "Loop Crossfade",
      aiSettings: "AI Settings",
    },
    sidebar: {
      presetsTitle: "Studio Presets",
      savedTitle: "Saved Local Recipes",
      noSaved: "No saved recipes yet. Save your active sound mix from the workspace toolbar above.",
      addLayerTitle: "Add Sound Layer",
      categories: {
        frequency: "Frequency Noise",
        nature: "Nature & Ambience",
        mechanical: "Mechanical & Baby",
      },
      layersCount: "layers",
      deleteRecipe: "Delete",
      loadRecipe: "Load",
    },
    mixer: {
      analyzerTitle: "Real-Time Frequency Spectrum & Oscilloscope",
      spectrum: "Spectrum",
      waveform: "Waveform",
      both: "Both",
      activeLayersTitle: "Multi-Layer Procedural Mixer",
      emptyLayersTitle: "No active audio layers",
      emptyLayersDesc: "Add procedural sound engines from the left catalog or load a studio preset.",
      addStarterMix: "Load Rainy Forest Preset",
      volume: "Level",
      pan: "Pan",
      lowpass: "Low-Pass (LPF)",
      highpass: "High-Pass (HPF)",
      evolution: "Organic Drift",
      mute: "Mute",
      solo: "Solo",
      remove: "Remove",
      masterBusTitle: "Master Bus & Timing Parameters",
      normalizeWeights: "Balance Weights",
      resetMix: "Reset Preset",
      zeroCostNote: "All layers are synthesized mathematically in real time via Web Audio DSP with zero API cost.",
      peakLevel: "Peak Level",
      activeSources: "Active Layers",
    },
    exportView: {
      title: "Audio Export & 1–12 Hour FFmpeg Pipeline",
      subtitle: "Render a seamless 48kHz Stereo WAV master loop directly in the browser, then build 1–12 hour MP3, WAV, or 1080p YouTube MP4 files via FFmpeg with zero GPU cost.",
      wavCardTitle: "1. In-Browser WAV Master Renderer",
      wavCardDesc: "Export a true 48kHz 16-bit Stereo WAV master using your exact layer mix, filters, seed, and equal-power loop crossfade.",
      loopLengthLabel: "WAV Render Length",
      sampleRateLabel: "Sample Rate",
      channelsLabel: "Channels & Depth",
      estimatedSize: "Estimated File Size",
      renderButton: "Render & Download WAV Master",
      rendering: "Synthesizing procedural audio...",
      downloadReady: "WAV rendered and downloaded",
      seamlessHint: "For 1–12 hour YouTube builds, export a 60s or 180s seamless crossfaded WAV loop and extend it cleanly with the generated FFmpeg script on the right.",
      ffmpegCardTitle: "2. Automated 1–12 Hour FFmpeg Script Builder",
      ffmpegCardDesc: "Ready-to-run FFmpeg command tailored to your exact duration, format, bitrate, fade ramps, and optional 1080p YouTube cover artwork.",
      pipelineMode: "Pipeline Mode",
      modeMasterLoop: "Master WAV Loop (All Layers)",
      modePureNoise: "Direct FFmpeg anoisesrc (Pure Noise)",
      outputFormat: "Output Format",
      bitrateLabel: "Audio Bitrate",
      includeCoverVideo: "Combine with cover artwork (cover.png) into 1080p MP4",
      copyCommand: "Copy Command",
      copied: "Copied",
      downloadSh: "Download .sh (macOS/Linux)",
      downloadBat: "Download .bat (Windows)",
      targetDuration: "Target Render Duration",
      pureNoiseNotice: "Note: Direct anoisesrc mode only renders frequency noise layers (White, Pink, Brown, Blue, Violet, Velvet). Use Master WAV Loop mode for rain, fireplace, or spaceship mixes.",
      stepGuideTitle: "3-Step 10-Hour YouTube Production Workflow",
      step1: "Download a 60s or 180s seamless crossfaded WAV master from the left panel.",
      step2: "Export your 1280×720 cover image (cover.png) from the YouTube SEO tab into the same folder.",
      step3: "Run the generated FFmpeg command or .sh/.bat script to encode your full-length MP4 in minutes.",
    },
    youtubeView: {
      coverTitle: "16:9 YouTube Cover & Thumbnail Studio",
      coverSubtitle: "Compose a clean 1280×720 cinematic backdrop and export as PNG ready for YouTube upload or FFmpeg MP4 rendering.",
      backdropLabel: "Scene Backdrop",
      uploadImage: "Upload Custom Image",
      clearUpload: "Clear Upload",
      headlineLabel: "Cover Headline",
      sublineLabel: "Subtitle / Acoustic Line",
      showDurationToggle: "Show duration stamp",
      showWaveformToggle: "Minimal waveform accent",
      darknessLabel: "Contrast Scrim",
      alignLabel: "Text Alignment",
      alignLeft: "Left",
      alignCenter: "Center",
      downloadCoverPng: "Download 1280×720 PNG (cover.png)",
      seoTitle: "AI YouTube SEO & Prompt Generator",
      seoSubtitle: "Generate high-retention YouTube titles, description, duration-matched chapters, tags, originality strategy, and Text-to-Audio prompts for your active mix.",
      audienceLabel: "Target Listener / Use Case",
      audiencePlaceholder: "e.g. Deep sleep, ADHD focus, baby sleep, late-night coding",
      generateSeoBtn: "Generate YouTube SEO Package",
      generatingSeo: "Generating SEO & prompt package...",
      titlesHeading: "Suggested YouTube Titles",
      descriptionHeading: "Publishing Description",
      chaptersHeading: "Duration-Matched Chapters",
      tagsHeading: "SEO Tags",
      tipsHeading: "Monetization & Originality Advice",
      audioPromptsHeading: "Text-to-Audio (Stable Audio / AudioLDM) Prompts",
      visualPromptHeading: "Cinematic Scene Visual Prompt",
      copy: "Copy",
      copied: "Copied",
      emptySeoHint: "Click the button above to generate a complete YouTube publishing package tailored to your current sound layers and duration.",
      retry: "Try Again",
      providerLabel: "AI Provider",
      modelLabel: "Model",
      customModelPlaceholder: "Custom model ID (e.g. gpt-4o-mini)",
      manageProviders: "Provider Settings",
      generatedBy: "Generated via",
    },
    revenueView: {
      title: "YouTube RPM & 4,000 Watch-Hours Calculator",
      subtitle: "Model monthly revenue scenarios across RPM rates and see how long-form watch time accelerates reaching YouTube's 4,000-hour threshold.",
      monthlyViews: "Monthly Views",
      assumedRpm: "Assumed RPM (per 1,000 views)",
      avgWatchMinutes: "Average Watch Duration (Minutes)",
      estMonthlyRevenue: "Estimated Monthly Revenue",
      estYearlyRevenue: "Estimated Annual Revenue",
      viewsFor4000h: "Views Needed for 4,000 Hours",
      disclaimer: "RPM figures are illustrative scenarios, not a verified White Noise industry average. Actual earnings vary by geography, watch length, and ad demand.",
      tableTitle: "4,000 Watch-Hours Threshold Comparison",
      tableSubtitle: "Longer average session duration drastically lowers the number of views required to qualify for monetization.",
      colAvgDuration: "Average Watch Duration",
      colRequiredViews: "Views Needed for 4,000h",
      colWatchHoursPer1k: "Watch Hours per 1,000 Views",
      monetizationNoteTitle: "Monetization & Originality Guidance",
      monetizationNoteBody: "Uploading the exact same audio loop with swapped images risks YouTube's repetitious content rejection. Differentiate every release with unique procedural Seeds, distinct filter curves, layered mixing weights, and original atmospheric visuals.",
      subCategoryTitle: "High-Potential Ambience Sub-Categories",
    },
    mcpView: {
      title: "Model Context Protocol (MCP) Audio Server",
      subtitle: "Served directly from this same Express server at /mcp using Stateless Streamable HTTP. External AI clients (Claude Desktop, Cursor, Gemini CLI, Windsurf) can call MCP tools to synthesize real 48kHz Stereo WAV soundscapes.",
      endpointLabel: "MCP Endpoint",
      transportLabel: "Transport",
      authLabel: "Access Mode",
      authOpen: "Open (no MCP_API_KEY configured)",
      authProtected: "Bearer Token Protected",
      copy: "Copy",
      copied: "Copied",
      clientConfigTitle: "AI Client Connection Config",
      clientConfigDesc: "Paste this configuration into your MCP-compatible AI client to enable procedural audio synthesis tools.",
      tabJsonConfig: "MCP Client JSON",
      tabCurlTest: "cURL JSON-RPC",
      toolsTitle: "Exposed MCP Tools",
      colTool: "Tool",
      colParams: "Parameters",
      colDesc: "Description",
      testerTitle: "Live MCP Tool Tester (POST /mcp)",
      testerDesc: "Send a genuine JSON-RPC 2.0 tools/call request to /mcp using your active mixer layers to verify server-side 48kHz WAV generation.",
      renderLengthLabel: "Test WAV Length",
      runTestBtn: "Generate Audio via MCP",
      runningTest: "Synthesizing via MCP...",
      jsonRpcResponse: "JSON-RPC 2.0 Response",
      rendersTitle: "AI / MCP Generated Audio Feed",
      rendersSubtitle: "Any procedural audio synthesized by external AI agents or the MCP tester appears here automatically for playback, WAV download, or loading into the live mixer.",
      refreshBtn: "Refresh",
      emptyRenders: "No MCP-generated audio yet. Click the test button above or call generate_audio from an AI client to create your first soundscape.",
      loadInMixer: "Load in Mixer",
      downloadWav: "Download WAV",
      deleteRender: "Delete",
    },
    settingsView: {
      title: "AI Provider & Model Settings",
      subtitle: "Configure OpenAI-compatible API providers (OpenAI, OpenRouter, Groq, DeepSeek, Together, Mistral, or custom HTTPS endpoints) alongside built-in Google Gemini for YouTube SEO and prompt generation.",
      defaultsTitle: "Default Provider & Gemini Model",
      defaultsDesc: "Choose the default AI provider and model pre-selected across the studio.",
      activeProviderLabel: "Default Provider",
      providerGemini: "Google Gemini",
      providerOpenAiCompat: "OpenAI-Compatible API",
      geminiModelLabel: "Default Gemini Model",
      geminiAutoNote: "Google Gemini is configured automatically via the server environment.",
      addEditTitle: "Add / Edit OpenAI-Compatible Provider",
      addEditDesc: "Add any local (Ollama, LM Studio, vLLM) or remote HTTP/HTTPS OpenAI-compatible endpoint directly from this screen, discover models, and verify connectivity.",
      quickPresetLabel: "Quick Provider Preset",
      profileNameLabel: "Provider Name",
      profileNamePlaceholder: "e.g. Ollama (Local) or OpenRouter",
      baseUrlLabel: "Base URL (HTTP / HTTPS)",
      apiKeyLabel: "API Key (Optional)",
      apiKeyPlaceholder: "Leave blank for local models (sk-...)",
      apiKeyKeepHint: "Leave blank while editing to keep the existing key.",
      defaultModelLabel: "Default Model ID",
      defaultModelPlaceholder: "e.g. llama3.2, qwen2.5:7b, or gpt-4o-mini",
      fetchModelsBtn: "Fetch Models (/models)",
      fetchingModels: "Fetching models...",
      testBtn: "Test Connection",
      testingBtn: "Testing...",
      saveProfileBtn: "Save Provider",
      savingProfile: "Saving...",
      resetFormBtn: "New Form",
      savedProfilesTitle: "Saved OpenAI-Compatible Providers",
      noProfiles: "No OpenAI-compatible providers saved yet. Pick Ollama, LM Studio, or any remote preset above to configure one.",
      setDefault: "Set Default",
      defaultActive: "Default",
      edit: "Edit",
      delete: "Delete",
      modelsCount: "models",
      keySaved: "Saved in browser",
      noKey: "No key (Local)",
      clearKeyBtn: "Clear key",
      clearAllBtn: "Clear All",
      securityNote: "Privacy: All OpenAI-compatible provider configs and API keys are stored strictly in your own browser (localStorage)—never retained in shared server memory, never visible to other visitors, and preserved across restarts or redeploys. Requests are forwarded ephemerally through a stateless server proxy to avoid CORS issues.",
    },
    toast: {
      recipeSaved: "Sound recipe saved locally.",
      recipeDeleted: "Saved recipe deleted.",
      recipeImported: "Recipe imported from JSON.",
      importFailed: "Invalid recipe JSON file.",
      wavExported: "48kHz Stereo WAV file downloaded.",
      coverDownloaded: "1280×720 PNG cover downloaded.",
      scriptDownloaded: "FFmpeg script downloaded.",
      copiedClipboard: "Copied to clipboard.",
      timerCompleted: "Timer complete — audio faded out smoothly.",
      mcpRenderReady: "48kHz Stereo WAV synthesized via MCP.",
      mcpLoadedToMixer: "MCP audio recipe loaded into mixer.",
      providerSaved: "OpenAI-compatible provider saved.",
      providerDeleted: "Provider profile deleted.",
      defaultsUpdated: "Default AI provider updated.",
    },
  },
};
