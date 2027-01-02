import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, BookOpen, Download, Search, X } from 'lucide-react';
import { parseReference, searchBooks } from '../data/books';
import { TRANSLATION_MAP } from '../data/translations';
import { searchScriptureText } from '../services/bibleApi';
import {
  formatRef,
  getBookAltName,
  getBookName,
  getTranslationDisplayName,
  QUICK_SEARCH_CHIPS,
  UI_COPY,
} from '../services/i18n';
import { OfflinePackMeta, SearchResult, TranslationId, UILang } from '../types/bible';

interface Props {
  uiLang: UILang;
  translationId: TranslationId;
  offlineMeta: OfflinePackMeta | null;
  downloading: boolean;
  downloadProgress: number;
  downloadStatus: string;
  recentSearches: string[];
  onAddRecentSearch: (q: string) => void;
  onDownloadPack: (id: TranslationId) => void;
  onOpenChapter: (bookId: string, chapter: number, verse?: number) => void;
}

function highlightMatch(text: string, query: string) {
  const tokens = query
    .trim()
    .split(/\s+/)
    .filter((t) => t.length >= 2);
  if (tokens.length === 0) return text;
  const escaped = tokens.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const re = new RegExp(`(${escaped.join('|')})`, 'gi');
  const parts = text.split(re);
  return parts.map((part, i) =>
    tokens.some((t) => t.toLowerCase() === part.toLowerCase()) ? (
      <mark key={i} className="hl-mark">
        {part}
      </mark>
    ) : (
      part
    )
  );
}

