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
export const CURRENT_PACK_VERSION = 2;

// Translations pre-bundled inside public/offline/ for instant, zero-external-API offline setup
const BUNDLED_PACK_URLS: Partial<Record<TranslationId, string>> = {
  HINIRV: '/offline/HINIRV.json',
};

// In-memory cache for instant chapter switching
const chapterMemoryCache = new Map<string, ChapterData>();

// Rich v2 compact chapter stored inside IndexedDB offline pack
export interface RichPackChapter {
  n: number; // chapter number
  v: number; // verse count
  c: ChapterContentItem[]; // full headings, subtitles, poetry, red-letter words, noteIds
  f?: ChapterFootnote[]; // footnotes
  a?: string; // audioUrl
}

export interface SearchableBook {
  id: string;
  chapters: {
    number: number;
    verses: [number, string][];
  }[];
}

export interface RichOfflineBook {
  id: string;
  chapters: RichPackChapter[];
}

export interface OfflinePackData {
  v?: number;
  translationId: TranslationId;
  // v2 rich books (full headings, red-letter, footnotes, audioUrl)
  richBooks?: RichOfflineBook[];
  // v1 legacy plain-text books (kept only for backward compatibility)
  books?: SearchableBook[];
}

const packMemoryCache = new Map<TranslationId, OfflinePackData>();
const searchIndexMemoryCache = new Map<TranslationId, SearchableBook[]>();
let bundledSeedPromise: Promise<OfflinePackMeta | null> | null = null;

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

