import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Columns2,
  Copy,
  GitCompare,
  Headphones,
  Image as ImageIcon,
  MessageSquarePlus,
  Share2,
  Sparkles,
  StickyNote,
  X,
} from 'lucide-react';
import {
  AppSettings,
  BookmarkEntry,
  ChapterContentItem,
  ChapterData,
  ChapterFootnote,
  HighlightColor,
  HighlightEntry,
  NoteEntry,
  TranslationId,
  VerseContentPart,
} from '../types/bible';
import { getBookById, getNextChapter, getPrevChapter } from '../data/books';
import { TRANSLATION_MAP } from '../data/translations';
import { getChapterVerses, needsSpaceBetween } from '../services/bibleApi';

interface Props {
  chapter: ChapterData | null;
  compareChapter: ChapterData | null;
  loading: boolean;
  error: string | null;
  bookId: string;
  chapterNum: number;
  targetVerse?: number;
  settings: AppSettings;
  highlights: Record<string, HighlightEntry>;
  bookmarks: Record<string, BookmarkEntry>;
  notes: NoteEntry[];
  isChapterRead: boolean;
  audioOpen: boolean;
  onRetry: () => void;
  onOpenBookPicker: () => void;
  onOpenVersionPicker: (mode: 'primary' | 'compare') => void;
  onOpenAppearance: () => void;
  onToggleAudio: () => void;
  onNavigate: (bookId: string, chapter: number) => void;
  onToggleChapterRead: () => void;
  onSetHighlight: (verses: { number: number; text: string }[], color: HighlightColor | null) => void;
  onToggleBookmark: (verse: number, text: string) => void;
  onOpenNoteEditor: (verse: number, text: string) => void;
  onOpenVerseCard: (text: string, reference: string) => void;
  onOpenCompareVerse: (verse: number, reference: string) => void;
  onOpenAI: (verse: string | number, text: string, reference: string) => void;
  onOverlayOpen: (id: string, closeFn: () => void) => void;
  onOverlayClose: (id: string) => void;
  onToast: (msg: string) => void;
}

const HL_COLORS: { id: HighlightColor; swatch: string; label: string }[] = [
  { id: 'yellow', swatch: 'var(--hl-yellow-swatch)', label: 'पीला' },
  { id: 'green', swatch: 'var(--hl-green-swatch)', label: 'हरा' },
  { id: 'blue', swatch: 'var(--hl-blue-swatch)', label: 'नीला' },
  { id: 'pink', swatch: 'var(--hl-pink-swatch)', label: 'गुलाबी' },
  { id: 'purple', swatch: 'var(--hl-purple-swatch)', label: 'बैंगनी' },
];

