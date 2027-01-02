export type TranslationId = 'HINIRV' | 'hin_cvb' | 'BSB' | 'eng_web' | 'eng_kjv';

export interface TranslationMeta {
  id: TranslationId;
  shortName: string;
  name: string;
  englishName: string;
  language: 'hin' | 'eng';
  languageLabel: string;
  description: string;
  publisher: string;
  licenseName: string;
  licenseUrl: string;
  website: string;
  hasAudio: boolean;
  year: string;
  badge: string;
}

export type Testament = 'OT' | 'NT';

export type BookCategory =
  | 'pentateuch'
  | 'history'
  | 'poetry'
  | 'major_prophets'
  | 'minor_prophets'
  | 'gospels'
  | 'acts'
  | 'epistles'
  | 'revelation';

export interface BookMeta {
  id: string; // e.g. 'GEN', 'JHN'
  order: number;
  testament: Testament;
  category: BookCategory;
  nameHi: string;
  shortHi: string;
  nameEn: string;
  shortEn: string;
  chapters: number;
  aliases: string[]; // lower-case Hindi & English aliases for smart search
}

export interface ChapterContentText {
  text: string;
  poem?: number;
  wordsOfJesus?: boolean;
}

export interface ChapterContentNote {
  noteId: number;
}

export interface ChapterContentBreak {
  lineBreak: true;
}

export type VerseContentPart = string | ChapterContentText | ChapterContentNote | ChapterContentBreak;

export type ChapterContentItem =
  | { type: 'heading'; content: (string | ChapterContentText)[] }
  | { type: 'hebrew_subtitle'; content: (string | ChapterContentText)[] }
  | { type: 'line_break'; paragraph?: string }
  | { type: 'verse'; number: number; content: VerseContentPart[] };

export interface ChapterFootnote {
  noteId: number;
  caller?: string;
  text: string;
  reference?: { chapter: number; verse: number };
}

export interface ChapterData {
  translationId: TranslationId;
  bookId: string;
  chapter: number;
  content: ChapterContentItem[];
  footnotes: ChapterFootnote[];
  audioUrl: string | null;
  numberOfVerses: number;
}

export type HighlightColor = 'yellow' | 'green' | 'blue' | 'pink' | 'purple';

export interface HighlightEntry {
  key: string; // `${bookId}:${chapter}:${verse}`
  bookId: string;
  chapter: number;
  verse: number;
  color: HighlightColor;
  translationId: TranslationId;
  text: string;
  createdAt: number;
}

export interface BookmarkEntry {
  key: string; // `${bookId}:${chapter}:${verse}`
  bookId: string;
  chapter: number;
  verse: number;
  translationId: TranslationId;
  text: string;
  createdAt: number;
}

export interface NoteEntry {
  id: string;
  key: string; // `${bookId}:${chapter}:${verse}`
  bookId: string;
  chapter: number;
  verse: number;
  endVerse?: number;
  translationId: TranslationId;
  verseText: string;
  note: string;
  tags: string[];
  createdAt: number;
  updatedAt: number;
}

export interface HistoryEntry {
  bookId: string;
  chapter: number;
  translationId: TranslationId;
  timestamp: number;
}

export type ThemeMode = 'light' | 'sepia' | 'dark' | 'oled';
export type FontFamily = 'serif' | 'sans';
export type ReadLayout = 'paragraph' | 'verse';
export type UILang = 'en' | 'hi';

export interface AppSettings {
  uiLang: UILang;
  translationId: TranslationId;
  compareTranslationId: TranslationId | null;
  theme: ThemeMode;
  fontFamily: FontFamily;
  fontSize: number; // px, 15 - 28
  lineHeight: number; // 1.5 - 2.3
  showRedLetters: boolean;
  showVerseNumbers: boolean;
  showHeadings: boolean;
  showFootnotes: boolean;
  readLayout: ReadLayout;
  audioSpeed: number;
  autoNextChapter: boolean;
}

export interface PlanDay {
  day: number;
  title: string;
  reflection: string;
  prayer: string;
  readings: { bookId: string; chapter: number; label: string }[];
}

export interface ReadingPlan {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  category: 'शांति' | 'सुसमाचार' | 'प्रार्थना' | 'ज्ञान' | 'भजन';
  totalDays: number;
  accentFrom: string;
  accentTo: string;
  days: PlanDay[];
}

export interface PlanProgress {
  planId: string;
  startedAt: number;
  completedDays: number[];
}

export interface ReadingStats {
  streak: number;
  longestStreak: number;
  lastActiveDate: string | null; // YYYY-MM-DD
  activeDates: string[];
  chaptersRead: string[]; // `${bookId}:${chapter}`
}

export interface LastReadPosition {
  bookId: string;
  chapter: number;
  verse?: number;
}

export type ActiveTab = 'home' | 'read' | 'plans' | 'search' | 'you';

export interface SearchResult {
  bookId: string;
  chapter: number;
  verse: number;
  text: string;
  translationId: TranslationId;
}

export interface OfflinePackMeta {
  translationId: TranslationId;
  downloadedAt: number;
  sizeBytes: number;
  verseCount: number;
  chapterCount: number;
  version?: number;
  bundled?: boolean;
}
