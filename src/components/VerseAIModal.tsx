import { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  RefreshCw,
  Send,
  Share2,
  Sparkles,
  StickyNote,
  WifiOff,
  X,
} from 'lucide-react';
import {
  AIChatTurn,
  askVerseAI,
  ExplainLang,
  ExplainMode,
  stripMarkdownForShare,
} from '../services/aiService';
import { UI_COPY } from '../services/i18n';
import { UILang } from '../types/bible';

interface Props {
  uiLang: UILang;
  bookId: string;
  chapter: number;
  verse: string | number;
  reference: string;
  verseText: string;
  translationName: string;
  onSaveToNote: (text: string) => void;
  onClose: () => void;
  onToast: (msg: string) => void;
}

const MODES: { id: Exclude<ExplainMode, 'followup'>; label: Record<ExplainLang, string> }[] = [
  { id: 'meaning', label: { hi: 'सरल अर्थ', hinglish: 'Saral Arth', en: 'Meaning' } },
  { id: 'context', label: { hi: 'संदर्भ', hinglish: 'Sandarbh', en: 'Context' } },
  { id: 'apply', label: { hi: 'जीवन में लागू', hinglish: 'Apply', en: 'Apply' } },
  { id: 'crossref', label: { hi: 'संबद्ध वचन', hinglish: 'Related', en: 'Related' } },
  { id: 'prayer', label: { hi: 'प्रार्थना', hinglish: 'Prarthna', en: 'Prayer' } },
];

const LANGS: { id: ExplainLang; label: string }[] = [
  { id: 'hi', label: 'हिन्दी' },
  { id: 'hinglish', label: 'Hinglish' },
  { id: 'en', label: 'English' },
];

const LANG_PREF_KEY = 'vachan_ai_lang_v1';

function loadLangPref(): ExplainLang {
  try {
    const val = localStorage.getItem(LANG_PREF_KEY);
    if (val === 'hi' || val === 'hinglish' || val === 'en') return val;
  } catch {
    // noop
  }
  return 'hi';
}

function renderInlineBold(text: string) {
  const parts = text.split(/(\*\*.*?\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return <strong key={idx}>{part.slice(2, -2)}</strong>;
    }
    return <span key={idx}>{part}</span>;
  });
}

