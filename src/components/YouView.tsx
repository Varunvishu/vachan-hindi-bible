import { useRef, useState } from 'react';
import {
  Bookmark,
  CheckCircle2,
  Clock,
  Database,
  Download,
  ExternalLink,
  Highlighter,
  Languages,
  StickyNote,
  Trash2,
  Upload,
} from 'lucide-react';
import { HINDI_TRANSLATIONS, TRANSLATION_MAP } from '../data/translations';
import {
  formatRef,
  getBookName,
  getTranslationDisplayName,
  UI_COPY,
} from '../services/i18n';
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
  UILang,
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
  onSetUILang: (lang: UILang) => void;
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
  onSetUILang,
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
  const uiLang = settings.uiLang;
  const copy = UI_COPY[uiLang];
  const glyph = uiLang === 'hi' ? 'अ' : 'A';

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
        {copy.libraryTitle}
      </h1>
      <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', margin: '0 0 18px' }}>
        {copy.librarySub}
      </p>

      {/* Stats Grid */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-value">{stats.streak}</div>
          <div className="stat-label">{copy.statDays}</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.chaptersRead.length}</div>
          <div className="stat-label">{copy.statChapters}</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{Object.keys(highlights).length + notes.length}</div>
          <div className="stat-label">{copy.statSaved}</div>
        </div>
      </div>

      {/* Sub-tabs */}
      <div style={{ display: 'flex', gap: 6, overflowX: 'auto', paddingBottom: 14 }} className="hide-scrollbar">
        <button className={`pill-chip ${tab === 'highlights' ? 'active' : ''}`} onClick={() => setTab('highlights')}>
          <Highlighter size={13} /> {copy.tabHighlights} ({Object.keys(highlights).length})
        </button>
        <button className={`pill-chip ${tab === 'bookmarks' ? 'active' : ''}`} onClick={() => setTab('bookmarks')}>
          <Bookmark size={13} /> {copy.tabBookmarks} ({bookmarkList.length})
        </button>
        <button className={`pill-chip ${tab === 'notes' ? 'active' : ''}`} onClick={() => setTab('notes')}>
          <StickyNote size={13} /> {copy.tabNotes} ({notes.length})
        </button>
        <button className={`pill-chip ${tab === 'history' ? 'active' : ''}`} onClick={() => setTab('history')}>
          <Clock size={13} /> {copy.tabHistory}
        </button>
        <button className={`pill-chip ${tab === 'settings' ? 'active' : ''}`} onClick={() => setTab('settings')}>
          <Database size={13} /> {copy.tabSettings}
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
              {copy.filterAll}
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
              <h3>{copy.noHighlights}</h3>
              <p>{copy.noHighlightsSub}</p>
            </div>
          ) : (
            highlightList.map((hl) => (
              <div key={hl.key} className="result-card">
                <div className="result-ref">
                  <button
                    onClick={() => onOpenChapter(hl.bookId, hl.chapter, hl.verse)}
                    style={{ color: 'var(--accent)', fontWeight: 700 }}
                  >
                    {formatRef(hl.bookId, hl.chapter, hl.verse, uiLang)}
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
                      title={copy.remove}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
                <div className="result-text" onClick={() => onOpenChapter(hl.bookId, hl.chapter, hl.verse)}>
                  {hl.text}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Bookmarks */}
      {tab === 'bookmarks' && (
        <div>
          {bookmarkList.length === 0 ? (
            <div className="empty-state">
              <Bookmark size={32} />
              <h3>{copy.noBookmarks}</h3>
              <p>{copy.noBookmarksSub}</p>
            </div>
          ) : (
            bookmarkList.map((bm) => (
              <div key={bm.key} className="result-card">
                <div className="result-ref">
                  <button
                    onClick={() => onOpenChapter(bm.bookId, bm.chapter, bm.verse)}
                    style={{ color: 'var(--accent)', fontWeight: 700 }}
                  >
                    {formatRef(bm.bookId, bm.chapter, bm.verse, uiLang)}
                  </button>
                  <button
                    className="icon-btn"
                    style={{ width: 28, height: 28 }}
                    onClick={() => onDeleteBookmark(bm.key)}
                    title={copy.remove}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
                <div className="result-text" onClick={() => onOpenChapter(bm.bookId, bm.chapter, bm.verse)}>
                  {bm.text}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Notes */}
      {tab === 'notes' && (
        <div>
          {sortedNotes.length === 0 ? (
            <div className="empty-state">
              <StickyNote size={32} />
              <h3>{copy.noNotes}</h3>
              <p>{copy.noNotesSub}</p>
            </div>
          ) : (
            sortedNotes.map((n) => (
              <div key={n.id} className="result-card">
                <div className="result-ref">
                  <button
                    onClick={() => onOpenChapter(n.bookId, n.chapter, n.verse)}
                    style={{ color: 'var(--accent)', fontWeight: 700 }}
                  >
                    {formatRef(n.bookId, n.chapter, n.verse, uiLang)}
                  </button>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      className="btn-ghost"
                      style={{ fontSize: 12, padding: '2px 8px' }}
                      onClick={() => onEditNote(n)}
                    >
                      {copy.edit}
                    </button>
                    <button
                      className="icon-btn"
                      style={{ width: 28, height: 28 }}
                      onClick={() => onDeleteNote(n.id)}
                      title={copy.remove}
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
            ))
          )}
        </div>
      )}

      {/* History */}
      {tab === 'history' && (
        <div>
          {history.length === 0 ? (
            <div className="empty-state">
              <Clock size={32} />
              <h3>{copy.noHistory}</h3>
              <p>{copy.noHistorySub}</p>
            </div>
          ) : (
            history.map((h, i) => {
              const tMeta = TRANSLATION_MAP[h.translationId];
              return (
                <button
                  key={`${h.bookId}-${h.chapter}-${i}`}
                  className="result-card"
                  style={{ width: '100%', textAlign: 'left', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
                  onClick={() => onOpenChapter(h.bookId, h.chapter)}
                >
                  <div>
                    <div style={{ fontSize: 15.5, fontWeight: 700 }}>
                      {getBookName(h.bookId, uiLang)} {h.chapter}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                      {tMeta?.shortName} • {new Date(h.timestamp).toLocaleDateString(uiLang === 'hi' ? 'hi-IN' : 'en-IN')}
                    </div>
                  </div>
                  <span style={{ fontSize: 12.5, color: 'var(--accent)', fontWeight: 600 }}>
                    {copy.open} →
                  </span>
                </button>
              );
            })
          )}
        </div>
      )}

      {/* Offline & Settings */}
      {tab === 'settings' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* App Interface Language Card */}
          <div className="card" style={{ padding: '18px 20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
              <Languages size={18} color="var(--accent)" />
              <h3 style={{ margin: 0, fontSize: 16 }}>{copy.appLangTitle}</h3>
            </div>
            <p style={{ margin: '0 0 14px', fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
              {copy.appLangSub}
            </p>
            <div className="picker-tabs" style={{ marginBottom: 0 }}>
              <button
                className={`picker-tab ${uiLang === 'en' ? 'active' : ''}`}
                onClick={() => onSetUILang('en')}
              >
                English (UI)
              </button>
              <button
                className={`picker-tab ${uiLang === 'hi' ? 'active' : ''}`}
                onClick={() => onSetUILang('hi')}
              >
                हिन्दी (UI)
              </button>
            </div>
          </div>

          {/* Offline Bible Downloads */}
          <div className="card" style={{ padding: '18px 20px' }}>
            <h3 style={{ margin: '0 0 4px', fontSize: 16 }}>{copy.offlineDownloadsTitle}</h3>
            <p style={{ margin: '0 0 14px', fontSize: 13, color: 'var(--text-secondary)' }}>
              {copy.offlineDownloadsSub}
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {HINDI_TRANSLATIONS.map((tr) => {
                const meta = offlineMetas[tr.id];
                const isDl = downloadingId === tr.id;
                return (
                  <div
                    key={tr.id}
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
                          {tr.shortName} • {getTranslationDisplayName(tr, uiLang)}
                        </div>
                        <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 2 }}>
                          {meta
                            ? `${meta.verseCount.toLocaleString()} ${uiLang === 'hi' ? 'वचन' : 'verses'} • ${(meta.sizeBytes / 1048576).toFixed(1)} MB ${meta.version === 2 ? copy.richIncluded : ''} ✓`
                            : isDl
                              ? downloadStatus
                              : tr.id === 'HINIRV'
                                ? copy.inbuiltRichDesc
                                : copy.all66Desc}
                        </div>
                      </div>
                      {meta ? (
                        <button
                          className="btn-secondary"
                          style={{ padding: '6px 12px', fontSize: 12, color: 'var(--danger)' }}
                          onClick={() => onDeletePack(tr.id)}
                        >
                          <Trash2 size={14} /> {copy.remove}
                        </button>
                      ) : (
                        <button
                          className="btn-primary"
                          style={{ padding: '7px 14px', fontSize: 12.5 }}
                          disabled={!!downloadingId}
                          onClick={() => onDownloadPack(tr.id)}
                        >
                          <Download size={14} /> {isDl ? `${downloadProgress}%` : copy.download}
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
                {copy.cachedChapters(cachedChapterCount)}
              </span>
              <button className="btn-ghost" style={{ fontSize: 12.5 }} onClick={onClearChapterCache}>
                {copy.clearChapterCache}
              </button>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 8, paddingTop: 10, borderTop: '1px solid var(--border-subtle)' }}>
              <span style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                {copy.cachedAI(aiCacheCount)}
              </span>
              <button
                className="btn-ghost"
                style={{ fontSize: 12.5 }}
                disabled={aiCacheCount === 0}
                onClick={onClearAICache}
              >
                {copy.clearAICache}
              </button>
            </div>
          </div>

          {/* Theme Quick Switch */}
          <div className="card" style={{ padding: '18px 20px' }}>
            <h3 style={{ margin: '0 0 12px', fontSize: 16 }}>{copy.themeTitle}</h3>
            <div className="theme-grid" style={{ marginBottom: 0 }}>
              {(
                [
                  { id: 'light', label: copy.themeLight, bg: '#FAF8F5', ink: '#1F1C18' },
                  { id: 'sepia', label: copy.themeSepia, bg: '#F4ECDA', ink: '#35291C' },
                  { id: 'dark', label: copy.themeDark, bg: '#1A1A1E', ink: '#F2EEE7' },
                  { id: 'oled', label: copy.themeOled, bg: '#000000', ink: '#F0ECE5' },
                ] as { id: ThemeMode; label: string; bg: string; ink: string }[]
              ).map((th) => (
                <button
                  key={th.id}
                  className={`theme-swatch-btn ${settings.theme === th.id ? 'active' : ''}`}
                  style={{ background: th.bg, color: th.ink }}
                  onClick={() => onUpdateSettings({ theme: th.id })}
                >
                  <span style={{ fontFamily: 'var(--font-serif)', fontSize: 18, fontWeight: 700 }}>{glyph}</span>
                  <span>{th.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Backup & Restore */}
          <div className="card" style={{ padding: '18px 20px' }}>
            <h3 style={{ margin: '0 0 4px', fontSize: 16 }}>{copy.backupTitle}</h3>
            <p style={{ margin: '0 0 14px', fontSize: 13, color: 'var(--text-secondary)' }}>
              {copy.backupSub}
            </p>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button className="btn-secondary" onClick={onExportBackup}>
                <Download size={16} /> {copy.exportBackup}
              </button>
              <button className="btn-secondary" onClick={() => fileRef.current?.click()}>
                <Upload size={16} /> {copy.importBackup}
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
            <h3 style={{ margin: '0 0 8px', fontSize: 16 }}>{copy.aboutTitle}</h3>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.6, margin: '0 0 10px' }}>
              {copy.aboutSub}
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
              <CheckCircle2 size={13} color="var(--success)" /> {copy.privacyNote}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