export function SearchView({
  uiLang,
  translationId,
  offlineMeta,
  downloading,
  downloadProgress,
  downloadStatus,
  recentSearches,
  onAddRecentSearch,
  onDownloadPack,
  onOpenChapter,
}: Props) {
  const copy = UI_COPY[uiLang];
  const [query, setQuery] = useState('');
  const [testament, setTestament] = useState<'ALL' | 'OT' | 'NT'>('ALL');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [source, setSource] = useState<'pack' | 'cache'>('cache');
  const [scannedChapters, setScannedChapters] = useState(0);
  const [searching, setSearching] = useState(false);

  const tMeta = TRANSLATION_MAP[translationId];
  const parsedRef = useMemo(() => parseReference(query), [query]);
  const bookMatches = useMemo(() => (query.trim().length >= 2 ? searchBooks(query).slice(0, 6) : []), [query]);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults([]);
      setSearching(false);
      return;
    }

    const timer = setTimeout(() => {
      setSearching(true);
      searchScriptureText(trimmed, translationId, testament, 80)
        .then((res) => {
          setResults(res.results);
          setSource(res.source);
          setScannedChapters(res.scannedChapters);
        })
        .finally(() => setSearching(false));
    }, 220);

    return () => clearTimeout(timer);
  }, [query, translationId, testament, offlineMeta]);

  const submitSearch = (val: string) => {
    setQuery(val);
    if (val.trim().length >= 2) onAddRecentSearch(val.trim());
  };

  return (
    <div className="page-container fade-up">
      <h1 className="home-title" style={{ marginBottom: 6 }}>
        {copy.searchTitle}
      </h1>
      <p style={{ fontSize: 14, color: 'var(--text-secondary)', margin: '0 0 16px' }}>
        {copy.searchSub(tMeta.shortName)}
      </p>

      <div className="search-input-wrap" style={{ marginBottom: 14 }}>
        <Search size={19} color="var(--text-muted)" />
        <input
          type="text"
          placeholder={copy.searchPlaceholder}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && parsedRef) {
              onAddRecentSearch(query.trim());
              onOpenChapter(parsedRef.book.id, parsedRef.chapter, parsedRef.verse);
            }
          }}
        />
        {query && (
          <button className="icon-btn" style={{ width: 28, height: 28 }} onClick={() => setQuery('')}>
            <X size={16} />
          </button>
        )}
      </div>

      {/* Full Offline Pack Banner */}
      {!offlineMeta && (
        <div
          className="card"
          style={{
            padding: '16px 18px',
            marginBottom: 18,
            background: 'var(--accent-soft)',
            borderColor: 'rgba(181, 69, 52, 0.25)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
            <div style={{ flex: 1, minWidth: 200 }}>
              <div style={{ fontSize: 14.5, fontWeight: 700, color: 'var(--text)' }}>
                {copy.searchOfflineTitle}
              </div>
              <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginTop: 2 }}>
                {downloading
                  ? downloadStatus
                  : copy.searchOfflineSub(getTranslationDisplayName(tMeta, uiLang))}
              </div>
            </div>
            <button
              className="btn-primary"
              disabled={downloading}
              onClick={() => onDownloadPack(translationId)}
              style={{ whiteSpace: 'nowrap' }}
            >
              <Download size={16} /> {downloading ? `${downloadProgress}%` : copy.download}
            </button>
          </div>
          {downloading && (
            <div className="progress-track" style={{ marginTop: 12, background: 'rgba(255,255,255,0.5)' }}>
              <div className="progress-fill" style={{ width: `${downloadProgress}%` }} />
            </div>
          )}
        </div>
      )}

      {/* Instant Reference Jump */}
      {parsedRef && (
        <button
          className="card"
          onClick={() => {
            onAddRecentSearch(query.trim());
            onOpenChapter(parsedRef.book.id, parsedRef.chapter, parsedRef.verse);
          }}
          style={{
            width: '100%',
            padding: '16px 18px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 16,
            borderColor: 'var(--accent)',
            textAlign: 'left',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div className="continue-icon" style={{ width: 40, height: 40 }}>
              <BookOpen size={19} />
            </div>
            <div>
              <div style={{ fontSize: 11.5, color: 'var(--accent)', fontWeight: 700 }}>
                {copy.jumpDirectly}
              </div>
              <div style={{ fontSize: 17, fontWeight: 700 }}>
                {formatRef(parsedRef.book.id, parsedRef.chapter, parsedRef.verse, uiLang)}
              </div>
            </div>
          </div>
          <ArrowRight size={20} color="var(--accent)" />
        </button>
      )}

      {/* Quick Chips & Recent Searches */}
      {query.trim().length < 2 && (
        <>
          <div className="section-header" style={{ marginTop: 10 }}>
            <h2 className="section-title">{copy.popularTopics}</h2>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 20 }}>
            {QUICK_SEARCH_CHIPS[uiLang].map((chip) => (
              <button key={chip} className="pill-chip" onClick={() => submitSearch(chip)}>
                {chip}
              </button>
            ))}
          </div>

          {recentSearches.length > 0 && (
            <>
              <div className="section-header">
                <h2 className="section-title">{copy.recentSearches}</h2>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {recentSearches.map((rs) => (
                  <button key={rs} className="pill-chip" onClick={() => setQuery(rs)}>
                    {rs}
                  </button>
                ))}
              </div>
            </>
          )}
        </>
      )}

      {/* Matching Books */}
      {bookMatches.length > 0 && !parsedRef && (
        <>
          <div className="book-group-title">{copy.booksHeading}</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
            {bookMatches.map((b) => (
              <button key={b.id} className="pill-chip" onClick={() => onOpenChapter(b.id, 1)}>
                <BookOpen size={13} /> {getBookName(b.id, uiLang)} ({getBookAltName(b.id, uiLang)})
              </button>
            ))}
          </div>
        </>
      )}

      {/* Full-Text Results */}
      {query.trim().length >= 2 && (!parsedRef || results.length > 0) && (
        <>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, margin: '12px 0' }}>
            <div style={{ display: 'flex', gap: 6 }}>
              {(['ALL', 'OT', 'NT'] as const).map((tf) => (
                <button
                  key={tf}
                  className={`pill-chip ${testament === tf ? 'active' : ''}`}
                  onClick={() => setTestament(tf)}
                >
                  {tf === 'ALL' ? copy.filterAll : tf === 'OT' ? copy.filterOT : copy.filterNT}
                </button>
              ))}
            </div>
            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
              {searching
                ? copy.searching
                : copy.searchCount(results.length, results.length >= 80, source === 'pack', scannedChapters)}
            </span>
          </div>

          {searching ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {[1, 2, 3].map((i) => (
                <div key={i} className="skeleton" style={{ height: 82 }} />
              ))}
            </div>
          ) : results.length === 0 ? (
            <div className="empty-state">
              <h3>{copy.noResults}</h3>
              <p>{source === 'pack' ? copy.noResultsPack : copy.noResultsCache(scannedChapters)}</p>
            </div>
          ) : (
            results.map((r) => (
              <div
                key={`${r.bookId}:${r.chapter}:${r.verse}`}
                className="result-card"
                onClick={() => {
                  onAddRecentSearch(query.trim());
                  onOpenChapter(r.bookId, r.chapter, r.verse);
                }}
              >
                <div className="result-ref">
                  <span>{formatRef(r.bookId, r.chapter, r.verse, uiLang)}</span>
                  <span style={{ fontSize: 11.5, color: 'var(--text-muted)', fontWeight: 500 }}>
                    {tMeta.shortName}
                  </span>
                </div>
                <div className="result-text">{highlightMatch(r.text, query)}</div>
              </div>
            ))
          )}
        </>
      )}
    </div>
  );
}