function chapterFromPack(pack: OfflinePackData, bookId: string, chapter: number): ChapterData | null {
  if (pack.richBooks) {
    const b = pack.richBooks.find((bk) => bk.id === bookId);
    const ch = b?.chapters.find((c) => c.n === chapter);
    if (ch) {
      return {
        translationId: pack.translationId,
        bookId,
        chapter,
        content: ch.c,
        footnotes: ch.f || [],
        audioUrl: ch.a || null,
        numberOfVerses: ch.v,
      };
    }
  }
  if (pack.books) {
    const b = pack.books.find((bk) => bk.id === bookId);
    const ch = b?.chapters.find((c) => c.number === chapter);
    if (ch) {
      return {
        translationId: pack.translationId,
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
    }
  }
  return null;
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

  // 1. In-memory cache (0ms)
  const mem = chapterMemoryCache.get(key);
  if (mem) return mem;

  // 2. IndexedDB per-chapter cache (0ms)
  const stored = await idbGet<ChapterData>(STORES.CHAPTERS, key);
  if (stored && Array.isArray(stored.content) && stored.content.length > 0) {
    chapterMemoryCache.set(key, stored);
    return stored;
  }

  // 3. Installed rich v2 offline pack — checked BEFORE network for instant loading even on slow/flaky data!
  const pack = await loadOfflinePack(translationId);
  if (pack && pack.v === CURRENT_PACK_VERSION && pack.richBooks) {
    const fromRich = chapterFromPack(pack, bookId, chapter);
    if (fromRich) {
      chapterMemoryCache.set(key, fromRich);
      return fromRich;
    }
  }

  // 4. Network fetch from HelloAO Free Use Bible API
  try {
    const res = await fetch(`${API_BASE}/${translationId}/${bookId}/${chapter}.json`);
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const raw = await res.json();
    const normalized = normalizeChapterResponse(raw, translationId, bookId, chapter);
    chapterMemoryCache.set(key, normalized);
    void idbSet(STORES.CHAPTERS, key, normalized);
    return normalized;
  } catch (err) {
    // 5. Fallback: legacy v1 offline pack (if present)
    if (pack) {
      const legacy = chapterFromPack(pack, bookId, chapter);
      if (legacy) {
        chapterMemoryCache.set(key, legacy);
        return legacy;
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

// ---------- Offline Pack Management (Rich v2: Headings, Red-Letter, Footnotes, Audio URLs) ----------

function packMetaKey(translationId: TranslationId): string {
  return `pack-meta:${translationId}`;
}

export function isBundledTranslation(translationId: TranslationId): boolean {
  return !!BUNDLED_PACK_URLS[translationId];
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
  searchIndexMemoryCache.delete(translationId);
  await idbDelete(STORES.PACKS, translationId);
  await idbDelete(STORES.META, packMetaKey(translationId));
}

async function fetchJsonWithProgress(
  url: string,
  onProgress?: (percent: number, statusLabel: string) => void
): Promise<any> {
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
        onProgress?.(45, `ऑफ़लाइन डेटा लोड हो रहा है... ${mb} MB`);
      }
    }
    text += decoder.decode();
  } else {
    text = await res.text();
  }

  return JSON.parse(text);
}

function normalizeRemoteToRichBooks(raw: any): {
  richBooks: RichOfflineBook[];
  chapterCount: number;
  verseCount: number;
} {
  const rawBooks: any[] = Array.isArray(raw?.books) ? raw.books : [];
  let chapterCount = 0;
  let verseCount = 0;
  const richBooks: RichOfflineBook[] = [];

  for (const rb of rawBooks) {
    const bookId = String(rb?.id || '');
    if (!bookId) continue;
    const rawChapters: any[] = Array.isArray(rb?.chapters) ? rb.chapters : [];
    const chapters: RichPackChapter[] = [];

    for (const rc of rawChapters) {
      const chNum = Number(rc?.chapter?.number ?? rc?.number ?? 0);
      const content: ChapterContentItem[] = Array.isArray(rc?.chapter?.content)
        ? rc.chapter.content
        : Array.isArray(rc?.content)
          ? rc.content
          : [];
      const footnotes: ChapterFootnote[] = Array.isArray(rc?.chapter?.footnotes)
        ? rc.chapter.footnotes
        : [];
      const audioLinks = rc?.thisChapterAudioLinks || {};
      const audioUrl =
        typeof audioLinks === 'object'
          ? (Object.values(audioLinks).find((u) => typeof u === 'string' && u.length > 0) as string | undefined) || null
          : null;
      const numberOfVerses =
        typeof rc?.numberOfVerses === 'number'
          ? rc.numberOfVerses
          : content.filter((x) => x.type === 'verse').length;

      if (chNum > 0 && content.length > 0) {
        const entry: RichPackChapter = { n: chNum, v: numberOfVerses, c: content };
        if (footnotes.length > 0) entry.f = footnotes;
        if (audioUrl) entry.a = audioUrl;
        chapters.push(entry);
        chapterCount++;
        verseCount += numberOfVerses;
      }
    }

    if (chapters.length > 0) {
      richBooks.push({ id: bookId, chapters });
    }
  }

  return { richBooks, chapterCount, verseCount };
}

export async function downloadOfflinePack(
  translationId: TranslationId,
  onProgress?: (percent: number, statusLabel: string) => void
): Promise<OfflinePackMeta> {
  const bundledUrl = BUNDLED_PACK_URLS[translationId];
  onProgress?.(5, bundledUrl ? 'इनबिल्ट ऑफ़लाइन बाइबल तैयार हो रही है...' : 'संपूर्ण बाइबल डाउनलोड शुरू हो रहा है...');

  let richBooks: RichOfflineBook[] = [];
  let chapterCount = 0;
  let verseCount = 0;
  let isBundled = false;

  if (bundledUrl) {
    try {
      const localRaw = await fetchJsonWithProgress(bundledUrl, onProgress);
      if (localRaw?.v === CURRENT_PACK_VERSION && Array.isArray(localRaw?.books)) {
        richBooks = localRaw.books as RichOfflineBook[];
        chapterCount = Number(localRaw.chapterCount || 0);
        verseCount = Number(localRaw.verseCount || 0);
        isBundled = true;
      }
    } catch {
      // Fallback to remote API if local bundle unavailable
    }
  }

  if (richBooks.length === 0) {
    const remoteRaw = await fetchJsonWithProgress(`${API_BASE}/${translationId}/complete.json`, onProgress);
    const parsed = normalizeRemoteToRichBooks(remoteRaw);
    richBooks = parsed.richBooks;
    chapterCount = parsed.chapterCount;
    verseCount = parsed.verseCount;
  }

  onProgress?.(88, 'शीर्षक, लाल अक्षर और टिप्पणियाँ सहेजी जा रही हैं...');

  const pack: OfflinePackData = {
    v: CURRENT_PACK_VERSION,
    translationId,
    richBooks,
  };

  const sizeBytes = new Blob([JSON.stringify(pack)]).size;
  const meta: OfflinePackMeta = {
    translationId,
    downloadedAt: Date.now(),
    sizeBytes,
    verseCount,
    chapterCount,
    version: CURRENT_PACK_VERSION,
    bundled: isBundled,
  };

  onProgress?.(94, 'ऑफ़लाइन डेटाबेस में सुरक्षित किया जा रहा है...');
  packMemoryCache.set(translationId, pack);
  searchIndexMemoryCache.delete(translationId);
  await idbSet(STORES.PACKS, translationId, pack);
  await idbSet(STORES.META, packMetaKey(translationId), meta);

  onProgress?.(100, 'ऑफ़लाइन बाइबल तैयार है!');
  return meta;
}

/**
 * Automatically installs (or upgrades v1 -> v2) the pre-bundled Hindi IRV pack
 * into IndexedDB on first app load so every phone works 100% offline automatically.
 */
export function ensureBundledOfflinePack(
  onProgress?: (percent: number, statusLabel: string) => void
): Promise<OfflinePackMeta | null> {
  if (bundledSeedPromise) return bundledSeedPromise;

  bundledSeedPromise = (async () => {
    try {
      const existingMeta = await getOfflinePackMeta('HINIRV');
      if (existingMeta && existingMeta.version === CURRENT_PACK_VERSION && existingMeta.chapterCount >= 1189) {
        return existingMeta;
      }
      return await downloadOfflinePack('HINIRV', onProgress);
    } catch {
      return null;
    } finally {
      bundledSeedPromise = null;
    }
  })();

  return bundledSeedPromise;
}

// ---------- Full-Text Search (Offline Rich v2 Pack + Legacy v1 + Cached Chapters) ----------

const bookOrderMap = new Map<string, number>(BOOKS.map((b) => [b.id, b.order]));
const bookTestamentMap = new Map<string, 'OT' | 'NT'>(BOOKS.map((b) => [b.id, b.testament]));

function getOrBuildSearchIndex(pack: OfflinePackData): SearchableBook[] {
  const cached = searchIndexMemoryCache.get(pack.translationId);
  if (cached) return cached;

  if (pack.richBooks) {
    const idxBooks: SearchableBook[] = pack.richBooks.map((b) => ({
      id: b.id,
      chapters: b.chapters.map((ch) => ({
        number: ch.n,
        verses: ch.c
          .filter((item): item is Extract<ChapterContentItem, { type: 'verse' }> => item.type === 'verse')
          .map((v) => [v.number, extractPlainText(v.content)] as [number, string])
          .filter(([, text]) => text.length > 0),
      })),
    }));
    idxBooks.sort((a, b) => (bookOrderMap.get(a.id) || 999) - (bookOrderMap.get(b.id) || 999));
    searchIndexMemoryCache.set(pack.translationId, idxBooks);
    return idxBooks;
  }

  const legacy = [...(pack.books || [])].sort(
    (a, b) => (bookOrderMap.get(a.id) || 999) - (bookOrderMap.get(b.id) || 999)
  );
  searchIndexMemoryCache.set(pack.translationId, legacy);
  return legacy;
}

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
    const sortedBooks = getOrBuildSearchIndex(pack);
    let scannedChapters = 0;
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
