import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, BookOpen, Download, Search, X } from 'lucide-react';
import { getBookById, parseReference, searchBooks } from '../data/books';
import { TRANSLATION_MAP } from '../data/translations';
import { searchScriptureText } from '../services/bibleApi';
import { OfflinePackMeta, SearchResult, TranslationId } from '../types/bible';

interface Props {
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

const QUICK_CHIPS = ['प्रेम', 'शांति', 'विश्वास', 'प्रार्थना', 'आशा', 'क्षमा', 'चरवाहा', 'जीवन'];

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
        बाइबल खोजें
      </h1>
      <p style={{ fontSize: 14, color: 'var(--text-secondary)', margin: '0 0 16px' }}>
        पुस्तक, संदर्भ (जैसे: यूहन्ना 3:16, John 3:16) या शब्द खोजें ({tMeta.shortName})।
      </p>

      <div className="search-input-wrap" style={{ marginBottom: 14 }}>
        <Search size={19} color="var(--text-muted)" />
        <input
          type="text"
          placeholder="यूहन्ना 3:16, भजन 23, शांति, प्रेम..."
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

      {/* Full Offline Pack Banner (for instant 31,000+ verse search!) */}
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
                सभी 66 पुस्तकों में तुरंत खोजें (ऑफ़लाइन पैक)
              </div>
              <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginTop: 2 }}>
                {downloading
                  ? downloadStatus
                  : `${tMeta.name} के सभी 31,000+ वचन एक बार डाउनलोड करके पूरी बाइबल ऑफ़लाइन पढ़ें व खोजें।`}
              </div>
            </div>
            <button
              className="btn-primary"
              disabled={downloading}
              onClick={() => onDownloadPack(translationId)}
              style={{ whiteSpace: 'nowrap' }}
            >
              <Download size={16} /> {downloading ? `${downloadProgress}%` : 'डाउनलोड करें'}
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
              <div style={{ fontSize: 11.5, color: 'var(--accent)', fontWeight: 700 }}>सीधे खोलें</div>
              <div style={{ fontSize: 17, fontWeight: 700 }}>
                {parsedRef.book.nameHi} {parsedRef.chapter}
                {parsedRef.verse ? `:${parsedRef.verse}` : ''}
              </div>
            </div>
          </div>
          <ArrowRight size={20} color="var(--accent)" />
        </button>
      )}

      {/* Quick Chips & Recent Searches (when empty) */}
      {query.trim().length < 2 && (
        <>
          <div className="section-header" style={{ marginTop: 10 }}>
            <h2 className="section-title">लोकप्रिय विषय</h2>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 20 }}>
            {QUICK_CHIPS.map((chip) => (
              <button key={chip} className="pill-chip" onClick={() => submitSearch(chip)}>
                {chip}
              </button>
            ))}
          </div>

          {recentSearches.length > 0 && (
            <>
              <div className="section-header">
                <h2 className="section-title">हाल की खोजें</h2>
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
          <div className="book-group-title">पुस्तकें</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
            {bookMatches.map((b) => (
              <button
                key={b.id}
                className="pill-chip"
                onClick={() => onOpenChapter(b.id, 1)}
              >
                <BookOpen size={13} /> {b.nameHi} ({b.nameEn})
              </button>
            ))}
          </div>
        </>
      )}

      {/* Full-Text Results (hidden when user typed an exact Bible reference and there are no keyword matches) */}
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
                  {tf === 'ALL' ? 'सभी' : tf === 'OT' ? 'पुराना नियम' : 'नया नियम'}
                </button>
              ))}
            </div>
            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
              {searching
                ? 'खोज जारी...'
                : `${results.length}${results.length >= 80 ? '+' : ''} परिणाम (${source === 'pack' ? 'संपूर्ण बाइबल' : `${scannedChapters} कैश अध्याय`})`}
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
              <h3>कोई वचन नहीं मिला</h3>
              <p>
                {source === 'pack'
                  ? 'कृपया कोई अन्य शब्द या संदर्भ लिखकर पुनः खोजें।'
                  : `अभी केवल ${scannedChapters} कैश किए गए अध्यायों में खोजा गया। सभी 66 पुस्तकों में खोजने के लिए ऊपर से ऑफ़लाइन पैक डाउनलोड करें।`}
              </p>
            </div>
          ) : (
            results.map((r) => {
              const b = getBookById(r.bookId);
              return (
                <div
                  key={`${r.bookId}:${r.chapter}:${r.verse}`}
                  className="result-card"
                  onClick={() => {
                    onAddRecentSearch(query.trim());
                    onOpenChapter(r.bookId, r.chapter, r.verse);
                  }}
                >
                  <div className="result-ref">
                    <span>
                      {b?.nameHi || r.bookId} {r.chapter}:{r.verse}
                    </span>
                    <span style={{ fontSize: 11.5, color: 'var(--text-muted)', fontWeight: 500 }}>
                      {tMeta.shortName}
                    </span>
                  </div>
                  <div className="result-text">{highlightMatch(r.text, query)}</div>
                </div>
              );
            })
          )}
        </>
      )}
    </div>
  );
}
