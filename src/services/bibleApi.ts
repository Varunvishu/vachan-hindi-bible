import {
  ChapterContentItem,
  ChapterData,
  ChapterFootnote,
  OfflinePackMeta,
  SearchResult,
  TranslationId,
  VerseContentPart,
} from '../types/bible';
import { idbDelete, idbGet, idbGetAllKeys, idbSet, STORES } from './idb';
import { BOOKS } from '../data/books';

const API_BASE = 'https://bible.helloao.org/api';

// In-memory LRU-ish caches for instant navigation
const chapterMemoryCache = new Map<string, ChapterData>();

// Simplified index format for fast full-text offline search:
// Array of { bookId, chapter, verses: string[] } (where index+1 may not match number so we store [num, text])
export interface SearchableBook {
  id: string;
  chapters: {
    number: number;
    verses: [number, string][];
  }[];
}

export interface OfflinePackData {
  translationId: TranslationId;
  books: SearchableBook[];
}

const packMemoryCache = new Map<TranslationId, OfflinePackData>();

const NO_SPACE_BEFORE_RE = /^[,.;:!?।॥”’)\]\-—]/;
const NO_SPACE_AFTER_RE = /[“‘(\[\s—-]$/;

export function needsSpaceBetween(prevText: string, nextText: string): boolean {
  if (!prevText || !nextText) return false;
  if (/\s$/.test(prevText) || /^\s/.test(nextText)) return false;
  if (NO_SPACE_AFTER_RE.test(prevText)) return false;
  if (NO_SPACE_BEFORE_RE.test(nextText)) return false;
  return true;
}

export function extractPlainText(parts: VerseContentPart[]): string {
  let result = '';
  let lastText = '';
  let sawBreak = false;

  for (const part of parts) {
    if ('lineBreak' in (typeof part === 'object' && part !== null ? part : {})) {
      if (result && !/\s$/.test(result)) result += ' ';
      sawBreak = true;
      continue;
    }
    const text = typeof part === 'string' ? part : 'text' in part && typeof part.text === 'string' ? part.text : '';
    if (!text) continue;

    if (result && !sawBreak && needsSpaceBetween(lastText, text)) {
      result += ' ';
    }
    result += text;
    lastText = text;
    sawBreak = false;
  }

  return result
    .replace(/\s+/g, ' ')
    .replace(/\s+([,.;:!?।॥”’)\]])/g, '$1')
    .replace(/([“‘(\[])\s+/g, '$1')
    .trim();
}

export function getVerseText(chapter: ChapterData, verseNumber: number): string {
  const item = chapter.content.find((c) => c.type === 'verse' && c.number === verseNumber);
  if (!item || item.type !== 'verse') return '';
  return extractPlainText(item.content);
}

export function getChapterVerses(chapter: ChapterData): { number: number; text: string }[] {
  return chapter.content
    .filter((c): c is Extract<ChapterContentItem, { type: 'verse' }> => c.type === 'verse')
    .map((v) => ({ number: v.number, text: extractPlainText(v.content) }));
}

function normalizeChapterResponse(raw: any, translationId: TranslationId, bookId: string, chapterNum: number): ChapterData {
  const audioLinks = raw?.thisChapterAudioLinks || {};
  const audioUrl =
    typeof audioLinks === 'object'
      ? (Object.values(audioLinks).find((u) => typeof u === 'string' && u.length > 0) as string | undefined) || null
      : null;

  const content: ChapterContentItem[] = Array.isArray(raw?.chapter?.content) ? raw.chapter.content : [];
  const footnotes: ChapterFootnote[] = Array.isArray(raw?.chapter?.footnotes) ? raw.chapter.footnotes : [];
  const numberOfVerses =
    typeof raw?.numberOfVerses === 'number'
      ? raw.numberOfVerses
      : content.filter((c) => c.type === 'verse').length;

  return {
    translationId,
    bookId,
    chapter: chapterNum,
    content,
    footnotes,
    audioUrl,
    numberOfVerses,
  };
}

function chapterKey(translationId: TranslationId, bookId: string, chapter: number): string {
  return `${translationId}:${bookId}:${chapter}`;
}

export async function fetchChapter(
  translationId: TranslationId,
  bookId: string,
  chapter: number
): Promise<ChapterData> {
  const key = chapterKey(translationId, bookId, chapter);

  // 1. Memory cache
  const mem = chapterMemoryCache.get(key);
  if (mem) return mem;

  // 2. IndexedDB cache (full rich chapter JSON)
  const stored = await idbGet<ChapterData>(STORES.CHAPTERS, key);
  if (stored && Array.isArray(stored.content) && stored.content.length > 0) {
    chapterMemoryCache.set(key, stored);
    return stored;
  }

  // 3. Network fetch from HelloAO Free Use Bible API
  try {
    const res = await fetch(`${API_BASE}/${translationId}/${bookId}/${chapter}.json`);
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const raw = await res.json();
    const normalized = normalizeChapterResponse(raw, translationId, bookId, chapter);
    chapterMemoryCache.set(key, normalized);
    // Persist asynchronously in IndexedDB for instant offline revisit
    void idbSet(STORES.CHAPTERS, key, normalized);
    return normalized;
  } catch (err) {
    // 4. Fallback: check offline pack (if user downloaded complete translation)
    const pack = await loadOfflinePack(translationId);
    if (pack) {
      const b = pack.books.find((bk) => bk.id === bookId);
      const ch = b?.chapters.find((c) => c.number === chapter);
      if (ch) {
        const synthesized: ChapterData = {
          translationId,
          bookId,
          chapter,
          content: ch.verses.map(([num, text]) => ({
            type: 'verse',
            number: num,
            content: [text],
          })),
          footnotes: [],
          audioUrl: null,
          numberOfVerses: ch.verses.length,
        };
        chapterMemoryCache.set(key, synthesized);
        return synthesized;
      }
    }
    throw err;
  }
}

export async function prefetchChapter(
  translationId: TranslationId,
  bookId: string,
  chapter: number
): Promise<void> {
  try {
    await fetchChapter(translationId, bookId, chapter);
  } catch {
    // Silent prefetch failure
  }
}

// ---------- Offline Pack Management (All 66 Books for Offline Reading & Full-Text Search) ----------

function packMetaKey(translationId: TranslationId): string {
  return `pack-meta:${translationId}`;
}

export async function getOfflinePackMeta(translationId: TranslationId): Promise<OfflinePackMeta | null> {
  const meta = await idbGet<OfflinePackMeta>(STORES.META, packMetaKey(translationId));
  return meta || null;
}

export async function getAllOfflinePackMetas(): Promise<OfflinePackMeta[]> {
  const keys = await idbGetAllKeys(STORES.META);
  const metas: OfflinePackMeta[] = [];
  for (const k of keys) {
    if (k.startsWith('pack-meta:')) {
      const m = await idbGet<OfflinePackMeta>(STORES.META, k);
      if (m) metas.push(m);
    }
  }
  return metas;
}

export async function loadOfflinePack(translationId: TranslationId): Promise<OfflinePackData | null> {
  const mem = packMemoryCache.get(translationId);
  if (mem) return mem;
  const stored = await idbGet<OfflinePackData>(STORES.PACKS, translationId);
  if (stored) {
    packMemoryCache.set(translationId, stored);
    return stored;
  }
  return null;
}

export async function deleteOfflinePack(translationId: TranslationId): Promise<void> {
  packMemoryCache.delete(translationId);
  await idbDelete(STORES.PACKS, translationId);
  await idbDelete(STORES.META, packMetaKey(translationId));
}

export async function downloadOfflinePack(
  translationId: TranslationId,
  onProgress?: (percent: number, statusLabel: string) => void
): Promise<OfflinePackMeta> {
  onProgress?.(5, 'संपूर्ण बाइबल डाउनलोड शुरू हो रहा है...');

  const url = `${API_BASE}/${translationId}/complete.json`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`डाउनलोड विफल (HTTP ${res.status})`);
  }

  const contentLength = Number(res.headers.get('content-length') || 0);
  let text = '';

  if (res.body && typeof res.body.getReader === 'function') {
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let received = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      received += value.byteLength;
      text += decoder.decode(value, { stream: true });
      if (contentLength > 0) {
        const pct = Math.min(82, Math.round(5 + (received / contentLength) * 77));
        const mb = (received / 1048576).toFixed(1);
        const totalMb = (contentLength / 1048576).toFixed(1);
        onProgress?.(pct, `डाउनलोड हो रहा है... ${mb} / ${totalMb} MB`);
      } else {
        const mb = (received / 1048576).toFixed(1);
        onProgress?.(45, `डाउनलोड हो रहा है... ${mb} MB`);
      }
    }
    text += decoder.decode();
  } else {
    text = await res.text();
  }

  onProgress?.(85, '66 पुस्तकों और वचनों का इंडेक्स तैयार हो रहा है...');

  const raw = JSON.parse(text);
  const rawBooks: any[] = Array.isArray(raw?.books) ? raw.books : [];

  let verseCount = 0;
  let chapterCount = 0;
  const books: SearchableBook[] = [];

  for (const rb of rawBooks) {
    const bookId = String(rb.id || '');
    if (!bookId) continue;
    const rawChapters: any[] = Array.isArray(rb.chapters) ? rb.chapters : [];
    const chapters: SearchableBook['chapters'] = [];

    for (const rc of rawChapters) {
      const chNum = Number(rc?.chapter?.number ?? rc?.number ?? 0);
      const items: any[] = Array.isArray(rc?.chapter?.content)
        ? rc.chapter.content
        : Array.isArray(rc?.content)
          ? rc.content
          : [];
      const verses: [number, string][] = [];
      for (const item of items) {
        if (item?.type === 'verse' && typeof item.number === 'number' && Array.isArray(item.content)) {
          const clean = extractPlainText(item.content);
          if (clean) {
            verses.push([item.number, clean]);
            verseCount++;
          }
        }
      }
      if (chNum > 0 && verses.length > 0) {
        chapters.push({ number: chNum, verses });
        chapterCount++;
      }
    }

    if (chapters.length > 0) {
      books.push({ id: bookId, chapters });
    }
  }

  const pack: OfflinePackData = { translationId, books };
  const meta: OfflinePackMeta = {
    translationId,
    downloadedAt: Date.now(),
    sizeBytes: new Blob([JSON.stringify(pack)]).size,
    verseCount,
    chapterCount,
  };

  onProgress?.(94, 'ऑफ़लाइन डेटाबेस में सुरक्षित किया जा रहा है...');
  packMemoryCache.set(translationId, pack);
  await idbSet(STORES.PACKS, translationId, pack);
  await idbSet(STORES.META, packMetaKey(translationId), meta);

  onProgress?.(100, 'ऑफ़लाइन बाइबल तैयार है!');
  return meta;
}

