export type ExplainMode = 'meaning' | 'context' | 'apply' | 'crossref' | 'prayer' | 'followup';
export type ExplainLang = 'hi' | 'hinglish' | 'en';

export interface AIChatTurn {
  role: 'user' | 'assistant';
  text: string;
}

export interface CachedExplanation {
  key: string;
  reference: string;
  mode: Exclude<ExplainMode, 'followup'>;
  language: ExplainLang;
  answer: string;
  savedAt: number;
}

export interface AskAIRequest {
  reference: string;
  verseText: string;
  translationName: string;
  bookId: string;
  chapter: number;
  verse: string | number;
  mode: ExplainMode;
  language: ExplainLang;
  question?: string;
  history?: AIChatTurn[];
  forceRefresh?: boolean;
}

export type AskAIResult =
  | { ok: true; answer: string; fromCache: boolean }
  | { ok: false; code: 'OFFLINE' | 'MISSING_API_KEY' | 'RATE_LIMITED' | 'ERROR'; message: string };

const CACHE_STORAGE_KEY = 'vachan_ai_cache_v1';
const MAX_CACHED_ENTRIES = 120;

function readCache(): Record<string, CachedExplanation> {
  try {
    const raw = localStorage.getItem(CACHE_STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, CachedExplanation>;
  } catch {
    return {};
  }
}

function writeCache(map: Record<string, CachedExplanation>): void {
  try {
    const entries = Object.values(map).sort((a, b) => b.savedAt - a.savedAt).slice(0, MAX_CACHED_ENTRIES);
    const trimmed: Record<string, CachedExplanation> = {};
    for (const e of entries) trimmed[e.key] = e;
    localStorage.setItem(CACHE_STORAGE_KEY, JSON.stringify(trimmed));
  } catch {
    // Ignore storage quota issues
  }
}

export function buildExplanationKey(
  bookId: string,
  chapter: number,
  verse: string | number,
  mode: ExplainMode,
  language: ExplainLang
): string {
  return `${bookId}:${chapter}:${verse}:${mode}:${language}`;
}

export function getCachedExplanation(
  bookId: string,
  chapter: number,
  verse: string | number,
  mode: Exclude<ExplainMode, 'followup'>,
  language: ExplainLang
): CachedExplanation | null {
  const map = readCache();
  const key = buildExplanationKey(bookId, chapter, verse, mode, language);
  return map[key] || null;
}

export function getCachedAICount(): number {
  return Object.keys(readCache()).length;
}

export function clearAICache(): void {
  try {
    localStorage.removeItem(CACHE_STORAGE_KEY);
  } catch {
    // noop
  }
}

export function stripMarkdownForShare(text: string): string {
  return text
    .replace(/^#{1,4}\s*/gm, '')
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/\*(.*?)\*/g, '$1')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export async function askVerseAI(req: AskAIRequest): Promise<AskAIResult> {
  // Check local offline cache first for structured modes
  if (req.mode !== 'followup' && !req.forceRefresh) {
    const cached = getCachedExplanation(req.bookId, req.chapter, req.verse, req.mode, req.language);
    if (cached) {
      return { ok: true, answer: cached.answer, fromCache: true };
    }
  }

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return {
      ok: false,
      code: 'OFFLINE',
      message:
        req.language === 'en'
          ? 'You are offline. Connect to the internet once to ask AI — saved answers remain available offline.'
          : 'आप ऑफ़लाइन हैं। नया AI अर्थ पूछने के लिए कृपया इंटरनेट चालू करें — पहले पूछे गए उत्तर ऑफ़लाइन भी उपलब्ध रहते हैं।',
    };
  }

  try {
    const response = await fetch('/api/explain', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        reference: req.reference,
        verseText: req.verseText,
        translationName: req.translationName,
        chapter: req.chapter,
        verse: req.verse,
        mode: req.mode,
        language: req.language,
        question: req.question,
        history: req.history,
      }),
    });

    const data = await response.json().catch(() => null);

    if (!response.ok) {
      if (data?.error === 'MISSING_API_KEY') {
        return {
          ok: false,
          code: 'MISSING_API_KEY',
          message:
            data.message ||
            'Vercel Settings → Environment Variables में GEMINI_API_KEY जोड़ने के बाद AI अर्थ तुरंत काम करने लगेगा।',
        };
      }
      if (response.status === 429 || data?.error === 'RATE_LIMITED') {
        return {
          ok: false,
          code: 'RATE_LIMITED',
          message: data?.message || 'अभी बहुत अधिक प्रश्न पूछे जा रहे हैं। कृपया थोड़ी देर बाद प्रयास करें।',
        };
      }
      // On local vite dev server without vercel dev, /api/explain returns 404
      if (response.status === 404) {
        return {
          ok: false,
          code: 'MISSING_API_KEY',
          message:
            'यह AI सुविधा आपके लाइव Vercel ऐप (vachan-hindi-bible.vercel.app) पर चलती है जब Vercel में GEMINI_API_KEY जोड़ी जाती है।',
        };
      }
      return {
        ok: false,
        code: 'ERROR',
        message: data?.message || 'AI उत्तर प्राप्त नहीं हो सका। कृपया पुनः प्रयास करें।',
      };
    }

    const answer = String(data?.answer || '').trim();
    if (!answer) {
      return {
        ok: false,
        code: 'ERROR',
        message: 'AI से खाली उत्तर प्राप्त हुआ। कृपया पुनः प्रयास करें।',
      };
    }

    // Save structured explanations locally for instant offline reuse
    if (req.mode !== 'followup') {
      const map = readCache();
      const key = buildExplanationKey(req.bookId, req.chapter, req.verse, req.mode, req.language);
      map[key] = {
        key,
        reference: req.reference,
        mode: req.mode,
        language: req.language,
        answer,
        savedAt: Date.now(),
      };
      writeCache(map);
    }

    return { ok: true, answer, fromCache: false };
  } catch {
    return {
      ok: false,
      code: 'ERROR',
      message:
        req.language === 'en'
          ? 'Could not reach the AI service. Please check your internet and try again.'
          : 'AI सेवा से संपर्क नहीं हो सका। कृपया इंटरनेट जाँचकर पुनः प्रयास करें।',
    };
  }
}
