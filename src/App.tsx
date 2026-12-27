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
import { AudioPlayerBar } from './components/AudioPlayerBar';

const NAV_ITEMS: { id: ActiveTab; label: string; icon: typeof Home }[] = [
  { id: 'home', label: 'होम', icon: Home },
  { id: 'read', label: 'बाइबल', icon: BookOpen },
  { id: 'plans', label: 'योजनाएं', icon: CalendarCheck2 },
  { id: 'search', label: 'खोजें', icon: Search },
  { id: 'you', label: 'आप', icon: User },
];

export function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('home');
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
  const [lastRead, setLastRead] = useState<LastReadPosition>(() => loadLastRead());
  const [recentSearches, setRecentSearches] = useState<string[]>(() => loadRecentSearches());

  // Reader active state
  const [bookId, setBookId] = useState<string>(lastRead.bookId);
  const [chapterNum, setChapterNum] = useState<number>(lastRead.chapter);
  const [targetVerse, setTargetVerse] = useState<number | undefined>(undefined);
  const [chapterData, setChapterData] = useState<ChapterData | null>(null);
  const [compareData, setCompareData] = useState<ChapterData | null>(null);
  const [chapterLoading, setChapterLoading] = useState<boolean>(false);
  const [chapterError, setChapterError] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  // Plans active selection
  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null);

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

  // Toast
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimer = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToastMsg(null), 2400);
  }, []);

  // Apply theme to root element
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', settings.theme);
    saveSettings(settings);
  }, [settings]);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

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
        setDownloadStatus('संपूर्ण हिन्दी बाइबल (IRV) ऑफ़लाइन सहेजी जा रही है...');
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
          showToast('पूरी हिन्दी बाइबल (IRV) अब ऑफ़लाइन तैयार है! ✓');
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
          'इंटरनेट कनेक्शन जाँचें या "ऑफ़लाइन व सेटिंग्स" से पूरी हिन्दी बाइबल एक बार डाउनलोड कर लें।'
        );
      });

    return () => {
      cancelled = true;
    };
  }, [settings.translationId, settings.compareTranslationId, bookId, chapterNum, reloadNonce]);

  const openChapter = useCallback((nextBookId: string, nextChapter: number, verse?: number) => {
    setBookId(nextBookId);
    setChapterNum(nextChapter);
    setTargetVerse(verse);
    setActiveTab('read');
  }, []);

  // Keyboard shortcuts on desktop
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === '/') {
        e.preventDefault();
        setActiveTab('search');
      } else if (e.key === 'Escape') {
        setShowBookPicker(false);
        setVersionPickerMode(null);
        setShowAppearance(false);
        setVerseCardState(null);
        setNoteEditorState(null);
        setCompareVerseState(null);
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
  }, [activeTab, bookId, chapterNum, openChapter]);

  // Actions
  const handleToggleChapterRead = () => {
    const key = `${bookId}:${chapterNum}`;
    setStats((prev) => {
      const already = prev.chaptersRead.includes(key);
      const next = already
        ? { ...prev, chaptersRead: prev.chaptersRead.filter((x) => x !== key) }
        : computeUpdatedStats(prev, key);
      saveStats(next);
      showToast(already ? 'अध्याय अपूर्ण चिह्नित किया गया' : 'अध्याय पढ़ा हुआ चिह्नित किया गया! 🎉');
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
        showToast('बुकमार्क हटाया गया');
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
        showToast('वचन बुकमार्क किया गया!');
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
    showToast('नोट सुरक्षित किया गया!');
  };

  const handleDeleteNote = (id: string) => {
    setNotes((prev) => {
      const next = prev.filter((n) => n.id !== id);
      saveNotes(next);
      return next;
    });
    showToast('नोट हटाया गया');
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
        showToast(`दिन ${day} पूर्ण चिह्नित किया गया! 🙏`);
      }
      return next;
    });
  };

  const handleDownloadPack = async (id: TranslationId) => {
    if (downloadingId) return;
    setDownloadingId(id);
    setDownloadProgress(0);
    setDownloadStatus('तैयार हो रहा है...');
    try {
      const meta = await downloadOfflinePack(id, (pct, status) => {
        setDownloadProgress(pct);
        setDownloadStatus(status);
      });
      setOfflineMetas((prev) => ({ ...prev, [id]: meta }));
      showToast(`${TRANSLATION_MAP[id].shortName} ऑफ़लाइन पैक तैयार है!`);
    } catch {
      showToast('डाउनलोड विफल रहा — कृपया इंटरनेट जाँचें');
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
    showToast('ऑफ़लाइन पैक हटाया गया');
  };

  const handleClearChapterCache = async () => {
    await clearChapterCache();
    setCachedChapterCount(0);
    showToast('अध्याय कैश साफ़ किया गया');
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
    showToast('बैकअप फ़ाइल डाउनलोड हो गई!');
  };

  const handleImportBackup = async (file: File) => {
    const text = await file.text();
    const ok = importUserBackup(text);
    if (!ok) {
      showToast('अमान्य बैकअप फ़ाइल');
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
    showToast('बैकअप सफलतापूर्वक रीस्टोर किया गया!');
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
          <img src="/icon.svg" alt="वचन" className="rail-logo" />
          <div>
            <div className="rail-brand-title">वचन</div>
            <div className="rail-brand-sub">हिन्दी पवित्र बाइबल</div>
          </div>
        </div>

        <nav className="rail-nav">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                className={`rail-nav-item ${active ? 'active' : ''}`}
                onClick={() => setActiveTab(item.id)}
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
              <strong>{stats.streak} दिन</strong> की श्रृंखला
            </div>
          </div>
          <button className="rail-nav-item" onClick={toggleQuickTheme}>
            {settings.theme === 'dark' || settings.theme === 'oled' ? <Sun size={18} /> : <Moon size={18} />}
            <span>{settings.theme === 'dark' || settings.theme === 'oled' ? 'लाइट थीम' : 'डार्क थीम'}</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className={`main-area ${audioOpen && chapterData ? 'has-audio' : ''}`}>
        {activeTab === 'home' && (
          <HomeView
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
            onOpenChapter={openChapter}
            onOpenPlan={(pid) => {
              setSelectedPlanId(pid);
              setActiveTab('plans');
            }}
            onGoToPlans={() => {
              setSelectedPlanId(null);
              setActiveTab('plans');
            }}
            onGoToYou={() => setActiveTab('you')}
            onOpenVerseCard={(text, reference) => setVerseCardState({ text, reference })}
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
            onOpenBookPicker={() => setShowBookPicker(true)}
            onOpenVersionPicker={(mode) => setVersionPickerMode(mode)}
            onOpenAppearance={() => setShowAppearance(true)}
            onToggleAudio={() => setAudioOpen((v) => !v)}
            onNavigate={(b, c) => openChapter(b, c)}
            onToggleChapterRead={handleToggleChapterRead}
            onSetHighlight={handleSetHighlight}
            onToggleBookmark={handleToggleBookmark}
            onOpenNoteEditor={(verse, text) => {
              const existing = notes.find((n) => n.key === `${bookId}:${chapterNum}:${verse}`);
              setNoteEditorState({ bookId, chapter: chapterNum, verse, verseText: text, existing });
            }}
            onOpenVerseCard={(text, reference) => setVerseCardState({ text, reference })}
            onOpenCompareVerse={(verse, reference) =>
              setCompareVerseState({ bookId, chapter: chapterNum, verse, reference })
            }
            onToast={showToast}
          />
        )}

        {activeTab === 'plans' && (
          <PlansView
            selectedPlanId={selectedPlanId}
            planProgress={planProgress}
            onSelectPlan={setSelectedPlanId}
            onToggleDay={handleTogglePlanDay}
            onOpenChapter={(b, c) => openChapter(b, c)}
          />
        )}

        {activeTab === 'search' && (
          <SearchView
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
            onUpdateSettings={updateSettings}
            onOpenChapter={openChapter}
            onDeleteHighlight={(key) => {
              setHighlights((prev) => {
                const next = { ...prev };
                delete next[key];
                saveHighlights(next);
                return next;
              });
              showToast('हाइलाइट हटाया गया');
            }}
            onDeleteBookmark={(key) => {
              setBookmarks((prev) => {
                const next = { ...prev };
                delete next[key];
                saveBookmarks(next);
                return next;
              });
              showToast('बुकमार्क हटाया गया');
            }}
            onDeleteNote={handleDeleteNote}
            onEditNote={(n) =>
              setNoteEditorState({
                bookId: n.bookId,
                chapter: n.chapter,
                verse: n.verse,
                verseText: n.verseText,
                existing: n,
              })
            }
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
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              className={`bottom-nav-item ${active ? 'active' : ''}`}
              onClick={() => setActiveTab(item.id)}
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
          currentBookId={bookId}
          currentChapter={chapterNum}
          onSelect={(b, c) => openChapter(b, c)}
          onClose={() => setShowBookPicker(false)}
        />
      )}

      {versionPickerMode && (
        <VersionPicker
          activeTranslationId={settings.translationId}
          compareTranslationId={settings.compareTranslationId}
          mode={versionPickerMode}
          offlineIds={offlineIds}
          onSelectPrimary={(id) => {
            updateSettings({ translationId: id });
            showToast(`${TRANSLATION_MAP[id].shortName} चुना गया`);
          }}
          onSelectCompare={(id) => {
            updateSettings({ compareTranslationId: id });
            showToast(id ? `${TRANSLATION_MAP[id].shortName} के साथ तुलना चालू` : 'तुलना बंद की गई');
          }}
          onClose={() => setVersionPickerMode(null)}
        />
      )}

      {showAppearance && (
        <AppearanceSheet
          settings={settings}
          onChange={updateSettings}
          onClose={() => setShowAppearance(false)}
        />
      )}

      {verseCardState && (
        <VerseCardModal
          text={verseCardState.text}
          reference={verseCardState.reference}
          translationLabel={`${activeTranslationMeta.name} (${activeTranslationMeta.shortName})`}
          onClose={() => setVerseCardState(null)}
          onToast={showToast}
        />
      )}

      {noteEditorState && (
        <NoteEditorModal
          reference={`${getBookById(noteEditorState.bookId)?.nameHi || noteEditorState.bookId} ${noteEditorState.chapter}:${noteEditorState.verse}`}
          verseText={noteEditorState.verseText}
          existingNote={noteEditorState.existing}
          onSave={handleSaveNote}
          onDelete={
            noteEditorState.existing
              ? () => handleDeleteNote(noteEditorState.existing!.id)
              : undefined
          }
          onClose={() => setNoteEditorState(null)}
        />
      )}

      {compareVerseState && (
        <CompareVerseModal
          bookId={compareVerseState.bookId}
          chapter={compareVerseState.chapter}
          verse={compareVerseState.verse}
          reference={compareVerseState.reference}
          onClose={() => setCompareVerseState(null)}
          onToast={showToast}
        />
      )}

      {/* Toast */}
      {toastMsg && <div className="toast">{toastMsg}</div>}
    </div>
  );
}
