import { useRef, useState } from 'react';
import {
  Bookmark,
  CheckCircle2,
  Clock,
  Database,
  Download,
  ExternalLink,
  Highlighter,
  StickyNote,
  Trash2,
  Upload,
} from 'lucide-react';
import { getBookById } from '../data/books';
import { HINDI_TRANSLATIONS, TRANSLATION_MAP } from '../data/translations';
import {
  AppSettings,
  BookmarkEntry,
  HighlightColor,
  HighlightEntry,
  HistoryEntry,
  NoteEntry,
  OfflinePackMeta,
  ReadingStats,
  ThemeMode,
  TranslationId,
} from '../types/bible';

interface Props {
  settings: AppSettings;
  stats: ReadingStats;
  highlights: Record<string, HighlightEntry>;
  bookmarks: Record<string, BookmarkEntry>;
  notes: NoteEntry[];
  history: HistoryEntry[];
  offlineMetas: Record<string, OfflinePackMeta>;
  downloadingId: TranslationId | null;
  downloadProgress: number;
  downloadStatus: string;
  cachedChapterCount: number;
  aiCacheCount: number;
  onClearAICache: () => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onOpenChapter: (bookId: string, chapter: number, verse?: number) => void;
  onDeleteHighlight: (key: string) => void;
  onDeleteBookmark: (key: string) => void;
  onDeleteNote: (id: string) => void;
  onEditNote: (note: NoteEntry) => void;
  onDownloadPack: (id: TranslationId) => void;
  onDeletePack: (id: TranslationId) => void;
  onClearChapterCache: () => void;
  onExportBackup: () => void;
  onImportBackup: (file: File) => void;
}

type YouSubTab = 'highlights' | 'bookmarks' | 'notes' | 'history' | 'settings';

