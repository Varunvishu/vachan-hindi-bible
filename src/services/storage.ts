import {
  AppSettings,
  BookmarkEntry,
  HighlightEntry,
  HistoryEntry,
  LastReadPosition,
  NoteEntry,
  PlanProgress,
  ReadingStats,
} from '../types/bible';

const KEYS = {
  SETTINGS: 'vachan_settings_v1',
  HIGHLIGHTS: 'vachan_highlights_v1',
  BOOKMARKS: 'vachan_bookmarks_v1',
  NOTES: 'vachan_notes_v1',
  HISTORY: 'vachan_history_v1',
  PLANS: 'vachan_plans_v1',
  STATS: 'vachan_stats_v1',
  LAST_READ: 'vachan_last_read_v1',
  RECENT_SEARCHES: 'vachan_recent_searches_v1',
};

export const DEFAULT_SETTINGS: AppSettings = {
  uiLang: 'en',
  translationId: 'HINIRV',
  compareTranslationId: null,
  theme: 'light',
  fontFamily: 'serif',
  fontSize: 19,
  lineHeight: 1.9,
  showRedLetters: true,
  showVerseNumbers: true,
  showHeadings: true,
  showFootnotes: true,
  readLayout: 'paragraph',
  audioSpeed: 1,
  autoNextChapter: true,
};

export const DEFAULT_STATS: ReadingStats = {
  streak: 1,
  longestStreak: 1,
  lastActiveDate: null,
  activeDates: [],
  chaptersRead: [],
};

export const DEFAULT_LAST_READ: LastReadPosition = {
  bookId: 'JHN',
  chapter: 3,
  verse: 16,
};

function readJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJSON(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore quota issues
  }
}

export const loadSettings = (): AppSettings => ({
  ...DEFAULT_SETTINGS,
  ...readJSON<Partial<AppSettings>>(KEYS.SETTINGS, {}),
});
export const saveSettings = (s: AppSettings) => writeJSON(KEYS.SETTINGS, s);

export const loadHighlights = (): Record<string, HighlightEntry> =>
  readJSON<Record<string, HighlightEntry>>(KEYS.HIGHLIGHTS, {});
export const saveHighlights = (h: Record<string, HighlightEntry>) => writeJSON(KEYS.HIGHLIGHTS, h);

export const loadBookmarks = (): Record<string, BookmarkEntry> =>
  readJSON<Record<string, BookmarkEntry>>(KEYS.BOOKMARKS, {});
export const saveBookmarks = (b: Record<string, BookmarkEntry>) => writeJSON(KEYS.BOOKMARKS, b);

export const loadNotes = (): NoteEntry[] => readJSON<NoteEntry[]>(KEYS.NOTES, []);
export const saveNotes = (n: NoteEntry[]) => writeJSON(KEYS.NOTES, n);

export const loadHistory = (): HistoryEntry[] => readJSON<HistoryEntry[]>(KEYS.HISTORY, []);
export const saveHistory = (h: HistoryEntry[]) => writeJSON(KEYS.HISTORY, h.slice(0, 80));

export const loadPlanProgress = (): Record<string, PlanProgress> =>
  readJSON<Record<string, PlanProgress>>(KEYS.PLANS, {});
export const savePlanProgress = (p: Record<string, PlanProgress>) => writeJSON(KEYS.PLANS, p);

export const loadStats = (): ReadingStats => ({
  ...DEFAULT_STATS,
  ...readJSON<Partial<ReadingStats>>(KEYS.STATS, {}),
});
export const saveStats = (s: ReadingStats) => writeJSON(KEYS.STATS, s);

export const loadLastRead = (): LastReadPosition => ({
  ...DEFAULT_LAST_READ,
  ...readJSON<Partial<LastReadPosition>>(KEYS.LAST_READ, {}),
});
export const saveLastRead = (p: LastReadPosition) => writeJSON(KEYS.LAST_READ, p);

export const loadRecentSearches = (): string[] => readJSON<string[]>(KEYS.RECENT_SEARCHES, []);
export const saveRecentSearches = (arr: string[]) => writeJSON(KEYS.RECENT_SEARCHES, arr.slice(0, 10));

export function getTodayISO(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getYesterdayISO(): string {
  const d = new Date(Date.now() - 86400000);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function computeUpdatedStats(prev: ReadingStats, readChapterKey?: string): ReadingStats {
  const today = getTodayISO();
  const yesterday = getYesterdayISO();

  let streak = prev.streak || 0;
  let longestStreak = prev.longestStreak || 0;
  const activeDates = prev.activeDates.includes(today) ? prev.activeDates : [...prev.activeDates, today];

  if (prev.lastActiveDate !== today) {
    if (prev.lastActiveDate === yesterday) {
      streak = streak + 1;
    } else {
      streak = 1;
    }
    if (streak > longestStreak) longestStreak = streak;
  }

  const chaptersRead =
    readChapterKey && !prev.chaptersRead.includes(readChapterKey)
      ? [...prev.chaptersRead, readChapterKey]
      : prev.chaptersRead;

  return {
    streak,
    longestStreak,
    lastActiveDate: today,
    activeDates: activeDates.slice(-365),
    chaptersRead,
  };
}

export function exportUserBackup(): string {
  const payload = {
    app: 'vachan-hindi-bible',
    version: 1,
    exportedAt: new Date().toISOString(),
    settings: loadSettings(),
    highlights: loadHighlights(),
    bookmarks: loadBookmarks(),
    notes: loadNotes(),
    history: loadHistory(),
    plans: loadPlanProgress(),
    stats: loadStats(),
    lastRead: loadLastRead(),
  };
  return JSON.stringify(payload, null, 2);
}

export function importUserBackup(jsonText: string): boolean {
  try {
    const data = JSON.parse(jsonText);
    if (!data || data.app !== 'vachan-hindi-bible') return false;
    if (data.settings) saveSettings({ ...DEFAULT_SETTINGS, ...data.settings });
    if (data.highlights) saveHighlights(data.highlights);
    if (data.bookmarks) saveBookmarks(data.bookmarks);
    if (Array.isArray(data.notes)) saveNotes(data.notes);
    if (Array.isArray(data.history)) saveHistory(data.history);
    if (data.plans) savePlanProgress(data.plans);
    if (data.stats) saveStats({ ...DEFAULT_STATS, ...data.stats });
    if (data.lastRead) saveLastRead(data.lastRead);
    return true;
  } catch {
    return false;
  }
}