export function ReaderView({
  chapter,
  compareChapter,
  loading,
  error,
  bookId,
  chapterNum,
  targetVerse,
  settings,
  highlights,
  bookmarks,
  notes,
  isChapterRead,
  audioOpen,
  onRetry,
  onOpenBookPicker,
  onOpenVersionPicker,
  onOpenAppearance,
  onToggleAudio,
  onNavigate,
  onToggleChapterRead,
  onSetHighlight,
  onToggleBookmark,
  onOpenNoteEditor,
  onOpenVerseCard,
  onOpenCompareVerse,
  onOpenAI,
  onOverlayOpen,
  onOverlayClose,
  onToast,
}: Props) {
  const [selectedVerses, setSelectedVerses] = useState<number[]>([]);
  const [activeFootnote, setActiveFootnote] = useState<ChapterFootnote | null>(null);
  const topRef = useRef<HTMLDivElement | null>(null);

  const book = getBookById(bookId);
  const primaryMeta = TRANSLATION_MAP[settings.translationId];
  const compareMeta = settings.compareTranslationId ? TRANSLATION_MAP[settings.compareTranslationId] : null;
  const prevRef = getPrevChapter(bookId, chapterNum);
  const nextRef = getNextChapter(bookId, chapterNum);

  const noteVerseSet = useMemo(() => {
    const s = new Set<number>();
    const prefix = `${bookId}:${chapterNum}:`;
    for (const n of notes) {
      if (n.key.startsWith(prefix)) s.add(n.verse);
    }
    return s;
  }, [notes, bookId, chapterNum]);

  useEffect(() => {
    setSelectedVerses([]);
    setActiveFootnote(null);
  }, [bookId, chapterNum, settings.translationId]);

  useEffect(() => {
    if (!targetVerse || loading || !chapter) return;
    const timer = setTimeout(() => {
      const el = document.getElementById(`v-${targetVerse}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setSelectedVerses([targetVerse]);
      }
    }, 120);
    return () => clearTimeout(timer);
  }, [targetVerse, loading, chapter]);

  useEffect(() => {
    if (!targetVerse && !loading) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [bookId, chapterNum, targetVerse, loading]);

  const toggleVerse = (vNum: number) => {
    setSelectedVerses((prev) =>
      prev.includes(vNum) ? prev.filter((x) => x !== vNum) : [...prev, vNum].sort((a, b) => a - b)
    );
  };

  const verseTextMap = useMemo(() => {
    const map = new Map<number, string>();
    if (chapter) {
      for (const v of getChapterVerses(chapter)) {
        map.set(v.number, v.text);
      }
    }
    return map;
  }, [chapter]);

  const selectedRefLabel = useMemo(() => {
    if (selectedVerses.length === 0) return '';
    const bookName = book?.nameHi || bookId;
    if (selectedVerses.length === 1) return `${bookName} ${chapterNum}:${selectedVerses[0]}`;
    const sorted = [...selectedVerses].sort((a, b) => a - b);
    const isContiguous = sorted.every((v, i) => i === 0 || v === sorted[i - 1] + 1);
    if (isContiguous) return `${bookName} ${chapterNum}:${sorted[0]}-${sorted[sorted.length - 1]}`;
    return `${bookName} ${chapterNum}:${sorted.join(', ')}`;
  }, [selectedVerses, book, bookId, chapterNum]);

  const selectedCombinedText = useMemo(() => {
    return selectedVerses
      .map((v) => verseTextMap.get(v) || '')
      .filter(Boolean)
      .join(' ');
  }, [selectedVerses, verseTextMap]);

  const firstSelectedKey = selectedVerses.length > 0 ? `${bookId}:${chapterNum}:${selectedVerses[0]}` : '';
  const activeHighlightColor =
    selectedVerses.length === 1 && firstSelectedKey ? highlights[firstSelectedKey]?.color : undefined;
  const isFirstBookmarked = !!(firstSelectedKey && bookmarks[firstSelectedKey]);

  const handleCopy = () => {
    const text = `“${selectedCombinedText}” — ${selectedRefLabel} (${primaryMeta.shortName})`;
    navigator.clipboard?.writeText(text);
    onToast('वचन कॉपी किया गया!');
    setSelectedVerses([]);
  };

  const handleShare = async () => {
    const text = `“${selectedCombinedText}”\n— ${selectedRefLabel} (${primaryMeta.name})`;
    if (navigator.share) {
      try {
        await navigator.share({ title: selectedRefLabel, text });
        return;
      } catch {
        // fallback below
      }
    }
    handleCopy();
  };

  const footnoteMap = useMemo(() => {
    const m = new Map<number, ChapterFootnote>();
    for (const f of chapter?.footnotes || []) {
      m.set(f.noteId, f);
    }
    return m;
  }, [chapter]);

  const renderParts = (parts: VerseContentPart[]) => {
    // Infer continuous red-letter styling when a non-red chunk sits strictly between two wordsOfJesus chunks in the same verse
    let firstJesusIdx = -1;
    let lastJesusIdx = -1;
    parts.forEach((p, i) => {
      if (typeof p === 'object' && p !== null && 'wordsOfJesus' in p && p.wordsOfJesus) {
        if (firstJesusIdx === -1) firstJesusIdx = i;
        lastJesusIdx = i;
      }
    });

    let lastText = '';
    let isStartOfLine = true;

    return parts.map((part, idx) => {
      if (typeof part === 'string') {
        const space = lastText && !isStartOfLine && needsSpaceBetween(lastText, part) ? ' ' : '';
        lastText = part;
        isStartOfLine = false;
        const inheritJesus =
          settings.showRedLetters &&
          firstJesusIdx !== -1 &&
          idx > firstJesusIdx &&
          idx < lastJesusIdx &&
          !/[“”"]/.test(part);
        return (
          <span key={idx} className={inheritJesus ? 'jesus-words' : undefined}>
            {space}
            {part}
          </span>
        );
      }
      if ('lineBreak' in part) {
        isStartOfLine = true;
        return <br key={idx} />;
      }
      if ('noteId' in part) {
        if (!settings.showFootnotes) return null;
        const fn = footnoteMap.get(part.noteId);
        if (!fn) return null;
        return (
          <button
            key={idx}
            className="footnote-ref"
            onClick={(e) => {
              e.stopPropagation();
              setActiveFootnote(fn);
              onOverlayOpen('footnote', () => setActiveFootnote(null));
            }}
            title="पाद-टिप्पणी देखें"
          >
            {fn.caller || '+'}
          </button>
        );
      }
      const space = lastText && !isStartOfLine && needsSpaceBetween(lastText, part.text) ? ' ' : '';
      const cls: string[] = [];
      if (part.wordsOfJesus && settings.showRedLetters) cls.push('jesus-words');
      // Only apply poetry indentation at the start of a line so footnotes/punctuation stay inline!
      if (isStartOfLine && part.poem === 1) cls.push('poem-indent-1');
      if (isStartOfLine && part.poem && part.poem >= 2) cls.push('poem-indent-2');
      lastText = part.text;
      isStartOfLine = false;
      return (
        <span key={idx} className={cls.length ? cls.join(' ') : undefined}>
          {space}
          {part.text}
        </span>
      );
    });
  };

  const renderStandardContent = (items: ChapterContentItem[]) => {
    const isVerseMode = settings.readLayout === 'verse';

    return items.map((item, idx) => {
      if (item.type === 'heading') {
        if (!settings.showHeadings) return null;
        const text = item.content.map((c) => (typeof c === 'string' ? c : c.text)).join('');
        return (
          <h3 key={`h-${idx}`} className="scripture-heading">
            {text}
          </h3>
        );
      }
      if (item.type === 'hebrew_subtitle') {
        if (!settings.showHeadings) return null;
        const text = item.content.map((c) => (typeof c === 'string' ? c : c.text)).join('');
        return (
          <div key={`sub-${idx}`} className="scripture-subtitle">
            {text}
          </div>
        );
      }
      if (item.type === 'line_break') {
        return isVerseMode ? null : <div key={`br-${idx}`} className="scripture-p-break" />;
      }
      const vNum = item.number;
      const vKey = `${bookId}:${chapterNum}:${vNum}`;
      const hl = highlights[vKey];
      const isSelected = selectedVerses.includes(vNum);
      const isBookmarked = !!bookmarks[vKey];
      const hasNote = noteVerseSet.has(vNum);

      const classes = [
        isVerseMode ? 'verse-row' : 'verse-span',
        hl ? `hl-${hl.color}` : '',
        isSelected ? 'selected' : '',
      ]
        .filter(Boolean)
        .join(' ');

      return (
        <span key={`v-${vNum}`} id={`v-${vNum}`} className={classes} onClick={() => toggleVerse(vNum)}>
          {settings.showVerseNumbers && <span className="verse-num">{vNum}</span>}
          {renderParts(item.content)}
          {isBookmarked && (
            <span className="verse-badge-icon" title="बुकमार्क">
              <Bookmark size={11} fill="currentColor" />
            </span>
          )}
          {hasNote && (
            <span className="verse-badge-icon" title="नोट">
              <StickyNote size={11} />
            </span>
          )}
          {!isVerseMode && ' '}
        </span>
      );
    });
  };

  const renderCompareContent = () => {
    if (!chapter || !compareChapter || !compareMeta) return null;
    const primaryMap = new Map<number, VerseContentPart[]>();
    const secondaryMap = new Map<number, VerseContentPart[]>();
    for (const item of chapter.content) {
      if (item.type === 'verse') primaryMap.set(item.number, item.content);
    }
    for (const item of compareChapter.content) {
      if (item.type === 'verse') secondaryMap.set(item.number, item.content);
    }
    const allNums = Array.from(new Set([...primaryMap.keys(), ...secondaryMap.keys()])).sort((a, b) => a - b);

    return (
      <div>
        <div className="compare-headers">
          <div>
            {primaryMeta.shortName} • {primaryMeta.name}
          </div>
          <div>
            {compareMeta.shortName} • {compareMeta.name}
          </div>
        </div>
        {allNums.map((num) => {
          const pParts = primaryMap.get(num);
          const sParts = secondaryMap.get(num);
          const vKey = `${bookId}:${chapterNum}:${num}`;
          const hl = highlights[vKey];
          const isSelected = selectedVerses.includes(num);
          return (
            <div
              key={num}
              id={`v-${num}`}
              className={`compare-row ${isSelected ? 'selected' : ''} ${hl ? `hl-${hl.color}` : ''}`}
              onClick={() => toggleVerse(num)}
            >
              <div>
                <div className="compare-cell-label">{primaryMeta.shortName}</div>
                {settings.showVerseNumbers && <span className="verse-num">{num}</span>}
                <span>{pParts ? renderParts(pParts) : '—'}</span>
              </div>
              <div style={{ color: 'var(--text-secondary)' }}>
                <div className="compare-cell-label">{compareMeta.shortName}</div>
                {settings.showVerseNumbers && <span className="verse-num">{num}</span>}
                <span>{sParts ? renderParts(sParts) : '—'}</span>
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div ref={topRef} className="fade-in">
      {/* Sticky Reader Toolbar */}
      <header className="reader-toolbar">
        <div className="reader-toolbar-left">
          <button className="selector-pill" onClick={onOpenBookPicker} title="पुस्तक और अध्याय बदलें">
            <span>
              {book?.nameHi || bookId} {chapterNum}
            </span>
            <ChevronDown size={15} />
          </button>
          <button
            className="selector-pill version"
            onClick={() => onOpenVersionPicker('primary')}
            title="बाइबल संस्करण बदलें"
          >
            {primaryMeta.shortName}
          </button>
        </div>

        <div className="reader-toolbar-right">
          <button
            className={`icon-btn ${settings.compareTranslationId ? 'active' : ''}`}
            onClick={() => onOpenVersionPicker('compare')}
            title="समानांतर तुलना (Compare)"
          >
            <Columns2 size={19} />
          </button>
          <button
            className={`icon-btn ${audioOpen ? 'active' : ''}`}
            onClick={onToggleAudio}
            title="ऑडियो बाइबल सुनें"
          >
            <Headphones size={19} />
          </button>
          <button className="icon-btn" onClick={onOpenAppearance} title="फ़ॉन्ट और थीम (Aa)">
            <span style={{ fontFamily: 'var(--font-serif)', fontWeight: 700, fontSize: 16 }}>Aa</span>
          </button>
        </div>
      </header>

      {/* Main Reader Body */}
      <main className={`reader-wrap ${settings.compareTranslationId ? 'compare' : ''}`}>
        <div className="chapter-header">
          <div className="chapter-eyebrow">
            {book?.testament === 'OT' ? 'पुराना नियम' : 'नया नियम'} • {book?.nameEn}
          </div>
          <h1 className="chapter-title">
            {book?.nameHi} {chapterNum}
          </h1>
          <div className="chapter-meta">
            {primaryMeta.name} ({primaryMeta.shortName})
            {compareMeta ? `  ⇄  ${compareMeta.name} (${compareMeta.shortName})` : ''}
          </div>
        </div>

        {loading ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14, paddingTop: 12 }}>
            <div className="skeleton" style={{ height: 26, width: '48%' }} />
            <div className="skeleton" style={{ height: 20, width: '100%' }} />
            <div className="skeleton" style={{ height: 20, width: '96%' }} />
            <div className="skeleton" style={{ height: 20, width: '92%' }} />
            <div className="skeleton" style={{ height: 20, width: '100%' }} />
            <div className="skeleton" style={{ height: 20, width: '84%' }} />
            <div className="skeleton" style={{ height: 26, width: '40%', marginTop: 16 }} />
            <div className="skeleton" style={{ height: 20, width: '98%' }} />
            <div className="skeleton" style={{ height: 20, width: '90%' }} />
            <div className="skeleton" style={{ height: 20, width: '95%' }} />
          </div>
        ) : error ? (
          <div className="empty-state">
            <h3>अध्याय लोड नहीं हो सका</h3>
            <p>{error}</p>
            <button className="btn-primary" onClick={onRetry}>
              पुनः प्रयास करें
            </button>
          </div>
        ) : chapter ? (
          <article
            className={`scripture-body ${settings.fontFamily === 'sans' ? 'sans' : ''}`}
            style={{
              fontSize: `${settings.fontSize}px`,
              lineHeight: settings.lineHeight,
            }}
          >
            {settings.compareTranslationId && compareChapter
              ? renderCompareContent()
              : renderStandardContent(chapter.content)}
          </article>
        ) : null}

        {/* Chapter Footer Navigation */}
        {!loading && !error && chapter && (
          <footer className="chapter-footer">
            <button
              className={`mark-read-btn ${isChapterRead ? 'done' : ''}`}
              onClick={onToggleChapterRead}
            >
              <CheckCircle2 size={18} />
              {isChapterRead ? 'पढ़ा हुआ चिह्नित ✓' : 'इस अध्याय को पढ़ा हुआ चिह्नित करें'}
            </button>

            <div className="chapter-nav-row">
              <button
                className="chapter-nav-btn"
                disabled={!prevRef}
                onClick={() => prevRef && onNavigate(prevRef.bookId, prevRef.chapter)}
              >
                <ChevronLeft size={18} />
                {prevRef ? `${getBookById(prevRef.bookId)?.shortHi} ${prevRef.chapter}` : 'प्रारंभ'}
              </button>
              <button
                className="chapter-nav-btn"
                disabled={!nextRef}
                onClick={() => nextRef && onNavigate(nextRef.bookId, nextRef.chapter)}
              >
                {nextRef ? `${getBookById(nextRef.bookId)?.shortHi} ${nextRef.chapter}` : 'समाप्त'}
                <ChevronRight size={18} />
              </button>
            </div>

            <div className="chapter-attribution">
              {primaryMeta.name} • {primaryMeta.publisher} ({primaryMeta.licenseName})
            </div>
          </footer>
        )}
      </main>

      {/* Footnote Popover Sheet */}
      {activeFootnote && (
        <div
          className="modal-backdrop"
          onClick={() => {
            setActiveFootnote(null);
            onOverlayClose('footnote');
          }}
        >
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 460 }}>
            <div className="modal-handle" />
            <div className="modal-header">
              <h2 className="modal-title">
                पाद-टिप्पणी{' '}
                {activeFootnote.reference
                  ? `(${book?.shortHi} ${activeFootnote.reference.chapter}:${activeFootnote.reference.verse})`
                  : ''}
              </h2>
              <button
                className="icon-btn"
                onClick={() => {
                  setActiveFootnote(null);
                  onOverlayClose('footnote');
                }}
              >
                <X size={20} />
              </button>
            </div>
            <div className="modal-body">
              <p style={{ fontFamily: 'var(--font-serif)', fontSize: 16.5, lineHeight: 1.7, margin: 0 }}>
                {activeFootnote.text}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Multi-Verse Selection Action Bar */}
      {selectedVerses.length > 0 && (
        <div className="verse-action-bar">
          <div className="vab-header">
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {selectedRefLabel}
              {selectedVerses.length > 1 ? ` (${selectedVerses.length} वचन)` : ''}
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
              <button
                className="vab-ai-pill"
                onClick={() => {
                  const verseKey =
                    selectedVerses.length === 1
                      ? selectedVerses[0]
                      : `${selectedVerses[0]}-${selectedVerses[selectedVerses.length - 1]}`;
                  onOpenAI(verseKey, selectedCombinedText, selectedRefLabel);
                  setSelectedVerses([]);
                }}
              >
                <Sparkles size={13} />
                <span>AI अर्थ</span>
              </button>
              <button
                className="icon-btn"
                style={{ width: 28, height: 28 }}
                onClick={() => setSelectedVerses([])}
                aria-label="चयन रद्द करें"
              >
                <X size={16} />
              </button>
            </div>
          </div>

          <div className="hl-swatches">
            {HL_COLORS.map((c) => {
              const isAct = activeHighlightColor === c.id;
              return (
                <button
                  key={c.id}
                  className={`hl-swatch ${isAct ? 'active' : ''}`}
                  style={{ background: c.swatch }}
                  title={`${c.label} हाइलाइट`}
                  onClick={() => {
                    const payload = selectedVerses.map((v) => ({
                      number: v,
                      text: verseTextMap.get(v) || '',
                    }));
                    onSetHighlight(payload, isAct ? null : c.id);
                    onToast(isAct ? 'हाइलाइट हटाया गया' : 'वचन हाइलाइट किया गया');
                    setSelectedVerses([]);
                  }}
                >
                  {isAct && <Check size={15} color="#1F1C18" strokeWidth={3} />}
                </button>
              );
            })}
            {activeHighlightColor && (
              <button
                className="btn-ghost"
                style={{ fontSize: 12, padding: '4px 8px' }}
                onClick={() => {
                  const payload = selectedVerses.map((v) => ({
                    number: v,
                    text: verseTextMap.get(v) || '',
                  }));
                  onSetHighlight(payload, null);
                  onToast('हाइलाइट हटाया गया');
                  setSelectedVerses([]);
                }}
              >
                हटाएँ
              </button>
            )}
          </div>

          <div className="vab-actions">
            <button
              className={`vab-action-btn ${isFirstBookmarked ? 'active' : ''}`}
              onClick={() => {
                const v = selectedVerses[0];
                onToggleBookmark(v, verseTextMap.get(v) || '');
                setSelectedVerses([]);
              }}
            >
              <Bookmark size={17} fill={isFirstBookmarked ? 'currentColor' : 'none'} />
              <span>बुकमार्क</span>
            </button>
            <button
              className="vab-action-btn"
              onClick={() => {
                const v = selectedVerses[0];
                onOpenNoteEditor(v, verseTextMap.get(v) || '');
                setSelectedVerses([]);
              }}
            >
              <MessageSquarePlus size={17} />
              <span>नोट</span>
            </button>
            <button
              className="vab-action-btn"
              onClick={() => {
                onOpenVerseCard(selectedCombinedText, selectedRefLabel);
                setSelectedVerses([]);
              }}
            >
              <ImageIcon size={17} />
              <span>चित्र कार्ड</span>
            </button>
            {selectedVerses.length === 1 && (
              <button
                className="vab-action-btn"
                onClick={() => {
                  onOpenCompareVerse(selectedVerses[0], selectedRefLabel);
                  setSelectedVerses([]);
                }}
              >
                <GitCompare size={17} />
                <span>तुलना</span>
              </button>
            )}
            <button className="vab-action-btn" onClick={handleCopy}>
              <Copy size={17} />
              <span>कॉपी</span>
            </button>
            <button className="vab-action-btn" onClick={handleShare}>
              <Share2 size={17} />
              <span>साझा</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
