import { useCallback, useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  CalendarCheck2,
  Flame,
  Home,
  Moon,
  Search,
  Sun,
  User,
} from 'lucide-react';
import {
  ActiveTab,
  AppSettings,
  BookmarkEntry,
  ChapterData,
  HighlightColor,
  HighlightEntry,
  HistoryEntry,
  LastReadPosition,
  NoteEntry,
  OfflinePackMeta,
  PlanProgress,
  ReadingStats,
  TranslationId,
  UILang,
} from './types/bible';
import {
  computeUpdatedStats,
  exportUserBackup,
  importUserBackup,
  loadBookmarks,
  loadHighlights,
  loadHistory,
  loadLastRead,
  loadNotes,
  loadPlanProgress,
  loadRecentSearches,
  loadSettings,
  loadStats,
  saveBookmarks,
  saveHighlights,
  saveHistory,
  saveLastRead,
  saveNotes,
  savePlanProgress,
  saveRecentSearches,
  saveSettings,
  saveStats,
} from './services/storage';
import {
  clearChapterCache,
  deleteOfflinePack,
  downloadOfflinePack,
  ensureBundledOfflinePack,
  fetchChapter,
  getAllOfflinePackMetas,
  getCachedChapterCount,
  prefetchChapter,
} from './services/bibleApi';
import { getBookById, getNextChapter, getPrevChapter } from './data/books';
import { TRANSLATION_MAP } from './data/translations';
import { HomeView } from './components/HomeView';
import { ReaderView } from './components/ReaderView';
import { PlansView } from './components/PlansView';
import { SearchView } from './components/SearchView';
import { YouView } from './components/YouView';
import { BookChapterPicker } from './components/BookChapterPicker';
import { VersionPicker } from './components/VersionPicker';
import { AppearanceSheet } from './components/AppearanceSheet';
import { VerseCardModal } from './components/VerseCardModal';
import { NoteEditorModal } from './components/NoteEditorModal';
import { CompareVerseModal } from './components/CompareVerseModal';
import { VerseAIModal } from './components/VerseAIModal';
import { AudioPlayerBar } from './components/AudioPlayerBar';
import { clearAICache, getCachedAICount } from './services/aiService';
import { formatRef, getTranslationDisplayName, UI_COPY } from './services/i18n';

const NAV_ITEMS: { id: ActiveTab; label: string; icon: typeof Home }[] = [
  { id: 'home', label: 'होम', icon: Home },
  { id: 'read', label: 'बाइबल', icon: BookOpen },
  { id: 'plans', label: 'योजनाएं', icon: CalendarCheck2 },
  { id: 'search', label: 'खोजें', icon: Search },
  { id: 'you', label: 'आप', icon: User },
];

type ModalKind =
  | 'book'
  | 'version'
  | 'compareVersion'
  | 'appearance'
  | 'verseCard'
  | 'note'
  | 'compareVerse'
  | 'ai';

interface NavState {
  __vachan: 1;
  tab: ActiveTab;
  bookId: string;
  chapter: number;
  verse?: number;
  planId: string | null;
  modal?: ModalKind | null;
  overlayId?: string | null;
}

function buildHash(s: Pick<NavState, 'tab' | 'bookId' | 'chapter' | 'verse' | 'planId'>): string {
  if (s.tab === 'read') {
    return s.verse ? `#read/${s.bookId}/${s.chapter}/${s.verse}` : `#read/${s.bookId}/${s.chapter}`;
  }
  if (s.tab === 'plans') {
    return s.planId ? `#plans/${s.planId}` : '#plans';
  }
  return `#${s.tab}`;
}

