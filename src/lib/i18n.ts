export type Locale = "en" | "tr" | "de";

export type LocalizedText = {
  en: string;
  tr: string;
  de: string;
};

export const DEFAULT_LOCALE: Locale = "en";

export const LOCALES: { code: Locale; label: string; name: string }[] = [
  { code: "en", label: "EN", name: "English" },
  { code: "tr", label: "TR", name: "Türkçe" },
  { code: "de", label: "DE", name: "Deutsch" },
];

export function isLocale(value: unknown): value is Locale {
  return value === "en" || value === "tr" || value === "de";
}

export function pickLocalized(text: LocalizedText | string | undefined, locale: Locale): string {
  if (!text) return "";
  if (typeof text === "string") return text;
  return text[locale]?.trim() || text.en?.trim() || text.tr?.trim() || text.de?.trim() || "";
}

export type SiteMessages = {
  nav: {
    home: string;
    projects: string;
    tools: string;
    links: string;
    mainAria: string;
    toggleDarkMode: string;
    languageAria: string;
    more: string;
  };
  home: {
    currentlyWorkingOn: string;
    sections: {
      projectsTitle: string;
      projectsDesc: string;
      toolsTitle: string;
      toolsDesc: string;
      linksTitle: string;
      linksDesc: string;
    };
  };
  projects: {
    title: string;
    techStackAria: string;
    liveDemo: string;
    repository: string;
    empty: string;
  };
  tools: {
    title: string;
    subtitle: string;
    backToTools: string;
    openExternal: string;
    empty: string;
    loadingPdfTools: string;
    embedOpenNewTab: string;
  };
  links: {
    title: string;
  };
  notFound: {
    title: string;
    description: string;
    goBack: string;
    backToTools: string;
    backToHome: string;
  };
  counter: {
    title: string;
    label: string;
    placeholder: string;
    words: string;
    characters: string;
    minutesToRead: string;
    clear: string;
  };
  admin: {
    title: string;
    subtitle: string;
    loginTitle: string;
    loginSubtitle: string;
    passwordLabel: string;
    passwordPlaceholder: string;
    loginButton: string;
    loggingIn: string;
    logoutButton: string;
    checkingSession: string;
    twoFactorTitle: string;
    twoFactorSubtitle: string;
    twoFactorCodeLabel: string;
    twoFactorVerifyButton: string;
    twoFactorVerifying: string;
    twoFactorBack: string;
    tabProjects: string;
    tabTools: string;
    tabSite: string;
    tabAnalytics: string;
    tabSecurity: string;
    saveAll: string;
    saving: string;
    unsavedChanges: string;
    undo: string;
    redo: string;
    discard: string;
    discardedNotice: string;
    itemDeleted: string;
    savedMessageGithub: string;
    savedMessageLocal: string;
    addProject: string;
    addTool: string;
    addLink: string;
    delete: string;
    moveUp: string;
    moveDown: string;
    titleLabel: string;
    descriptionLabel: string;
    tagsLabel: string;
    tagsHint: string;
    demoUrlLabel: string;
    repoUrlLabel: string;
    slugLabel: string;
    slugHint: string;
    toolKindLabel: string;
    toolKindBuiltin: string;
    toolKindExternal: string;
    toolKindEmbed: string;
    toolUrlLabel: string;
    toolHiddenLabel: string;
    siteNameLabel: string;
    siteUrlLabel: string;
    siteIntroLabel: string;
    siteCurrentlyLabel: string;
    siteDescLabel: string;
    linksSectionTitle: string;
    linkLabel: string;
    linkHandle: string;
    linkHref: string;
    linkIcon: string;
    storageGithub: string;
    storageLocal: string;
    noProjects: string;
    noTools: string;
    builtinNote: string;
  };
  assistant: {
    buttonLabel: string;
    openAria: string;
    closeAria: string;
    resetAria: string;
    title: string;
    subtitle: string;
    placeholder: string;
    sendAria: string;
    autoOpenLabel: string;
    autoOpenTitleOn: string;
    autoOpenTitleOff: string;
    redirectingIn: (title: string, seconds: number) => string;
    openNow: string;
    cancel: string;
    welcome: string;
  };
  confirm: {
    areYouSure: string;
    deleteButton: string;
    cancelButton: string;
    deleteItemMessage: (label: string) => string;
    discardTitle: string;
    discardMessage: string;
    discardButton: string;
    clearCompletedTitle: string;
    clearCompletedMessage: string;
    clearButton: string;
  };
};