function FormattedAnswer({ text }: { text: string }) {
  const lines = text.split('\n');
  return (
    <div className="ai-formatted">
      {lines.map((raw, i) => {
        const line = raw.trim();
        if (!line) return <div key={i} style={{ height: 6 }} />;
        if (/^#{1,4}\s+/.test(line)) {
          return (
            <h4 key={i} className="ai-heading">
              {renderInlineBold(line.replace(/^#{1,4}\s+/, ''))}
            </h4>
          );
        }
        if (/^[-•*]\s+/.test(line)) {
          return (
            <div key={i} className="ai-bullet">
              <span className="ai-bullet-dot">•</span>
              <span>{renderInlineBold(line.replace(/^[-•*]\s+/, ''))}</span>
            </div>
          );
        }
        const numMatch = line.match(/^(\d+[.)])\s+(.*)$/);
        if (numMatch) {
          return (
            <div key={i} className="ai-bullet">
              <span className="ai-bullet-num">{numMatch[1]}</span>
              <span>{renderInlineBold(numMatch[2])}</span>
            </div>
          );
        }
        return (
          <p key={i} className="ai-para">
            {renderInlineBold(line)}
          </p>
        );
      })}
    </div>
  );
}

export function VerseAIModal({
  uiLang,
  bookId,
  chapter,
  verse,
  reference,
  verseText,
  translationName,
  onSaveToNote,
  onClose,
  onToast,
}: Props) {
  const copy = UI_COPY[uiLang];
  const [language, setLanguage] = useState<ExplainLang>(() => loadLangPref());
  const [mode, setMode] = useState<Exclude<ExplainMode, 'followup'>>('meaning');
  const [answer, setAnswer] = useState('');
  const [fromCache, setFromCache] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<{ code: string; message: string } | null>(null);

  const [question, setQuestion] = useState('');
  const [followups, setFollowups] = useState<AIChatTurn[]>([]);
  const [chatLoading, setChatLoading] = useState(false);
  const bodyEndRef = useRef<HTMLDivElement | null>(null);

  const handleLanguageChange = (next: ExplainLang) => {
    setLanguage(next);
    try {
      localStorage.setItem(LANG_PREF_KEY, next);
    } catch {
      // noop
    }
  };

  const loadExplanation = async (
    targetMode: Exclude<ExplainMode, 'followup'>,
    targetLang: ExplainLang,
    forceRefresh = false
  ) => {
    setLoading(true);
    setError(null);
    const res = await askVerseAI({
      bookId,
      chapter,
      verse,
      reference,
      verseText,
      translationName,
      mode: targetMode,
      language: targetLang,
      forceRefresh,
    });
    setLoading(false);
    if (res.ok) {
      setAnswer(res.answer);
      setFromCache(res.fromCache);
    } else {
      setAnswer('');
      setFromCache(false);
      setError({ code: res.code, message: res.message });
    }
  };

  useEffect(() => {
    void loadExplanation(mode, language, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bookId, chapter, verse, mode, language]);

  const handleAskFollowup = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const q = question.trim();
    if (!q || chatLoading) return;

    setQuestion('');
    const historyToSend: AIChatTurn[] = [
      ...(answer ? [{ role: 'assistant' as const, text: answer }] : []),
      ...followups,
    ];
    setFollowups((prev) => [...prev, { role: 'user', text: q }]);
    setChatLoading(true);

    setTimeout(() => bodyEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 60);

    const res = await askVerseAI({
      bookId,
      chapter,
      verse,
      reference,
      verseText,
      translationName,
      mode: 'followup',
      language,
      question: q,
      history: historyToSend,
    });

    setChatLoading(false);
    if (res.ok) {
      setFollowups((prev) => [...prev, { role: 'assistant', text: res.answer }]);
    } else {
      setFollowups((prev) => [
        ...prev,
        { role: 'assistant', text: res.message },
      ]);
    }
    setTimeout(() => bodyEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 60);
  };

  const buildShareText = () => {
    const clean = stripMarkdownForShare(answer);
    return `✨ ${reference} — वचन AI व्याख्या\n\n“${verseText}”\n\n${clean}`;
  };

  const handleCopy = () => {
    if (!answer) return;
    navigator.clipboard?.writeText(buildShareText());
    onToast(copy.aiCopiedToast);
  };

  const handleShare = async () => {
    if (!answer) return;
    const text = buildShareText();
    if (navigator.share) {
      try {
        await navigator.share({ title: `${reference} — वचन AI`, text });
        return;
      } catch {
        // fallback copy
      }
    }
    handleCopy();
  };

  const handleSaveNote = () => {
    if (!answer) return;
    const clean = stripMarkdownForShare(answer);
    onSaveToNote(clean);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-sheet wide ai-modal-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="modal-handle" />
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span className="ai-header-badge">
              <Sparkles size={15} />
            </span>
            <div>
              <h2 className="modal-title" style={{ lineHeight: 1.15 }}>
                {copy.aiTitle}
              </h2>
              <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{reference}</div>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            {answer && !loading && (
              <button
                className="icon-btn"
                title={copy.aiNewAnswer}
                onClick={() => void loadExplanation(mode, language, true)}
              >
                <RefreshCw size={16} />
              </button>
            )}
            <button className="icon-btn" onClick={onClose} aria-label={copy.close}>
              <X size={20} />
            </button>
          </div>
        </div>

        <div className="modal-body" style={{ paddingBottom: 14, scrollPaddingTop: 12 }}>
          {/* Selected Verse Preview */}
          <div className="ai-verse-box">
            <div className="ai-verse-ref">{reference}</div>
            <div className="ai-verse-text">
              “{verseText.length > 260 ? `${verseText.slice(0, 260)}…` : verseText}”
            </div>
          </div>

          {/* Language Switcher */}
          <div className="ai-controls-row">
            <div className="ai-lang-switch">
              {LANGS.map((l) => (
                <button
                  key={l.id}
                  className={`ai-lang-btn ${language === l.id ? 'active' : ''}`}
                  onClick={() => handleLanguageChange(l.id)}
                >
                  {l.label}
                </button>
              ))}
            </div>
            {fromCache && !loading && (
              <span className="ai-cached-pill">
                <CheckCircle2 size={12} /> {copy.aiSavedOffline}
              </span>
            )}
          </div>

          {/* Quick Explanation Mode Chips */}
          <div className="ai-mode-strip hide-scrollbar">
            {MODES.map((m) => (
              <button
                key={m.id}
                className={`pill-chip ${mode === m.id ? 'active' : ''}`}
                onClick={() => setMode(m.id)}
              >
                {m.label[language]}
              </button>
            ))}
          </div>

          {/* Explanation Area */}
          {loading ? (
            <div className="ai-answer-card">
              <div className="ai-thinking">
                <Sparkles size={16} />
                <span>
                  {language === 'en'
                    ? 'Preparing verse explanation...'
                    : language === 'hinglish'
                      ? 'Vachan ka arth taiyaar ho raha hai...'
                      : 'इस वचन का सरल अर्थ तैयार हो रहा है...'}
                </span>
              </div>
              <div className="skeleton" style={{ height: 18, width: '42%', marginBottom: 10 }} />
              <div className="skeleton" style={{ height: 15, width: '100%', marginBottom: 7 }} />
              <div className="skeleton" style={{ height: 15, width: '94%', marginBottom: 7 }} />
              <div className="skeleton" style={{ height: 15, width: '82%', marginBottom: 14 }} />
              <div className="skeleton" style={{ height: 18, width: '36%', marginBottom: 10 }} />
              <div className="skeleton" style={{ height: 15, width: '96%', marginBottom: 7 }} />
              <div className="skeleton" style={{ height: 15, width: '88%' }} />
            </div>
          ) : error ? (
            <div className="ai-error-card">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, marginBottom: 6 }}>
                {error.code === 'OFFLINE' ? <WifiOff size={17} /> : <Sparkles size={17} />}
                <span>
                  {error.code === 'OFFLINE'
                    ? copy.aiInternetNeeded
                    : error.code === 'MISSING_API_KEY'
                      ? copy.aiSetupNeeded
                      : copy.aiErrorTitle}
                </span>
              </div>
              <p style={{ margin: '0 0 12px', fontSize: 13.5, lineHeight: 1.55 }}>{error.message}</p>
              {error.code === 'MISSING_API_KEY' && (
                <div className="ai-setup-steps">
                  <div>1. Google AI Studio (<strong>aistudio.google.com/apikey</strong>) → Create API key</div>
                  <div>2. Vercel Dashboard → <strong>vachan-hindi-bible</strong> → Settings → Environment Variables</div>
                  <div>3. Key: <code>GEMINI_API_KEY</code> → Paste key → Save</div>
                  <div>4. Redeploy once on Vercel!</div>
                </div>
              )}
              {error.code !== 'MISSING_API_KEY' && (
                <button
                  className="btn-secondary"
                  style={{ marginTop: 6 }}
                  onClick={() => void loadExplanation(mode, language, true)}
                >
                  {copy.retry}
                </button>
              )}
            </div>
          ) : answer ? (
            <div className="ai-answer-card">
              <FormattedAnswer text={answer} />
              <div className="ai-answer-actions">
                <button className="btn-secondary" onClick={handleSaveNote}>
                  <StickyNote size={14} /> {copy.aiSaveToNote}
                </button>
                <button className="btn-secondary" onClick={handleCopy}>
                  <Copy size={14} /> {copy.copy}
                </button>
                <button className="btn-secondary" onClick={handleShare}>
                  <Share2 size={14} /> {copy.share}
                </button>
              </div>
            </div>
          ) : null}

          {/* Follow-up Conversation Bubbles */}
          {followups.length > 0 && (
            <div className="ai-chat-list">
              {followups.map((turn, idx) => (
                <div key={idx} className={`ai-chat-bubble ${turn.role}`}>
                  {turn.role === 'user' ? (
                    <span>{turn.text}</span>
                  ) : (
                    <FormattedAnswer text={turn.text} />
                  )}
                </div>
              ))}
              {chatLoading && (
                <div className="ai-chat-bubble assistant">
                  <div className="ai-thinking" style={{ marginBottom: 0 }}>
                    <Sparkles size={14} />
                    <span>{language === 'en' ? 'Thinking...' : 'उत्तर लिखा जा रहा है...'}</span>
                  </div>
                </div>
              )}
            </div>
          )}

          <div ref={bodyEndRef} />
        </div>

        {/* Sticky Follow-up Input Footer */}
        <form className="ai-input-footer" onSubmit={handleAskFollowup}>
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder={
              language === 'en'
                ? 'Ask anything about this verse...'
                : language === 'hinglish'
                  ? 'Is vachan ke baare mein kuch bhi poochhein...'
                  : 'इस वचन के बारे में अपना प्रश्न पूछें...'
            }
            disabled={chatLoading}
          />
          <button
            type="submit"
            className="ai-send-btn"
            disabled={!question.trim() || chatLoading}
            aria-label="प्रश्न भेजें"
          >
            <Send size={17} />
          </button>
        </form>
      </div>
    </div>
  );
}
