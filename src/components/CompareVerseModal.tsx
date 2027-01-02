import { useEffect, useState } from 'react';
import { Copy, X } from 'lucide-react';
import { TRANSLATIONS } from '../data/translations';
import { fetchChapter, getVerseText } from '../services/bibleApi';
import { getTranslationDisplayName, UI_COPY } from '../services/i18n';
import { TranslationId, UILang } from '../types/bible';

interface Props {
  uiLang: UILang;
  bookId: string;
  chapter: number;
  verse: number;
  reference: string;
  onClose: () => void;
  onToast: (msg: string) => void;
}

export function CompareVerseModal({ uiLang, bookId, chapter, verse, reference, onClose, onToast }: Props) {
  const copy = UI_COPY[uiLang];
  const [results, setResults] = useState<Partial<Record<TranslationId, string>>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    Promise.allSettled(
      TRANSLATIONS.map(async (t) => {
        const ch = await fetchChapter(t.id, bookId, chapter);
        return { id: t.id, text: getVerseText(ch, verse) };
      })
    ).then((settled) => {
      if (cancelled) return;
      const map: Partial<Record<TranslationId, string>> = {};
      for (const s of settled) {
        if (s.status === 'fulfilled' && s.value.text) {
          map[s.value.id] = s.value.text;
        }
      }
      setResults(map);
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [bookId, chapter, verse]);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-sheet wide" onClick={(e) => e.stopPropagation()}>
        <div className="modal-handle" />
        <div className="modal-header">
          <h2 className="modal-title">
            {copy.compareVerseTitle} — {reference}
          </h2>
          <button className="icon-btn" onClick={onClose} aria-label={copy.close}>
            <X size={20} />
          </button>
        </div>
        <div className="modal-body">
          {loading ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {[1, 2, 3].map((i) => (
                <div key={i} className="skeleton" style={{ height: 76 }} />
              ))}
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {TRANSLATIONS.map((t) => {
                const text = results[t.id];
                if (!text) return null;
                return (
                  <div
                    key={t.id}
                    style={{
                      padding: '14px 16px',
                      borderRadius: 'var(--radius-md)',
                      background: 'var(--bg-subtle)',
                      border: '1px solid var(--border)',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        marginBottom: 6,
                      }}
                    >
                      <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--accent)' }}>
                        {t.shortName} • {getTranslationDisplayName(t, uiLang)}
                      </div>
                      <button
                        className="icon-btn"
                        style={{ width: 28, height: 28 }}
                        onClick={() => {
                          navigator.clipboard?.writeText(`“${text}” — ${reference} (${t.shortName})`);
                          onToast(copy.toastCopiedVerse);
                        }}
                        title={copy.copy}
                      >
                        <Copy size={14} />
                      </button>
                    </div>
                    <div style={{ fontFamily: 'var(--font-serif)', fontSize: 16.5, lineHeight: 1.7 }}>
                      {text}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