function parseInitialHash(fallbackBookId: string, fallbackChapter: number): NavState {
  const raw = (typeof window !== 'undefined' ? window.location.hash : '').replace(/^#/, '').trim();
  const base: NavState = {
    __vachan: 1,
    tab: 'home',
    bookId: fallbackBookId,
    chapter: fallbackChapter,
    verse: undefined,
    planId: null,
    modal: null,
    overlayId: null,
  };
  if (!raw || raw === 'home') return base;
  const parts = raw.split('/').filter(Boolean);
  if (parts[0] === 'read') {
    const bId = parts[1] && getBookById(parts[1]) ? parts[1] : fallbackBookId;
    const book = getBookById(bId);
    const chRaw = Number(parts[2] || fallbackChapter);
    const ch = Number.isFinite(chRaw) && chRaw >= 1 && (!book || chRaw <= book.chapters) ? chRaw : 1;
    const vRaw = parts[3] ? Number(parts[3]) : undefined;
    const verse = vRaw && Number.isFinite(vRaw) && vRaw >= 1 ? vRaw : undefined;
    return { ...base, tab: 'read', bookId: bId, chapter: ch, verse };
  }
  if (parts[0] === 'plans') {
    return { ...base, tab: 'plans', planId: parts[1] || null };
  }
  if (parts[0] === 'search') return { ...base, tab: 'search' };
  if (parts[0] === 'you') return { ...base, tab: 'you' };
  return base;
}

export function App() {
  const initialLastRead = loadLastRead();
  const initialNavRef = useRef<NavState | null>(null);
  if (!initialNavRef.current) {
    initialNavRef.current = parseInitialHash(initialLastRead.bookId, initialLastRead.chapter);
  }
  const initialNav = initialNavRef.current;

  const [activeTab, setActiveTab] = useState<ActiveTab>(initialNav.tab);
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [highlights, setHighlights] = useState<Record<string, HighlightEntry>>(() => loadHighlights());
  const [bookmarks, setBookmarks] = useState<Record<string, BookmarkEntry>>(() => loadBookmarks());
  const [notes, setNotes] = useState<NoteEntry[]>(() => loadNotes());
  const [history, setHistory] = useState<HistoryEntry[]>(() => loadHistory());
  const [planProgress, setPlanProgress] = useState<Record<string, PlanProgress>>(() => loadPlanProgress());
  const [stats, setStats] = useState<ReadingStats>(() => {
    const initial = loadStats();
    const updated = computeUpdatedStats(initial);
    saveStats(updated);
    return updated;
  });
  const [lastRead, setLastRead] = useState<LastReadPosition>(initialLastRead);
  const [recentSearches, setRecentSearches] = useState<string[]>(() => loadRecentSearches());

  // Reader active state
  const [bookId, setBookId] = useState<string>(initialNav.bookId);
  const [chapterNum, setChapterNum] = useState<number>(initialNav.chapter);
  const [targetVerse, setTargetVerse] = useState<number | undefined>(initialNav.verse);
  const [chapterData, setChapterData] = useState<ChapterData | null>(null);
  const [compareData, setCompareData] = useState<ChapterData | null>(null);
  const [chapterLoading, setChapterLoading] = useState<boolean>(false);
  const [chapterError, setChapterError] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  // Plans active selection
  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(initialNav.planId);

  // Offline packs state
  const [offlineMetas, setOfflineMetas] = useState<Record<string, OfflinePackMeta>>({});
  const [cachedChapterCount, setCachedChapterCount] = useState<number>(0);
  const [downloadingId, setDownloadingId] = useState<TranslationId | null>(null);
  const [downloadProgress, setDownloadProgress] = useState<number>(0);
  const [downloadStatus, setDownloadStatus] = useState<string>('');
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const autoSeedStartedRef = useRef(false);

  // Modals & overlays
  const [showBookPicker, setShowBookPicker] = useState(false);
  const [versionPickerMode, setVersionPickerMode] = useState<'primary' | 'compare' | null>(null);
  const [showAppearance, setShowAppearance] = useState(false);
  const [audioOpen, setAudioOpen] = useState(false);
  const [verseCardState, setVerseCardState] = useState<{ text: string; reference: string } | null>(null);
  const [noteEditorState, setNoteEditorState] = useState<{
    bookId: string;
    chapter: number;
    verse: number;
    verseText: string;
    existing?: NoteEntry;
  } | null>(null);
  const [compareVerseState, setCompareVerseState] = useState<{
    bookId: string;
    chapter: number;
    verse: number;
    reference: string;
  } | null>(null);
  const [aiModalState, setAiModalState] = useState<{
    bookId: string;
    chapter: number;
    verse: string | number;
    reference: string;
    verseText: string;
  } | null>(null);
  const [aiCacheCount, setAiCacheCount] = useState<number>(() => getCachedAICount());

  // Cached modal payloads so Browser Forward restores opened sheets safely
  const lastVerseCardRef = useRef<{ text: string; reference: string } | null>(null);
  const lastNoteRef = useRef<{
    bookId: string;
    chapter: number;
    verse: number;
    verseText: string;
    existing?: NoteEntry;
  } | null>(null);
  const lastCompareVerseRef = useRef<{
    bookId: string;
    chapter: number;
    verse: number;
    reference: string;
  } | null>(null);
  const lastAIStateRef = useRef<{
    bookId: string;
    chapter: number;
    verse: string | number;
    reference: string;
    verseText: string;
  } | null>(null);
  const overlayClosersRef = useRef<Map<string, () => void>>(new Map());
  const activeOverlayRef = useRef<string | null>(null);

  // Toast
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimer = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToastMsg(null), 2400);
  }, []);

  // Build snapshot of current route state
  const getCurrentNav = useCallback(
    (): NavState => ({
      __vachan: 1,
      tab: activeTab,
      bookId,
      chapter: chapterNum,
      verse: targetVerse,
      planId: selectedPlanId,
      modal: null,
      overlayId: null,
    }),
    [activeTab, bookId, chapterNum, targetVerse, selectedPlanId]
  );

  const currentNavRef = useRef<NavState>(initialNav);
  useEffect(() => {
    currentNavRef.current = getCurrentNav();
  }, [getCurrentNav]);

  const closeAllModalsState = useCallback(() => {
    setShowBookPicker(false);
    setVersionPickerMode(null);
    setShowAppearance(false);
    setVerseCardState(null);
    setNoteEditorState(null);
    setCompareVerseState(null);
    setAiModalState(null);
    if (activeOverlayRef.current) {
      const fn = overlayClosersRef.current.get(activeOverlayRef.current);
      if (fn) fn();
      activeOverlayRef.current = null;
    }
  }, []);

  const pushRoute = useCallback(
    (patch: Partial<NavState>, replace = false) => {
      const next: NavState = {
        ...currentNavRef.current,
        ...patch,
        __vachan: 1,
        modal: null,
        overlayId: null,
      };
      const curHash = window.location.hash || '#home';
      const nextHash = buildHash(next);
      const curState = window.history.state as NavState | null;

      currentNavRef.current = next;
      if (replace) {
        window.history.replaceState(next, '', nextHash);
      } else if (
        curHash !== nextHash ||
        curState?.modal ||
        curState?.overlayId ||
        curState?.tab !== next.tab ||
        curState?.planId !== next.planId
      ) {
        window.history.pushState(next, '', nextHash);
      }
    },
    []
  );

  const openModal = useCallback((modal: ModalKind) => {
    const next: NavState = {
      ...currentNavRef.current,
      __vachan: 1,
      modal,
      overlayId: null,
    };
    window.history.pushState(next, '', buildHash(next));
  }, []);

  const closeModal = useCallback((modal: ModalKind, directClose: () => void) => {
    const st = window.history.state as NavState | null;
    if (st?.__vachan === 1 && st.modal === modal) {
      window.history.back();
    } else {
      directClose();
    }
  }, []);

  const handleOverlayOpen = useCallback((id: string, closeFn: () => void) => {
    overlayClosersRef.current.set(id, closeFn);
    activeOverlayRef.current = id;
    const next: NavState = {
      ...currentNavRef.current,
      __vachan: 1,
      modal: null,
      overlayId: id,
    };
    window.history.pushState(next, '', buildHash(next));
  }, []);

  const handleOverlayClose = useCallback((id: string) => {
    const st = window.history.state as NavState | null;
    activeOverlayRef.current = null;
    if (st?.__vachan === 1 && st.overlayId === id) {
      window.history.back();
    }
  }, []);

  // Initialize history base entry & listen to Android Back / Browser Back & Forward
  useEffect(() => {
    const st = window.history.state as NavState | null;
    if (!st || st.__vachan !== 1) {
      const start = currentNavRef.current;
      window.history.replaceState(start, '', buildHash(start));
    }

    const onPopState = (e: PopStateEvent) => {
      const state = e.state as NavState | null;
      const target =
        state && state.__vachan === 1
          ? state
          : parseInitialHash(currentNavRef.current.bookId, currentNavRef.current.chapter);

      // Update core route
      setActiveTab(target.tab);
      setBookId(target.bookId);
      setChapterNum(target.chapter);
      setTargetVerse(target.verse);
      setSelectedPlanId(target.planId);
      currentNavRef.current = { ...target, modal: null, overlayId: null };

      // Close any local overlays (topic / footnote) unless returning into one
      if (activeOverlayRef.current && activeOverlayRef.current !== target.overlayId) {
        const fn = overlayClosersRef.current.get(activeOverlayRef.current);
        if (fn) fn();
        activeOverlayRef.current = null;
      }

      // Sync modals with popped state (so Back closes modals AND Forward reopens them!)
      setShowBookPicker(target.modal === 'book');
      setVersionPickerMode(
        target.modal === 'version' ? 'primary' : target.modal === 'compareVersion' ? 'compare' : null
      );
      setShowAppearance(target.modal === 'appearance');
      setVerseCardState(target.modal === 'verseCard' ? lastVerseCardRef.current : null);
      setNoteEditorState(target.modal === 'note' ? lastNoteRef.current : null);
      setCompareVerseState(target.modal === 'compareVerse' ? lastCompareVerseRef.current : null);
      setAiModalState(target.modal === 'ai' ? lastAIStateRef.current : null);
    };

    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Apply theme & UI language to root element
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', settings.theme);
    document.documentElement.setAttribute('lang', settings.uiLang);
    saveSettings(settings);
  }, [settings]);

  const uiLang: UILang = settings.uiLang === 'hi' ? 'hi' : 'en';
  const copy = UI_COPY[uiLang];
  const copyRef = useRef(copy);
  copyRef.current = copy;

  const navItems: { id: ActiveTab; label: string; icon: typeof Home }[] = [
    { id: 'home', label: copy.navHome, icon: Home },
    { id: 'read', label: copy.navRead, icon: BookOpen },
    { id: 'plans', label: copy.navPlans, icon: CalendarCheck2 },
    { id: 'search', label: copy.navSearch, icon: Search },
    { id: 'you', label: copy.navYou, icon: User },
  ];

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const setUILang = useCallback(
    (lang: UILang) => {
      setSettings((prev) => ({ ...prev, uiLang: lang }));
      showToast(UI_COPY[lang].toastLangSwitched);
    },
    [showToast]
  );

  const toggleUILang = useCallback(() => {
    setSettings((prev) => {
      const next: UILang = prev.uiLang === 'en' ? 'hi' : 'en';
      showToast(UI_COPY[next].toastLangSwitched);
      return { ...prev, uiLang: next };
    });
  }, [showToast]);

  const toggleQuickTheme = useCallback(() => {
    setSettings((prev) => ({
      ...prev,
      theme: prev.theme === 'dark' || prev.theme === 'oled' ? 'light' : 'dark',
    }));
  }, []);

  // Load offline pack metadata
  const refreshOfflineStatus = useCallback(async () => {
    const metas = await getAllOfflinePackMetas();
    const map: Record<string, OfflinePackMeta> = {};
    for (const m of metas) map[m.translationId] = m;
    setOfflineMetas(map);
    const count = await getCachedChapterCount();
    setCachedChapterCount(count);
  }, []);

  useEffect(() => {
    void refreshOfflineStatus();
  }, [refreshOfflineStatus]);

  // Track online/offline connectivity status reactively
  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  // Automatically install (or upgrade v1 -> v2) the pre-bundled Hindi IRV offline pack in the background
  useEffect(() => {
    if (autoSeedStartedRef.current) return;
    autoSeedStartedRef.current = true;
    let cancelled = false;

    const timer = window.setTimeout(async () => {
      const existing = await getAllOfflinePackMetas();
      const irv = existing.find((m) => m.translationId === 'HINIRV');
      if (irv && irv.version === 2 && irv.chapterCount >= 1189) return;

      if (!cancelled) {
        setDownloadingId('HINIRV');
        setDownloadProgress(5);
        setDownloadStatus(copyRef.current.offlineSyncingDefault);
      }

      const meta = await ensureBundledOfflinePack((pct, status) => {
        if (!cancelled) {
          setDownloadProgress(pct);
          setDownloadStatus(status);
        }
      });

      if (!cancelled) {
        if (meta) {
          setOfflineMetas((prev) => ({ ...prev, HINIRV: meta }));
          showToast(copyRef.current.toastIRVAutoReady);
        }
        setDownloadingId(null);
        setDownloadProgress(0);
        setDownloadStatus('');
      }
    }, 600);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      autoSeedStartedRef.current = false;
    };
  }, [showToast]);

  // Fetch active chapter (and optional compare chapter)
  useEffect(() => {
    let cancelled = false;
    setChapterLoading(true);
    setChapterError(null);

    const mainPromise = fetchChapter(settings.translationId, bookId, chapterNum);
    const cmpPromise = settings.compareTranslationId
      ? fetchChapter(settings.compareTranslationId, bookId, chapterNum).catch(() => null)
      : Promise.resolve(null);

    Promise.all([mainPromise, cmpPromise])
      .then(([main, cmp]) => {
        if (cancelled) return;
        setChapterData(main);
        setCompareData(cmp);
        setChapterLoading(false);

        // Save last read & history
        const lr: LastReadPosition = { bookId, chapter: chapterNum };
        setLastRead(lr);
        saveLastRead(lr);

        setHistory((prev) => {
          const filtered = prev.filter((h) => !(h.bookId === bookId && h.chapter === chapterNum));
          const next: HistoryEntry[] = [
            { bookId, chapter: chapterNum, translationId: settings.translationId, timestamp: Date.now() },
            ...filtered,
          ].slice(0, 60);
          saveHistory(next);
          return next;
        });

        // Silently prefetch next & previous chapter for instant swipe/click feel
        const nextCh = getNextChapter(bookId, chapterNum);
        const prevCh = getPrevChapter(bookId, chapterNum);
        if (nextCh) void prefetchChapter(settings.translationId, nextCh.bookId, nextCh.chapter);
        if (prevCh) void prefetchChapter(settings.translationId, prevCh.bookId, prevCh.chapter);
        void getCachedChapterCount().then(setCachedChapterCount);
      })
      .catch(() => {
        if (cancelled) return;
        setChapterLoading(false);
        setChapterError(
          copyRef.current === UI_COPY.hi
            ? 'इंटरनेट कनेक्शन जाँचें या "ऑफ़लाइन व सेटिंग्स" से पूरी हिन्दी बाइबल एक बार डाउनलोड कर लें।'
            : 'Check your internet connection or download the offline Bible pack from Offline & Settings.'
        );
      });

    return () => {
      cancelled = true;
    };
  }, [settings.translationId, settings.compareTranslationId, bookId, chapterNum, reloadNonce]);

  const navigateTab = useCallback(
    (tab: ActiveTab, opts?: { planId?: string | null }) => {
      closeAllModalsState();
      const nextPlanId = opts && 'planId' in opts ? opts.planId ?? null : tab === 'plans' ? selectedPlanId : null;
      setActiveTab(tab);
      if (tab === 'plans' || (opts && 'planId' in opts)) {
        setSelectedPlanId(nextPlanId);
      }
      pushRoute({ tab, planId: tab === 'plans' ? nextPlanId : selectedPlanId });
    },
    [closeAllModalsState, pushRoute, selectedPlanId]
  );

  const selectPlan = useCallback(
    (planId: string | null) => {
      setSelectedPlanId(planId);
      setActiveTab('plans');
      pushRoute({ tab: 'plans', planId });
    },
    [pushRoute]
  );

  const openChapter = useCallback(
    (nextBookId: string, nextChapter: number, verse?: number, replaceHistory = false) => {
      closeAllModalsState();
      setBookId(nextBookId);
      setChapterNum(nextChapter);
      setTargetVerse(verse);
      setActiveTab('read');
      pushRoute(
        { tab: 'read', bookId: nextBookId, chapter: nextChapter, verse },
        replaceHistory
      );
    },
    [closeAllModalsState, pushRoute]
  );

  // Keyboard shortcuts on desktop
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === '/') {
        e.preventDefault();
        navigateTab('search');
      } else if (e.key === 'Escape') {
        const st = window.history.state as NavState | null;
        if (st?.modal || st?.overlayId) {
          window.history.back();
        } else {
          closeAllModalsState();
        }
      } else if (activeTab === 'read' && e.key === 'ArrowRight') {
        const n = getNextChapter(bookId, chapterNum);
        if (n) openChapter(n.bookId, n.chapter);
      } else if (activeTab === 'read' && e.key === 'ArrowLeft') {
        const p = getPrevChapter(bookId, chapterNum);
        if (p) openChapter(p.bookId, p.chapter);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeTab, bookId, chapterNum, openChapter, navigateTab, closeAllModalsState]);

  // Actions
  const handleToggleChapterRead = () => {
    const key = `${bookId}:${chapterNum}`;
    setStats((prev) => {
      const already = prev.chaptersRead.includes(key);
      const next = already
        ? { ...prev, chaptersRead: prev.chaptersRead.filter((x) => x !== key) }
        : computeUpdatedStats(prev, key);
      saveStats(next);
      showToast(already ? copyRef.current.toastChapterUnmarked : copyRef.current.toastChapterMarked);
      return next;
    });
  };

  const handleSetHighlight = (verses: { number: number; text: string }[], color: HighlightColor | null) => {
    setHighlights((prev) => {
      const next = { ...prev };
      for (const v of verses) {
        const key = `${bookId}:${chapterNum}:${v.number}`;
        if (!color) {
          delete next[key];
        } else {
          next[key] = {
            key,
            bookId,
            chapter: chapterNum,
            verse: v.number,
            color,
            translationId: settings.translationId,
            text: v.text,
            createdAt: Date.now(),
          };
        }
      }
      saveHighlights(next);
      return next;
    });
  };

  const handleToggleBookmark = (verse: number, text: string) => {
    const key = `${bookId}:${chapterNum}:${verse}`;
    setBookmarks((prev) => {
      const next = { ...prev };
      if (next[key]) {
        delete next[key];
        showToast(copyRef.current.toastBookmarkRemoved);
      } else {
        next[key] = {
          key,
          bookId,
          chapter: chapterNum,
          verse,
          translationId: settings.translationId,
          text,
          createdAt: Date.now(),
        };
        showToast(copyRef.current.toastBookmarkAdded);
      }
      saveBookmarks(next);
      return next;
    });
  };

  const handleSaveNote = (noteText: string, tags: string[]) => {
    if (!noteEditorState) return;
    const { bookId: bId, chapter: ch, verse: v, verseText, existing } = noteEditorState;
    const key = `${bId}:${ch}:${v}`;
    setNotes((prev) => {
      const now = Date.now();
      let next: NoteEntry[];
      if (existing) {
        next = prev.map((n) => (n.id === existing.id ? { ...n, note: noteText, tags, updatedAt: now } : n));
      } else {
        next = [
          {
            id: `note-${now}-${Math.random().toString(36).slice(2, 7)}`,
            key,
            bookId: bId,
            chapter: ch,
            verse: v,
            translationId: settings.translationId,
            verseText,
            note: noteText,
            tags,
            createdAt: now,
            updatedAt: now,
          },
          ...prev,
        ];
      }
      saveNotes(next);
      return next;
    });
    showToast(copyRef.current.toastNoteSaved);
  };

  const handleDeleteNote = (id: string) => {
    setNotes((prev) => {
      const next = prev.filter((n) => n.id !== id);
      saveNotes(next);
      return next;
    });
    showToast(copyRef.current.toastNoteDeleted);
  };

  const handleTogglePlanDay = (planId: string, day: number) => {
    setPlanProgress((prev) => {
      const existing = prev[planId] || { planId, startedAt: Date.now(), completedDays: [] };
      const isDone = existing.completedDays.includes(day);
      const completedDays = isDone
        ? existing.completedDays.filter((d) => d !== day)
        : [...existing.completedDays, day].sort((a, b) => a - b);
      const next = { ...prev, [planId]: { ...existing, completedDays } };
      savePlanProgress(next);
      if (!isDone) {
        setStats((s) => {
          const us = computeUpdatedStats(s);
          saveStats(us);
          return us;
        });
        showToast(copyRef.current.toastPlanDayDone(day));
      }
      return next;
    });
  };

  const handleDownloadPack = async (id: TranslationId) => {
    if (downloadingId) return;
    setDownloadingId(id);
    setDownloadProgress(0);
    setDownloadStatus(copyRef.current.offlineSyncingDefault);
    try {
      const meta = await downloadOfflinePack(id, (pct, status) => {
        setDownloadProgress(pct);
        setDownloadStatus(status);
      });
      setOfflineMetas((prev) => ({ ...prev, [id]: meta }));
      showToast(copyRef.current.toastPackReady(TRANSLATION_MAP[id].shortName));
    } catch {
      showToast(copyRef.current.toastPackFailed);
    } finally {
      setDownloadingId(null);
      setDownloadProgress(0);
      setDownloadStatus('');
    }
  };

  const handleDeletePack = async (id: TranslationId) => {
    await deleteOfflinePack(id);
    setOfflineMetas((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
    showToast(copyRef.current.toastPackDeleted);
  };

  const handleClearChapterCache = async () => {
    await clearChapterCache();
    setCachedChapterCount(0);
    showToast(copyRef.current.toastCacheCleared);
  };

  const handleExportBackup = () => {
    const json = exportUserBackup();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vachan-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(copyRef.current.toastBackupExported);
  };

  const handleImportBackup = async (file: File) => {
    const text = await file.text();
    const ok = importUserBackup(text);
    if (!ok) {
      showToast(copyRef.current.toastBackupInvalid);
      return;
    }
    setSettings(loadSettings());
    setHighlights(loadHighlights());
    setBookmarks(loadBookmarks());
    setNotes(loadNotes());
    setHistory(loadHistory());
    setPlanProgress(loadPlanProgress());
    setStats(loadStats());
    setLastRead(loadLastRead());
    showToast(copyRef.current.toastBackupRestored);
  };

  const handleAddRecentSearch = (q: string) => {
    setRecentSearches((prev) => {
      const next = [q, ...prev.filter((x) => x !== q)].slice(0, 10);
      saveRecentSearches(next);
      return next;
    });
  };

  const offlineIds = Object.keys(offlineMetas) as TranslationId[];
  const isChapterRead = stats.chaptersRead.includes(`${bookId}:${chapterNum}`);
  const activeTranslationMeta = TRANSLATION_MAP[settings.translationId];

  return (
    <div className="app-shell">
      {/* Desktop Left Navigation Rail */}
      <aside className="side-rail">
        <div className="rail-brand">
          <img src="/icon.svg" alt={copy.brandName} className="rail-logo" />
          <div>
            <div className="rail-brand-title">{copy.brandName}</div>
            <div className="rail-brand-sub">{copy.brandSub}</div>
          </div>
        </div>

        <nav className="rail-nav">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                className={`rail-nav-item ${active ? 'active' : ''}`}
                onClick={() => navigateTab(item.id)}
              >
                <Icon size={20} strokeWidth={active ? 2.4 : 1.9} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="rail-footer">
          <div className="rail-streak-card">
            <Flame size={18} color="var(--accent-gold)" fill="currentColor" />
            <div>
              <strong>
                {stats.streak} {stats.streak === 1 ? copy.dayWord : copy.daysWord}
              </strong>{' '}
              {uiLang === 'hi' ? 'की श्रृंखला' : 'streak'}
            </div>
          </div>
          <button className="rail-nav-item" onClick={toggleUILang}>
            <span style={{ fontWeight: 800, fontSize: 13, width: 18, textAlign: 'center' }}>
              {uiLang === 'en' ? 'अ' : 'EN'}
            </span>
            <span>{uiLang === 'en' ? 'हिन्दी UI' : 'English UI'}</span>
          </button>
          <button className="rail-nav-item" onClick={toggleQuickTheme}>
            {settings.theme === 'dark' || settings.theme === 'oled' ? <Sun size={18} /> : <Moon size={18} />}
            <span>{settings.theme === 'dark' || settings.theme === 'oled' ? copy.lightTheme : copy.darkTheme}</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className={`main-area ${audioOpen && chapterData ? 'has-audio' : ''}`}>
        {activeTab === 'home' && (
          <HomeView
            uiLang={uiLang}
            translationId={settings.translationId}
            stats={stats}
            lastRead={lastRead}
            planProgress={planProgress}
            highlights={highlights}
            theme={settings.theme}
            isOnline={isOnline}
            offlineMeta={offlineMetas[settings.translationId] || null}
            irvOfflineReady={!!offlineMetas.HINIRV && offlineMetas.HINIRV.version === 2}
            offlineSyncing={downloadingId === 'HINIRV'}
            offlineProgress={downloadProgress}
            offlineStatus={downloadStatus}
            onDownloadOffline={() => void handleDownloadPack(settings.translationId)}
            onToggleTheme={toggleQuickTheme}
            onToggleLang={toggleUILang}
            onOpenChapter={openChapter}
            onOpenPlan={(pid) => selectPlan(pid)}
            onGoToPlans={() => navigateTab('plans', { planId: null })}
            onGoToYou={() => navigateTab('you')}
            onOpenVerseCard={(text, reference) => {
              lastVerseCardRef.current = { text, reference };
              setVerseCardState({ text, reference });
              openModal('verseCard');
            }}
            onOpenAI={(bId, ch, v, text, reference) => {
              const payload = { bookId: bId, chapter: ch, verse: v, reference, verseText: text };
              lastAIStateRef.current = payload;
              setAiModalState(payload);
              openModal('ai');
            }}
            onOverlayOpen={handleOverlayOpen}
            onOverlayClose={handleOverlayClose}
            onToast={showToast}
          />
        )}

        {activeTab === 'read' && (
          <ReaderView
            chapter={chapterData}
            compareChapter={compareData}
            loading={chapterLoading}
            error={chapterError}
            bookId={bookId}
            chapterNum={chapterNum}
            targetVerse={targetVerse}
            settings={settings}
            highlights={highlights}
            bookmarks={bookmarks}
            notes={notes}
            isChapterRead={isChapterRead}
            audioOpen={audioOpen}
            onRetry={() => setReloadNonce((n) => n + 1)}
            onOpenBookPicker={() => {
              setShowBookPicker(true);
              openModal('book');
            }}
            onOpenVersionPicker={(mode) => {
              setVersionPickerMode(mode);
              openModal(mode === 'compare' ? 'compareVersion' : 'version');
            }}
            onOpenAppearance={() => {
              setShowAppearance(true);
              openModal('appearance');
            }}
            onToggleAudio={() => setAudioOpen((v) => !v)}
            onNavigate={(b, c) => openChapter(b, c)}
            onToggleChapterRead={handleToggleChapterRead}
            onSetHighlight={handleSetHighlight}
            onToggleBookmark={handleToggleBookmark}
            onOpenNoteEditor={(verse, text) => {
              const existing = notes.find((n) => n.key === `${bookId}:${chapterNum}:${verse}`);
              const payload = { bookId, chapter: chapterNum, verse, verseText: text, existing };
              lastNoteRef.current = payload;
              setNoteEditorState(payload);
              openModal('note');
            }}
            onOpenVerseCard={(text, reference) => {
              lastVerseCardRef.current = { text, reference };
              setVerseCardState({ text, reference });
              openModal('verseCard');
            }}
            onOpenCompareVerse={(verse, reference) => {
              const payload = { bookId, chapter: chapterNum, verse, reference };
              lastCompareVerseRef.current = payload;
              setCompareVerseState(payload);
              openModal('compareVerse');
            }}
            onOpenAI={(verse, text, reference) => {
              const payload = { bookId, chapter: chapterNum, verse, reference, verseText: text };
              lastAIStateRef.current = payload;
              setAiModalState(payload);
              openModal('ai');
            }}
            onOverlayOpen={handleOverlayOpen}
            onOverlayClose={handleOverlayClose}
            onToast={showToast}
          />
        )}

        {activeTab === 'plans' && (
          <PlansView
            uiLang={uiLang}
            selectedPlanId={selectedPlanId}
            planProgress={planProgress}
            onSelectPlan={selectPlan}
            onToggleDay={handleTogglePlanDay}
            onOpenChapter={(b, c) => openChapter(b, c)}
          />
        )}

        {activeTab === 'search' && (
          <SearchView
            uiLang={uiLang}
            translationId={settings.translationId}
            offlineMeta={offlineMetas[settings.translationId] || null}
            downloading={downloadingId === settings.translationId}
            downloadProgress={downloadProgress}
            downloadStatus={downloadStatus}
            recentSearches={recentSearches}
            onAddRecentSearch={handleAddRecentSearch}
            onDownloadPack={handleDownloadPack}
            onOpenChapter={openChapter}
          />
        )}

        {activeTab === 'you' && (
          <YouView
            settings={settings}
            stats={stats}
            highlights={highlights}
            bookmarks={bookmarks}
            notes={notes}
            history={history}
            offlineMetas={offlineMetas}
            downloadingId={downloadingId}
            downloadProgress={downloadProgress}
            downloadStatus={downloadStatus}
            cachedChapterCount={cachedChapterCount}
            aiCacheCount={aiCacheCount}
            onClearAICache={() => {
              clearAICache();
              setAiCacheCount(0);
              showToast(copy.toastAICacheCleared);
            }}
            onUpdateSettings={updateSettings}
            onSetUILang={setUILang}
            onOpenChapter={openChapter}
            onDeleteHighlight={(key) => {
              setHighlights((prev) => {
                const next = { ...prev };
                delete next[key];
                saveHighlights(next);
                return next;
              });
              showToast(copy.toastHighlightRemoved);
            }}
            onDeleteBookmark={(key) => {
              setBookmarks((prev) => {
                const next = { ...prev };
                delete next[key];
                saveBookmarks(next);
                return next;
              });
              showToast(copy.toastBookmarkRemoved);
            }}
            onDeleteNote={handleDeleteNote}
            onEditNote={(n) => {
              const payload = {
                bookId: n.bookId,
                chapter: n.chapter,
                verse: n.verse,
                verseText: n.verseText,
                existing: n,
              };
              lastNoteRef.current = payload;
              setNoteEditorState(payload);
              openModal('note');
            }}
            onDownloadPack={handleDownloadPack}
            onDeletePack={handleDeletePack}
            onClearChapterCache={handleClearChapterCache}
            onExportBackup={handleExportBackup}
            onImportBackup={handleImportBackup}
          />
        )}
      </div>

      {/* Persistent Audio Player Bar */}
      {audioOpen && chapterData && (
        <AudioPlayerBar
          uiLang={uiLang}
          chapter={chapterData}
          speed={settings.audioSpeed}
          autoNext={settings.autoNextChapter}
          onChangeSpeed={(s) => updateSettings({ audioSpeed: s })}
          onNextChapter={() => {
            const next = getNextChapter(bookId, chapterNum);
            if (next) openChapter(next.bookId, next.chapter);
          }}
          onClose={() => setAudioOpen(false)}
          onToast={showToast}
        />
      )}

      {/* Mobile Bottom Navigation */}
      <nav className="bottom-nav">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              className={`bottom-nav-item ${active ? 'active' : ''}`}
              onClick={() => navigateTab(item.id)}
            >
              <Icon size={21} strokeWidth={active ? 2.4 : 1.8} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Modals */}
      {showBookPicker && (
        <BookChapterPicker
          uiLang={uiLang}
          currentBookId={bookId}
          currentChapter={chapterNum}
          onSelect={(b, c) => openChapter(b, c, undefined, true)}
          onClose={() => closeModal('book', () => setShowBookPicker(false))}
        />
      )}

      {versionPickerMode && (
        <VersionPicker
          uiLang={uiLang}
          activeTranslationId={settings.translationId}
          compareTranslationId={settings.compareTranslationId}
          mode={versionPickerMode}
          offlineIds={offlineIds}
          onSelectPrimary={(id) => {
            updateSettings({ translationId: id });
            showToast(copy.toastVersionSelected(TRANSLATION_MAP[id].shortName));
          }}
          onSelectCompare={(id) => {
            updateSettings({ compareTranslationId: id });
            showToast(id ? copy.toastCompareOn(TRANSLATION_MAP[id].shortName) : copy.toastCompareOff);
          }}
          onClose={() =>
            closeModal(versionPickerMode === 'compare' ? 'compareVersion' : 'version', () =>
              setVersionPickerMode(null)
            )
          }
        />
      )}

      {showAppearance && (
        <AppearanceSheet
          settings={settings}
          onChange={updateSettings}
          onClose={() => closeModal('appearance', () => setShowAppearance(false))}
        />
      )}

      {verseCardState && (
        <VerseCardModal
          uiLang={uiLang}
          text={verseCardState.text}
          reference={verseCardState.reference}
          translationLabel={`${activeTranslationMeta.name} (${activeTranslationMeta.shortName})`}
          onClose={() => closeModal('verseCard', () => setVerseCardState(null))}
          onToast={showToast}
        />
      )}

      {noteEditorState && (
        <NoteEditorModal
          uiLang={uiLang}
          reference={formatRef(noteEditorState.bookId, noteEditorState.chapter, noteEditorState.verse, uiLang)}
          verseText={noteEditorState.verseText}
          existingNote={noteEditorState.existing}
          onSave={handleSaveNote}
          onDelete={
            noteEditorState.existing
              ? () => handleDeleteNote(noteEditorState.existing!.id)
              : undefined
          }
          onClose={() => closeModal('note', () => setNoteEditorState(null))}
        />
      )}

      {compareVerseState && (
        <CompareVerseModal
          uiLang={uiLang}
          bookId={compareVerseState.bookId}
          chapter={compareVerseState.chapter}
          verse={compareVerseState.verse}
          reference={compareVerseState.reference}
          onClose={() => closeModal('compareVerse', () => setCompareVerseState(null))}
          onToast={showToast}
        />
      )}

      {aiModalState && (
        <VerseAIModal
          uiLang={uiLang}
          bookId={aiModalState.bookId}
          chapter={aiModalState.chapter}
          verse={aiModalState.verse}
          reference={aiModalState.reference}
          verseText={aiModalState.verseText}
          translationName={`${getTranslationDisplayName(activeTranslationMeta, uiLang)} (${activeTranslationMeta.shortName})`}
          onSaveToNote={(aiText) => {
            const now = Date.now();
            const firstVerseNum = parseInt(String(aiModalState.verse).split('-')[0], 10) || 1;
            const key = `${aiModalState.bookId}:${aiModalState.chapter}:${firstVerseNum}`;
            setNotes((prev) => {
              const next: NoteEntry[] = [
                {
                  id: `note-ai-${now}-${Math.random().toString(36).slice(2, 6)}`,
                  key,
                  bookId: aiModalState.bookId,
                  chapter: aiModalState.chapter,
                  verse: firstVerseNum,
                  translationId: settings.translationId,
                  verseText: aiModalState.verseText,
                  note: aiText,
                  tags: [copy.aiNoteTag],
                  createdAt: now,
                  updatedAt: now,
                },
                ...prev,
              ];
              saveNotes(next);
              return next;
            });
            showToast(copy.aiSavedNoteToast);
          }}
          onClose={() => {
            setAiCacheCount(getCachedAICount());
            closeModal('ai', () => setAiModalState(null));
          }}
          onToast={showToast}
        />
      )}

      {/* Toast */}
      {toastMsg && <div className="toast">{toastMsg}</div>}
    </div>
  );
}