export function YouView({
  settings,
  stats,
  highlights,
  bookmarks,
  notes,
  history,
  offlineMetas,
  downloadingId,
  downloadProgress,
  downloadStatus,
  cachedChapterCount,
  aiCacheCount,
  onClearAICache,
  onUpdateSettings,
  onOpenChapter,
  onDeleteHighlight,
  onDeleteBookmark,
  onDeleteNote,
  onEditNote,
  onDownloadPack,
  onDeletePack,
  onClearChapterCache,
  onExportBackup,
  onImportBackup,
}: Props) {
  const [tab, setTab] = useState<YouSubTab>('highlights');
  const [hlFilter, setHlFilter] = useState<HighlightColor | 'all'>('all');
  const fileRef = useRef<HTMLInputElement | null>(null);

  const highlightList = Object.values(highlights)
    .filter((h) => hlFilter === 'all' || h.color === hlFilter)
    .sort((a, b) => b.createdAt - a.createdAt);

  const bookmarkList = Object.values(bookmarks).sort((a, b) => b.createdAt - a.createdAt);

  const sortedNotes = [...notes].sort((a, b) => b.updatedAt - a.updatedAt);

  return (
    <div className="page-container fade-up">
      <h1 className="home-title" style={{ marginBottom: 4 }}>
        मेरी लाइब्रेरी
      </h1>
      <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', margin: '0 0 18px' }}>
        आपके हाइलाइट्स, नोट्स, बुकमार्क, ऑफ़लाइन बाइबल और सेटिंग्स
      </p>

      {/* Stats Grid */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-value">{stats.streak}</div>
          <div className="stat-label">दिन श्रृंखला 🔥</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.chaptersRead.length}</div>
          <div className="stat-label">अध्याय पढ़े</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{Object.keys(highlights).length + notes.length}</div>
          <div className="stat-label">हाइलाइट्स व नोट्स</div>
        </div>
      </div>

      {/* Sub-tabs */}
      <div style={{ display: 'flex', gap: 6, overflowX: 'auto', paddingBottom: 14 }} className="hide-scrollbar">
        <button className={`pill-chip ${tab === 'highlights' ? 'active' : ''}`} onClick={() => setTab('highlights')}>
          <Highlighter size={13} /> हाइलाइट्स ({Object.keys(highlights).length})
        </button>
        <button className={`pill-chip ${tab === 'bookmarks' ? 'active' : ''}`} onClick={() => setTab('bookmarks')}>
          <Bookmark size={13} /> बुकमार्क ({bookmarkList.length})
        </button>
        <button className={`pill-chip ${tab === 'notes' ? 'active' : ''}`} onClick={() => setTab('notes')}>
          <StickyNote size={13} /> नोट्स ({notes.length})
        </button>
        <button className={`pill-chip ${tab === 'history' ? 'active' : ''}`} onClick={() => setTab('history')}>
          <Clock size={13} /> इतिहास
        </button>
        <button className={`pill-chip ${tab === 'settings' ? 'active' : ''}`} onClick={() => setTab('settings')}>
          <Database size={13} /> ऑफ़लाइन व सेटिंग्स
        </button>
      </div>

      {/* Highlights */}
      {tab === 'highlights' && (
        <div>
          <div style={{ display: 'flex', gap: 8, marginBottom: 12, alignItems: 'center' }}>
            <button
              className={`pill-chip ${hlFilter === 'all' ? 'active' : ''}`}
              onClick={() => setHlFilter('all')}
              style={{ padding: '4px 12px', fontSize: 12 }}
            >
              सभी
            </button>
            {(['yellow', 'green', 'blue', 'pink', 'purple'] as HighlightColor[]).map((c) => (
              <button
                key={c}
                onClick={() => setHlFilter(hlFilter === c ? 'all' : c)}
                style={{
                  width: 24,
                  height: 24,
                  borderRadius: '50%',
                  background: `var(--hl-${c}-swatch)`,
                  border: hlFilter === c ? '2.5px solid var(--text)' : '2px solid transparent',
                }}
              />
            ))}
          </div>

          {highlightList.length === 0 ? (
            <div className="empty-state">
              <Highlighter size={32} />
              <h3>अभी कोई हाइलाइट नहीं है</h3>
              <p>बाइबल पढ़ते समय किसी भी वचन पर टैप करके रंग चुनें।</p>
            </div>
          ) : (
            highlightList.map((hl) => {
              const b = getBookById(hl.bookId);
              return (
                <div key={hl.key} className="result-card">
                  <div className="result-ref">
                    <button
                      onClick={() => onOpenChapter(hl.bookId, hl.chapter, hl.verse)}
                      style={{ color: 'var(--accent)', fontWeight: 700 }}
                    >
                      {b?.nameHi || hl.bookId} {hl.chapter}:{hl.verse}
                    </button>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span
                        style={{
                          width: 12,
                          height: 12,
                          borderRadius: '50%',
                          background: `var(--hl-${hl.color}-swatch)`,
                        }}
                      />
                      <button
                        className="icon-btn"
                        style={{ width: 28, height: 28 }}
                        onClick={() => onDeleteHighlight(hl.key)}
                        title="हटाएँ"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                  <div
                    className="result-text"
                    onClick={() => onOpenChapter(hl.bookId, hl.chapter, hl.verse)}
                  >
                    {hl.text}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Bookmarks */}
      {tab === 'bookmarks' && (
        <div>
          {bookmarkList.length === 0 ? (
            <div className="empty-state">
              <Bookmark size={32} />
              <h3>कोई बुकमार्क सहेजा नहीं गया</h3>
              <p>किसी वचन को बुकमार्क करके बाद में आसानी से खोलें।</p>
            </div>
          ) : (
            bookmarkList.map((bm) => {
              const b = getBookById(bm.bookId);
              return (
                <div key={bm.key} className="result-card">
                  <div className="result-ref">
                    <button
                      onClick={() => onOpenChapter(bm.bookId, bm.chapter, bm.verse)}
                      style={{ color: 'var(--accent)', fontWeight: 700 }}
                    >
                      {b?.nameHi || bm.bookId} {bm.chapter}:{bm.verse}
                    </button>
                    <button
                      className="icon-btn"
                      style={{ width: 28, height: 28 }}
                      onClick={() => onDeleteBookmark(bm.key)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                  <div className="result-text" onClick={() => onOpenChapter(bm.bookId, bm.chapter, bm.verse)}>
                    {bm.text}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Notes */}
      {tab === 'notes' && (
        <div>
          {sortedNotes.length === 0 ? (
            <div className="empty-state">
              <StickyNote size={32} />
              <h3>अभी कोई नोट नहीं है</h3>
              <p>किसी वचन पर टैप करके अपने विचार और प्रार्थनाएँ सहेजें।</p>
            </div>
          ) : (
            sortedNotes.map((n) => {
              const b = getBookById(n.bookId);
              return (
                <div key={n.id} className="result-card">
                  <div className="result-ref">
                    <button
                      onClick={() => onOpenChapter(n.bookId, n.chapter, n.verse)}
                      style={{ color: 'var(--accent)', fontWeight: 700 }}
                    >
                      {b?.nameHi || n.bookId} {n.chapter}:{n.verse}
                    </button>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button className="btn-ghost" style={{ fontSize: 12, padding: '2px 8px' }} onClick={() => onEditNote(n)}>
                        संपादित
                      </button>
                      <button
                        className="icon-btn"
                        style={{ width: 28, height: 28 }}
                        onClick={() => onDeleteNote(n.id)}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                  <div style={{ fontSize: 15, lineHeight: 1.6, marginBottom: 8 }}>{n.note}</div>
                  {n.tags.length > 0 && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 6 }}>
                      {n.tags.map((tag) => (
                        <span
                          key={tag}
                          style={{
                            fontSize: 11,
                            padding: '2px 8px',
                            borderRadius: 99,
                            background: 'var(--accent-soft)',
                            color: 'var(--accent)',
                            fontWeight: 600,
                          }}
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                  )}
                  <div style={{ fontSize: 12, color: 'var(--text-muted)', fontFamily: 'var(--font-serif)' }}>
                    “{n.verseText.length > 110 ? `${n.verseText.slice(0, 110)}…` : n.verseText}”
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* History */}
      {tab === 'history' && (
        <div>
          {history.length === 0 ? (
            <div className="empty-state">
              <Clock size={32} />
              <h3>पठन इतिहास खाली है</h3>
              <p>आपके द्वारा पढ़े गए अध्याय यहाँ दिखाई देंगे।</p>
            </div>
          ) : (
            history.map((h, i) => {
              const b = getBookById(h.bookId);
              const t = TRANSLATION_MAP[h.translationId];
              return (
                <button
                  key={`${h.bookId}-${h.chapter}-${i}`}
                  className="result-card"
                  style={{ width: '100%', textAlign: 'left', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
                  onClick={() => onOpenChapter(h.bookId, h.chapter)}
                >
                  <div>
                    <div style={{ fontSize: 15.5, fontWeight: 700 }}>
                      {b?.nameHi || h.bookId} {h.chapter}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                      {t?.shortName} • {new Date(h.timestamp).toLocaleDateString('hi-IN')}
                    </div>
                  </div>
                  <span style={{ fontSize: 12.5, color: 'var(--accent)', fontWeight: 600 }}>खोलें →</span>
                </button>
              );
            })
          )}
        </div>
      )}

      {/* Offline & Settings */}
      {tab === 'settings' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Offline Bible Downloads */}
          <div className="card" style={{ padding: '18px 20px' }}>
            <h3 style={{ margin: '0 0 4px', fontSize: 16 }}>ऑफ़लाइन हिन्दी बाइबल डाउनलोड</h3>
            <p style={{ margin: '0 0 14px', fontSize: 13, color: 'var(--text-secondary)' }}>
              पूरी 66 पुस्तकों को अपने डिवाइस में सहेजें ताकि इंटरनेट के बिना भी पढ़ाई और तेज़ खोज कर सकें।
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {HINDI_TRANSLATIONS.map((t) => {
                const meta = offlineMetas[t.id];
                const isDl = downloadingId === t.id;
                return (
                  <div
                    key={t.id}
                    style={{
                      padding: 12,
                      borderRadius: 'var(--radius-sm)',
                      background: 'var(--bg-subtle)',
                      border: '1px solid var(--border)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: 14 }}>
                          {t.shortName} • {t.name}
                        </div>
                        <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 2 }}>
                          {meta
                            ? `${meta.verseCount.toLocaleString()} वचन • ${(meta.sizeBytes / 1048576).toFixed(1)} MB ${meta.version === 2 ? '(शीर्षक, लाल अक्षर, टिप्पणियाँ सहित)' : ''} ✓`
                            : isDl
                              ? downloadStatus
                              : t.id === 'HINIRV'
                                ? 'इनबिल्ट 66 पुस्तकें • शीर्षक, लाल अक्षर व टिप्पणियों सहित'
                                : 'सभी 66 पुस्तकें, 1,189 अध्याय'}
                        </div>
                      </div>
                      {meta ? (
                        <button
                          className="btn-secondary"
                          style={{ padding: '6px 12px', fontSize: 12, color: 'var(--danger)' }}
                          onClick={() => onDeletePack(t.id)}
                        >
                          <Trash2 size={14} /> हटाएँ
                        </button>
                      ) : (
                        <button
                          className="btn-primary"
                          style={{ padding: '7px 14px', fontSize: 12.5 }}
                          disabled={!!downloadingId}
                          onClick={() => onDownloadPack(t.id)}
                        >
                          <Download size={14} /> {isDl ? `${downloadProgress}%` : 'डाउनलोड'}
                        </button>
                      )}
                    </div>
                    {isDl && (
                      <div className="progress-track" style={{ marginTop: 10 }}>
                        <div className="progress-fill" style={{ width: `${downloadProgress}%` }} />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 14, paddingTop: 12, borderTop: '1px solid var(--border-subtle)' }}>
              <span style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                कैश किए गए अध्याय: {cachedChapterCount}
              </span>
              <button className="btn-ghost" style={{ fontSize: 12.5 }} onClick={onClearChapterCache}>
                अध्याय कैश साफ़ करें
              </button>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 8, paddingTop: 10, borderTop: '1px solid var(--border-subtle)' }}>
              <span style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                ऑफ़लाइन सहेजे गए AI अर्थ: {aiCacheCount}
              </span>
              <button
                className="btn-ghost"
                style={{ fontSize: 12.5 }}
                disabled={aiCacheCount === 0}
                onClick={onClearAICache}
              >
                AI कैश साफ़ करें
              </button>
            </div>
          </div>

          {/* Theme Quick Switch */}
          <div className="card" style={{ padding: '18px 20px' }}>
            <h3 style={{ margin: '0 0 12px', fontSize: 16 }}>थीम</h3>
            <div className="theme-grid" style={{ marginBottom: 0 }}>
              {(
                [
                  { id: 'light', label: 'श्वेत', bg: '#FAF8F5', ink: '#1F1C18' },
                  { id: 'sepia', label: 'कागज़', bg: '#F4ECDA', ink: '#35291C' },
                  { id: 'dark', label: 'रात्रि', bg: '#1A1A1E', ink: '#F2EEE7' },
                  { id: 'oled', label: 'काला', bg: '#000000', ink: '#F0ECE5' },
                ] as { id: ThemeMode; label: string; bg: string; ink: string }[]
              ).map((t) => (
                <button
                  key={t.id}
                  className={`theme-swatch-btn ${settings.theme === t.id ? 'active' : ''}`}
                  style={{ background: t.bg, color: t.ink }}
                  onClick={() => onUpdateSettings({ theme: t.id })}
                >
                  <span style={{ fontFamily: 'var(--font-serif)', fontSize: 18, fontWeight: 700 }}>अ</span>
                  <span>{t.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Backup & Restore */}
          <div className="card" style={{ padding: '18px 20px' }}>
            <h3 style={{ margin: '0 0 4px', fontSize: 16 }}>बैकअप और रीस्टोर</h3>
            <p style={{ margin: '0 0 14px', fontSize: 13, color: 'var(--text-secondary)' }}>
              अपने सभी हाइलाइट्स, नोट्स, बुकमार्क और पठन योजनाओं का JSON बैकअप सुरक्षित रखें।
            </p>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button className="btn-secondary" onClick={onExportBackup}>
                <Download size={16} /> बैकअप डाउनलोड करें
              </button>
              <button className="btn-secondary" onClick={() => fileRef.current?.click()}>
                <Upload size={16} /> बैकअप रीस्टोर करें
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="application/json"
                style={{ display: 'none' }}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) onImportBackup(file);
                  e.target.value = '';
                }}
              />
            </div>
          </div>

          {/* Open Licenses & Attribution */}
          <div className="card" style={{ padding: '18px 20px' }}>
            <h3 style={{ margin: '0 0 8px', fontSize: 16 }}>वचन के बारे में एवं मुक्त लाइसेंस</h3>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.6, margin: '0 0 10px' }}>
              यह ऐप आधुनिक, खुले लाइसेंस (CC BY-SA 4.0 / Public Domain) वाले बाइबल अनुवादों का उपयोग करता है:
            </p>
            <ul style={{ margin: 0, paddingLeft: 18, fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.75 }}>
              <li>
                <strong>Hindi Indian Revised Version (IRV, 2019)</strong> — Bridge Connectivity Solutions Pvt. Ltd.{' '}
                <a href="https://ebible.org/Scriptures/details.php?id=hin2017" target="_blank" rel="noreferrer">
                  CC BY-SA 4.0 <ExternalLink size={11} />
                </a>
              </li>
              <li>
                <strong>Biblica® Open Hindi Contemporary Version (CVB)</strong> — Biblica®, Inc.{' '}
                <a href="https://ebible.org/Scriptures/details.php?id=hincv" target="_blank" rel="noreferrer">
                  CC BY-SA 4.0 <ExternalLink size={11} />
                </a>
              </li>
              <li>
                <strong>English Compare Versions</strong> — Berean Standard Bible (BSB), World English Bible (WEB), King James Version (KJV).
              </li>
              <li>
                API & Audio powered by{' '}
                <a href="https://bible.helloao.org/" target="_blank" rel="noreferrer">
                  HelloAO Free Use Bible API <ExternalLink size={11} />
                </a>
                .
              </li>
            </ul>
            <div style={{ marginTop: 12, fontSize: 11.5, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 5 }}>
              <CheckCircle2 size={13} color="var(--success)" /> सभी व्यक्तिगत डेटा (हाइलाइट्स, नोट्स, बुकमार्क) केवल आपके डिवाइस पर सुरक्षित रहते हैं।
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