// ---------- Full-Text Search (Offline Pack + Cached Chapters) ----------

const bookOrderMap = new Map<string, number>(BOOKS.map((b) => [b.id, b.order]));
const bookTestamentMap = new Map<string, 'OT' | 'NT'>(BOOKS.map((b) => [b.id, b.testament]));

export async function searchScriptureText(
  query: string,
  translationId: TranslationId,
  testamentFilter: 'ALL' | 'OT' | 'NT' = 'ALL',
  maxResults = 80
): Promise<{ results: SearchResult[]; source: 'pack' | 'cache'; scannedChapters: number }> {
  const q = query.trim().toLowerCase();
  if (q.length < 2) {
    return { results: [], source: 'cache', scannedChapters: 0 };
  }

  const tokens = q.split(/\s+/).filter(Boolean);
  const results: SearchResult[] = [];

  // Prefer full offline pack if installed
  const pack = await loadOfflinePack(translationId);
  if (pack) {
    let scannedChapters = 0;
    const sortedBooks = [...pack.books].sort(
      (a, b) => (bookOrderMap.get(a.id) || 999) - (bookOrderMap.get(b.id) || 999)
    );
    for (const book of sortedBooks) {
      if (testamentFilter !== 'ALL' && bookTestamentMap.get(book.id) !== testamentFilter) continue;
      for (const ch of book.chapters) {
        scannedChapters++;
        for (const [vNum, text] of ch.verses) {
          const lower = text.toLowerCase();
          if (tokens.every((t) => lower.includes(t))) {
            results.push({
              bookId: book.id,
              chapter: ch.number,
              verse: vNum,
              text,
              translationId,
            });
            if (results.length >= maxResults) {
              return { results, source: 'pack', scannedChapters };
            }
          }
        }
      }
    }
    return { results, source: 'pack', scannedChapters };
  }

  // Fallback: scan chapters cached in IndexedDB for this translation
  const allKeys = await idbGetAllKeys(STORES.CHAPTERS);
  const prefix = `${translationId}:`;
  let scannedChapters = 0;

  for (const key of allKeys) {
    if (!key.startsWith(prefix)) continue;
    const ch = await idbGet<ChapterData>(STORES.CHAPTERS, key);
    if (!ch) continue;
    if (testamentFilter !== 'ALL' && bookTestamentMap.get(ch.bookId) !== testamentFilter) continue;
    scannedChapters++;
    for (const v of getChapterVerses(ch)) {
      const lower = v.text.toLowerCase();
      if (tokens.every((t) => lower.includes(t))) {
        results.push({
          bookId: ch.bookId,
          chapter: ch.chapter,
          verse: v.number,
          text: v.text,
          translationId,
        });
        if (results.length >= maxResults) {
          return { results, source: 'cache', scannedChapters };
        }
      }
    }
  }

  return { results, source: 'cache', scannedChapters };
}

export async function getCachedChapterCount(translationId?: TranslationId): Promise<number> {
  const keys = await idbGetAllKeys(STORES.CHAPTERS);
  if (!translationId) return keys.length;
  return keys.filter((k) => k.startsWith(`${translationId}:`)).length;
}

export async function clearChapterCache(): Promise<void> {
  chapterMemoryCache.clear();
  const keys = await idbGetAllKeys(STORES.CHAPTERS);
  for (const k of keys) {
    await idbDelete(STORES.CHAPTERS, k);
  }
}