export const siteMessages: Record<Locale, SiteMessages> = {
  en: {
    nav: {
      home: "Home",
      projects: "Projects",
      tools: "Tools",
      links: "Links",
      mainAria: "Main navigation",
      toggleDarkMode: "Toggle dark mode",
      languageAria: "Language selector",
      more: "More...",
    },
    home: {
      currentlyWorkingOn: "Currently working on:",
      sections: {
        projectsTitle: "Projects",
        projectsDesc: "Things I have made",
        toolsTitle: "Tools",
        toolsDesc: "Small experiments you can use",
        linksTitle: "Links",
        linksDesc: "Where to find me",
      },
    },
    projects: {
      title: "Projects",
      techStackAria: "Tech stack",
      liveDemo: "Live demo",
      repository: "Repository",
      empty: "No projects added yet.",
    },
    tools: {
      title: "Tools",
      subtitle: "A playground for small experiments.",
      backToTools: "Tools",
      openExternal: "External",
      empty: "No tools added yet.",
      loadingPdfTools: "Loading PDF tools...",
      embedOpenNewTab: "Open in new tab",
    },
    links: {
      title: "Links",
    },
    notFound: {
      title: "Page not found",
      description: "This page doesn't exist yet or may have been moved.",
      goBack: "Go back",
      backToTools: "Tools",
      backToHome: "Home",
    },
    counter: {
      title: "Text counter",
      label: "Your text",
      placeholder: "Type or paste here",
      words: "Words",
      characters: "Characters",
      minutesToRead: "Minutes to read",
      clear: "Clear text",
    },
    admin: {
      title: "Admin Panel",
      subtitle: "Manage your projects, tools, and site info in EN / TR / DE.",
      loginTitle: "Admin Sign In",
      loginSubtitle: "Enter your admin password to edit site content.",
      passwordLabel: "Password",
      passwordPlaceholder: "Enter admin password",
      loginButton: "Sign In",
      loggingIn: "Signing in...",
      logoutButton: "Sign Out",
      checkingSession: "Checking session...",
      twoFactorTitle: "2-Step Verification",
      twoFactorSubtitle: "Enter the 6-digit code from Google Authenticator.",
      twoFactorCodeLabel: "6-digit code",
      twoFactorVerifyButton: "Verify & Sign In",
      twoFactorVerifying: "Verifying...",
      twoFactorBack: "Back to password",
      tabProjects: "Projects",
      tabTools: "Tools",
      tabSite: "Site & Links",
      tabAnalytics: "Analytics",
      tabSecurity: "Security",
      saveAll: "Save & Publish",
      saving: "Saving...",
      unsavedChanges: "Unsaved changes",
      undo: "Undo",
      redo: "Redo",
      discard: "Discard",
      discardedNotice: "Reverted to last saved version.",
      itemDeleted: "Removed:",
      savedMessageGithub: "Committed to GitHub! Your deployment will update automatically.",
      savedMessageLocal: "Saved to local src/data/content.json.",
      addProject: "Add Project",
      addTool: "Add Tool",
      addLink: "Add Link",
      delete: "Delete",
      moveUp: "Move up",
      moveDown: "Move down",
      titleLabel: "Title",
      descriptionLabel: "Description",
      tagsLabel: "Tags",
      tagsHint: "Comma-separated (e.g. Next.js, TypeScript, Tailwind)",
      demoUrlLabel: "Demo URL (optional)",
      repoUrlLabel: "Repository URL (optional)",
      slugLabel: "Slug (URL path)",
      slugHint: "Lowercase letters, numbers, and hyphens (e.g. json-formatter)",
      toolKindLabel: "Tool Type",
      toolKindBuiltin: "Built-in page (/tools/<slug>)",
      toolKindExternal: "External link (opens URL)",
      toolKindEmbed: "Embedded app (iframe at /tools/<slug>)",
      toolUrlLabel: "Target URL (for External or Embed)",
      toolHiddenLabel: "Hidden from /tools list",
      siteNameLabel: "Site Name",
      siteUrlLabel: "Site Domain URL",
      siteIntroLabel: "Intro",
      siteCurrentlyLabel: "Currently Working On",
      siteDescLabel: "SEO Description",
      linksSectionTitle: "Social & Contact Links",
      linkLabel: "Label",
      linkHandle: "Handle",
      linkHref: "URL / mailto:",
      linkIcon: "Icon",
      storageGithub: "Storage: GitHub API (auto-commit to repository)",
      storageLocal: "Storage: Local file (dev mode — set GITHUB_TOKEN for live deploys)",
      noProjects: "No projects yet. Click 'Add Project' to create one.",
      noTools: "No tools yet. Click 'Add Tool' to create one.",
      builtinNote: "Built-in tools correspond to a code folder under src/app/tools/<slug>. Use External or Embed to publish new tools directly from here.",
    },
    assistant: {
      buttonLabel: "Assistant",
      openAria: "Open site assistant",
      closeAria: "Close assistant",
      resetAria: "Clear conversation",
      title: "Site Assistant",
      subtitle: "Ask for a tool or page",
      placeholder: "Type what you're looking for...",
      sendAria: "Send message",
      autoOpenLabel: "Auto-open",
      autoOpenTitleOn: "Auto-open matched tool is ON (click to disable)",
      autoOpenTitleOff: "Auto-open matched tool is OFF (click to enable)",
      redirectingIn: (title, seconds) => `Opening ${title} in ${seconds}s...`,
      openNow: "Open now",
      cancel: "Cancel",
      welcome: "Tell me what you're looking for — I'll point you to the right tool, project, or page.",
    },
    confirm: {
      areYouSure: "Are you sure?",
      deleteButton: "Delete",
      cancelButton: "Cancel",
      deleteItemMessage: (label) => `"${label}" will be deleted. Do you want to continue?`,
      discardTitle: "Discard unsaved changes?",
      discardMessage: "All unsaved edits will be reverted to the last saved version.",
      discardButton: "Discard",
      clearCompletedTitle: "Clear completed items?",
      clearCompletedMessage: "All checked items will be removed from the shopping list.",
      clearButton: "Clear",
    },
  },
  tr: {
    nav: {
      home: "Ana Sayfa",
      projects: "Projeler",
      tools: "Araçlar",
      links: "Bağlantılar",
      mainAria: "Ana menü",
      toggleDarkMode: "Karanlık modu değiştir",
      languageAria: "Dil seçimi",
      more: "Daha fazla...",
    },
    home: {
      currentlyWorkingOn: "Şu an üzerinde çalışıyorum:",
      sections: {
        projectsTitle: "Projeler",
        projectsDesc: "Yaptığım çalışmalar",
        toolsTitle: "Araçlar",
        toolsDesc: "Kullanabileceğin küçük deneyler",
        linksTitle: "Bağlantılar",
        linksDesc: "Bana ulaşabileceğin yerler",
      },
    },
    projects: {
      title: "Projeler",
      techStackAria: "Teknolojiler",
      liveDemo: "Canlı demo",
      repository: "Kaynak kod",
      empty: "Henüz proje eklenmedi.",
    },
    tools: {
      title: "Araçlar",
      subtitle: "Küçük web araçları ve deneyler için oyun alanı.",
      backToTools: "Araçlar",
      openExternal: "Dış bağlantı",
      empty: "Henüz araç eklenmedi.",
      loadingPdfTools: "PDF araçları yükleniyor...",
      embedOpenNewTab: "Yeni sekmede aç",
    },
    links: {
      title: "Bağlantılar",
    },
    notFound: {
      title: "Sayfa bulunamadı",
      description: "Bu sayfa henüz oluşturulmamış veya taşınmış olabilir.",
      goBack: "Geri dön",
      backToTools: "Araçlar",
      backToHome: "Ana Sayfa",
    },
    counter: {
      title: "Metin sayacı",
      label: "Metniniz",
      placeholder: "Buraya yazın veya yapıştırın",
      words: "Kelime",
      characters: "Karakter",
      minutesToRead: "Okuma süresi (dk)",
      clear: "Metni temizle",
    },
    admin: {
      title: "Yönetim Paneli",
      subtitle: "Projelerini, araçlarını ve site bilgilerini EN / TR / DE olarak düzenle.",
      loginTitle: "Yönetici Girişi",
      loginSubtitle: "Site içeriğini düzenlemek için yönetici şifreni gir.",
      passwordLabel: "Şifre",
      passwordPlaceholder: "Yönetici şifresini gir",
      loginButton: "Giriş Yap",
      loggingIn: "Giriş yapılıyor...",
      logoutButton: "Çıkış Yap",
      checkingSession: "Oturum kontrol ediliyor...",
      twoFactorTitle: "2 Aşamalı Doğrulama",
      twoFactorSubtitle: "Google Authenticator uygulamasındaki 6 haneli kodu gir.",
      twoFactorCodeLabel: "6 haneli doğrulama kodu",
      twoFactorVerifyButton: "Doğrula ve Giriş Yap",
      twoFactorVerifying: "Doğrulanıyor...",
      twoFactorBack: "Şifre ekranına dön",
      tabProjects: "Projeler",
      tabTools: "Araçlar",
      tabSite: "Site & Bağlantılar",
      tabAnalytics: "İstatistikler",
      tabSecurity: "Güvenlik",
      saveAll: "Kaydet ve Yayınla",
      saving: "Kaydediliyor...",
      unsavedChanges: "Kaydedilmemiş değişiklikler var",
      undo: "Geri Al",
      redo: "Yinele",
      discard: "Sıfırla",
      discardedNotice: "Son kaydedilen sürüme dönüldü.",
      itemDeleted: "Silindi:",
      savedMessageGithub: "GitHub'a commit edildi! Canlı site otomatik olarak güncellenecek.",
      savedMessageLocal: "Yerel src/data/content.json dosyasına kaydedildi.",
      addProject: "Proje Ekle",
      addTool: "Araç Ekle",
      addLink: "Bağlantı Ekle",
      delete: "Sil",
      moveUp: "Yukarı taşı",
      moveDown: "Aşağı taşı",
      titleLabel: "Başlık",
      descriptionLabel: "Açıklama",
      tagsLabel: "Etiketler",
      tagsHint: "Virgülle ayırın (örn. Next.js, TypeScript, Tailwind)",
      demoUrlLabel: "Demo URL (isteğe bağlı)",
      repoUrlLabel: "Repo URL (isteğe bağlı)",
      slugLabel: "Slug (URL yolu)",
      slugHint: "Küçük harf, rakam ve tire (örn. json-formatter)",
      toolKindLabel: "Araç Tipi",
      toolKindBuiltin: "Dahili sayfa (/tools/<slug>)",
      toolKindExternal: "Dış bağlantı (URL açar)",
      toolKindEmbed: "Gömülü araç (/tools/<slug> içinde iframe)",
      toolUrlLabel: "Hedef URL (Dış bağlantı veya Gömülü için)",
      toolHiddenLabel: "/tools listesinde gizle",
      siteNameLabel: "Site Adı",
      siteUrlLabel: "Site Alan Adı (URL)",
      siteIntroLabel: "Giriş Metni",
      siteCurrentlyLabel: "Şu An Üzerinde Çalışılan",
      siteDescLabel: "SEO Açıklaması",
      linksSectionTitle: "Sosyal & İletişim Bağlantıları",
      linkLabel: "Etiket",
      linkHandle: "Kullanıcı adı",
      linkHref: "URL / mailto:",
      linkIcon: "Simge",
      storageGithub: "Kayıt yeri: GitHub API (repoya otomatik commit)",
      storageLocal: "Kayıt yeri: Yerel dosya (geliştirme modu — canlıda GITHUB_TOKEN ekleyin)",
      noProjects: "Henüz proje yok. Eklemek için 'Proje Ekle' butonuna tıkla.",
      noTools: "Henüz araç yok. Eklemek için 'Araç Ekle' butonuna tıkla.",
      builtinNote: "Dahili araçlar src/app/tools/<slug> klasöründeki kodla eşleşir. Kod yazmadan yeni araç eklemek için Dış bağlantı veya Gömülü tipini kullanabilirsin.",
    },
    assistant: {
      buttonLabel: "Asistan",
      openAria: "Site asistanını aç",
      closeAria: "Asistanı kapat",
      resetAria: "Sohbeti temizle",
      title: "Site Asistanı",
      subtitle: "Ne yapmak istediğini yaz",
      placeholder: "Ne aradığını veya yapmak istediğini yaz...",
      sendAria: "Mesaj gönder",
      autoOpenLabel: "Otomatik",
      autoOpenTitleOn: "Eşleşen aracı otomatik açma AÇIK (kapatmak için tıkla)",
      autoOpenTitleOff: "Eşleşen aracı otomatik açma KAPALI (açmak için tıkla)",
      redirectingIn: (title, seconds) => `${title} açılıyor (${seconds} sn)...`,
      openNow: "Hemen aç",
      cancel: "İptal",
      welcome: "Ne yapmak istediğini veya ne aradığını yaz — seni ilgili araca ya da sayfaya yönlendireyim.",
    },
    confirm: {
      areYouSure: "Emin misiniz?",
      deleteButton: "Sil",
      cancelButton: "Vazgeç",
      deleteItemMessage: (label) => `"${label}" silinecek. Devam etmek istiyor musunuz?`,
      discardTitle: "Değişiklikler sıfırlansın mı?",
      discardMessage: "Kaydedilmemiş tüm değişiklikler son kaydedilen sürüme geri alınacak.",
      discardButton: "Sıfırla",
      clearCompletedTitle: "Alınan ürünler temizlensin mi?",
      clearCompletedMessage: "İşaretli tüm ürünler alışveriş listesinden silinecek.",
      clearButton: "Temizle",
    },
  },
  de: {
    nav: {
      home: "Start",
      projects: "Projekte",
      tools: "Werkzeuge",
      links: "Links",
      mainAria: "Hauptnavigation",
      toggleDarkMode: "Dunkelmodus umschalten",
      languageAria: "Sprachauswahl",
      more: "Mehr...",
    },
    home: {
      currentlyWorkingOn: "Derzeit arbeite ich an:",
      sections: {
        projectsTitle: "Projekte",
        projectsDesc: "Dinge, die ich gebaut habe",
        toolsTitle: "Werkzeuge",
        toolsDesc: "Kleine Experimente zum Ausprobieren",
        linksTitle: "Links",
        linksDesc: "Wo du mich findest",
      },
    },
    projects: {
      title: "Projekte",
      techStackAria: "Technologien",
      liveDemo: "Live-Demo",
      repository: "Repository",
      empty: "Noch keine Projekte hinzugefügt.",
    },
    tools: {
      title: "Werkzeuge",
      subtitle: "Ein Spielplatz für kleine Web-Experimente.",
      backToTools: "Werkzeuge",
      openExternal: "Extern",
      empty: "Noch keine Werkzeuge hinzugefügt.",
      loadingPdfTools: "PDF-Werkzeuge werden geladen...",
      embedOpenNewTab: "In neuem Tab öffnen",
    },
    links: {
      title: "Links",
    },
    notFound: {
      title: "Seite nicht gefunden",
      description: "Diese Seite existiert noch nicht oder wurde verschoben.",
      goBack: "Zurück",
      backToTools: "Werkzeuge",
      backToHome: "Start",
    },
    counter: {
      title: "Textzähler",
      label: "Dein Text",
      placeholder: "Hier eingeben oder einfügen",
      words: "Wörter",
      characters: "Zeichen",
      minutesToRead: "Lesezeit (Min.)",
      clear: "Text löschen",
    },
    admin: {
      title: "Admin-Bereich",
      subtitle: "Verwalte Projekte, Werkzeuge und Website-Infos auf EN / TR / DE.",
      loginTitle: "Admin-Anmeldung",
      loginSubtitle: "Gib dein Admin-Passwort ein, um Inhalte zu bearbeiten.",
      passwordLabel: "Passwort",
      passwordPlaceholder: "Admin-Passwort eingeben",
      loginButton: "Anmelden",
      loggingIn: "Anmeldung läuft...",
      logoutButton: "Abmelden",
      checkingSession: "Sitzung wird geprüft...",
      twoFactorTitle: "Zweistufige Bestätigung",
      twoFactorSubtitle: "Gib den 6-stelligen Code aus Google Authenticator ein.",
      twoFactorCodeLabel: "6-stelliger Code",
      twoFactorVerifyButton: "Bestätigen & Anmelden",
      twoFactorVerifying: "Wird geprüft...",
      twoFactorBack: "Zurück zum Passwort",
      tabProjects: "Projekte",
      tabTools: "Werkzeuge",
      tabSite: "Website & Links",
      tabAnalytics: "Statistiken",
      tabSecurity: "Sicherheit",
      saveAll: "Speichern & Veröffentlichen",
      saving: "Wird gespeichert...",
      unsavedChanges: "Ungespeicherte Änderungen",
      undo: "Rückgängig",
      redo: "Wiederholen",
      discard: "Verwerfen",
      discardedNotice: "Auf die zuletzt gespeicherte Version zurückgesetzt.",
      itemDeleted: "Entfernt:",
      savedMessageGithub: "Auf GitHub committet! Deine Live-Seite wird automatisch aktualisiert.",
      savedMessageLocal: "In lokaler src/data/content.json gespeichert.",
      addProject: "Projekt hinzufügen",
      addTool: "Werkzeug hinzufügen",
      addLink: "Link hinzufügen",
      delete: "Löschen",
      moveUp: "Nach oben",
      moveDown: "Nach unten",
      titleLabel: "Titel",
      descriptionLabel: "Beschreibung",
      tagsLabel: "Tags",
      tagsHint: "Kommagetrennt (z. B. Next.js, TypeScript, Tailwind)",
      demoUrlLabel: "Demo-URL (optional)",
      repoUrlLabel: "Repository-URL (optional)",
      slugLabel: "Slug (URL-Pfad)",
      slugHint: "Kleinbuchstaben, Zahlen und Bindestriche (z. B. json-formatter)",
      toolKindLabel: "Werkzeugtyp",
      toolKindBuiltin: "Eingebaute Seite (/tools/<slug>)",
      toolKindExternal: "Externer Link (öffnet URL)",
      toolKindEmbed: "Eingebettete App (iframe unter /tools/<slug>)",
      toolUrlLabel: "Ziel-URL (für Extern oder Eingebettet)",
      toolHiddenLabel: "In der /tools-Liste ausblenden",
      siteNameLabel: "Website-Name",
      siteUrlLabel: "Website-Domain-URL",
      siteIntroLabel: "Einleitung",
      siteCurrentlyLabel: "Aktuelles Projekt",
      siteDescLabel: "SEO-Beschreibung",
      linksSectionTitle: "Soziale & Kontakt-Links",
      linkLabel: "Bezeichnung",
      linkHandle: "Handle",
      linkHref: "URL / mailto:",
      linkIcon: "Symbol",
      storageGithub: "Speicher: GitHub API (automatischer Commit ins Repository)",
      storageLocal: "Speicher: Lokale Datei (Entwicklungsmodus — GITHUB_TOKEN für Live-Deploy setzen)",
      noProjects: "Noch keine Projekte. Klicke auf 'Projekt hinzufügen'.",
      noTools: "Noch keine Werkzeuge. Klicke auf 'Werkzeug hinzufügen'.",
      builtinNote: "Eingebaute Werkzeuge entsprechen einem Ordner unter src/app/tools/<slug>. Nutze Extern oder Eingebettet, um neue Tools direkt hier zu veröffentlichen.",
    },
    assistant: {
      buttonLabel: "Assistent",
      openAria: "Website-Assistent öffnen",
      closeAria: "Assistent schließen",
      resetAria: "Verlauf leeren",
      title: "Website-Assistent",
      subtitle: "Sag mir, was du suchst",
      placeholder: "Schreib, wonach du suchst...",
      sendAria: "Nachricht senden",
      autoOpenLabel: "Auto",
      autoOpenTitleOn: "Automatisches Öffnen ist AN (klicken zum Deaktivieren)",
      autoOpenTitleOff: "Automatisches Öffnen ist AUS (klicken zum Aktivieren)",
      redirectingIn: (title, seconds) => `${title} wird in ${seconds}s geöffnet...`,
      openNow: "Jetzt öffnen",
      cancel: "Abbrechen",
      welcome: "Sag mir einfach, wonach du suchst — ich führe dich zum passenden Werkzeug oder zur richtigen Seite.",
    },
    confirm: {
      areYouSure: "Bist du sicher?",
      deleteButton: "Löschen",
      cancelButton: "Abbrechen",
      deleteItemMessage: (label) => `"${label}" wird gelöscht. Möchtest du fortfahren?`,
      discardTitle: "Änderungen verwerfen?",
      discardMessage: "Alle ungespeicherten Änderungen werden auf die zuletzt gespeicherte Version zurückgesetzt.",
      discardButton: "Verwerfen",
      clearCompletedTitle: "Erledigte Einträge entfernen?",
      clearCompletedMessage: "Alle abgehakten Einträge werden aus der Einkaufsliste gelöscht.",
      clearButton: "Leeren",
    },
  },
};
