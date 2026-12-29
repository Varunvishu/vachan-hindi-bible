import { useEffect, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Copy,
  Download,
  Flame,
  Image as ImageIcon,
  Moon,
  Sparkles,
  Sun,
  WifiOff,
  X,
} from 'lucide-react';
import { getBookById } from '../data/books';
import { READING_PLANS } from '../data/plans';
import { getTodayVerseRef, GUIDED_TOPICS, GuidedTopic } from '../data/verseOfDay';
import { TRANSLATION_MAP } from '../data/translations';
import { fetchChapter, getVerseText } from '../services/bibleApi';
import {
  HighlightEntry,
  LastReadPosition,
  OfflinePackMeta,
  PlanProgress,
  ReadingStats,
  ThemeMode,
  TranslationId,
} from '../types/bible';

interface Props {
  translationId: TranslationId;
  stats: ReadingStats;
  lastRead: LastReadPosition;
  planProgress: Record<string, PlanProgress>;
  highlights: Record<string, HighlightEntry>;
  theme: ThemeMode;
  isOnline: boolean;
  offlineMeta: OfflinePackMeta | null;
  irvOfflineReady: boolean;
  offlineSyncing: boolean;
  offlineProgress: number;
  offlineStatus: string;
  onDownloadOffline: () => void;
  onToggleTheme: () => void;
  onOpenChapter: (bookId: string, chapter: number, verse?: number, replaceHistory?: boolean) => void;
  onOpenPlan: (planId: string) => void;
  onGoToPlans: () => void;
  onGoToYou: () => void;
  onOpenVerseCard: (text: string, reference: string) => void;
  onOpenAI: (bookId: string, chapter: number, verse: number, text: string, reference: string) => void;
  onOverlayOpen: (id: string, closeFn: () => void) => void;
  onOverlayClose: (id: string) => void;
  onToast: (msg: string) => void;
}

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'शुभ प्रभात';
  if (hour < 17) return 'शुभ दोपहर';
  return 'शुभ संध्या';
}

export function HomeView({
  translationId,
  stats,
  lastRead,
  planProgress,
  highlights,
  theme,
  isOnline,
  offlineMeta,
  irvOfflineReady,
  offlineSyncing,
  offlineProgress,
  offlineStatus,
  onDownloadOffline,
  onToggleTheme,
  onOpenChapter,
  onOpenPlan,
  onGoToPlans,
  onGoToYou,
  onOpenVerseCard,
  onOpenAI,
  onOverlayOpen,
  onOverlayClose,
  onToast,
}: Props) {
  const todayRef = getTodayVerseRef();
  const todayBook = getBookById(todayRef.bookId);
  const todayRefLabel = `${todayBook?.nameHi || todayRef.bookId} ${todayRef.chapter}:${todayRef.verse}`;
  const lastBook = getBookById(lastRead.bookId);

  const [votdText, setVotdText] = useState(todayRef.fallbackText);
  const [activeTopic, setActiveTopic] = useState<GuidedTopic | null>(null);
  const [topicVerses, setTopicVerses] = useState<{ bookId: string; chapter: number; verse: number; text: string }[]>([]);
  const [topicLoading, setTopicLoading] = useState(false);

  const activeTranslation = TRANSLATION_MAP[translationId];

  useEffect(() => {
    let cancelled = false;
    fetchChapter(translationId, todayRef.bookId, todayRef.chapter)
      .then((ch) => {
        if (cancelled) return;
        const txt = getVerseText(ch, todayRef.verse);
        if (txt) setVotdText(txt);
      })
      .catch(() => {
        // Keep curated Hindi fallback verse
      });
    return () => {
      cancelled = true;
    };
  }, [translationId, todayRef.bookId, todayRef.chapter, todayRef.verse]);

  const openTopic = async (topic: GuidedTopic) => {
    setActiveTopic(topic);
    onOverlayOpen('topic', () => setActiveTopic(null));
    setTopicLoading(true);
    setTopicVerses([]);
    const settled = await Promise.allSettled(
      topic.verses.map(async (v) => {
        const ch = await fetchChapter(translationId, v.bookId, v.chapter);
        return { ...v, text: getVerseText(ch, v.verse) };
      })
    );
    const list = settled
      .filter((s): s is PromiseFulfilledResult<{ bookId: string; chapter: number; verse: number; text: string }> => s.status === 'fulfilled' && !!s.value.text)
      .map((s) => s.value);
    setTopicVerses(list);
    setTopicLoading(false);
  };

  const closeTopic = () => {
    setActiveTopic(null);
    onOverlayClose('topic');
  };

  const recentHighlights = Object.values(highlights)
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, 3);

  const featuredPlans = READING_PLANS.slice(0, 4);

  const readPct = Math.min(100, Math.round((stats.chaptersRead.length / 1189) * 1000) / 10);

  return (
    <div className="page-container fade-up">
      {/* Header */}
      <header className="home-header">
        <div>
          <div className="home-greeting">{getGreeting()} • आपका दिन आशीषित हो</div>
          <h1 className="home-title">वचन</h1>
        </div>
        <div className="home-header-actions">
          <div className="streak-badge" title="लगातार पठन श्रृंखला">
            <Flame size={15} fill="currentColor" />
            <span>{stats.streak} दिन</span>
          </div>
          <button
            className="icon-btn"
            style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}
            onClick={onToggleTheme}
            title="थीम बदलें"
          >
            {theme === 'dark' || theme === 'oled' ? <Sun size={18} /> : <Moon size={18} />}
          </button>
        </div>
      </header>

      {/* Offline Mode / Auto-Sync Banner */}
      {offlineSyncing && (
        <div
          className="card"
          style={{
            padding: '12px 16px',
            marginBottom: 16,
            background: 'var(--accent-soft)',
            borderColor: 'rgba(181, 69, 52, 0.25)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12.5, fontWeight: 600 }}>
            <span>{offlineStatus || 'ऑफ़लाइन हिन्दी बाइबल तैयार हो रही है...'}</span>
            <span style={{ color: 'var(--accent)' }}>{offlineProgress}%</span>
          </div>
          <div className="progress-track" style={{ marginTop: 8, background: 'rgba(255,255,255,0.45)' }}>
            <div className="progress-fill" style={{ width: `${offlineProgress}%` }} />
          </div>
        </div>
      )}

      {!offlineSyncing && !isOnline && (
        <div
          className="card"
          style={{
            padding: '10px 14px',
            marginBottom: 16,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            fontSize: 12.5,
            fontWeight: 600,
            color: irvOfflineReady || offlineMeta ? 'var(--success)' : 'var(--accent)',
            borderColor: irvOfflineReady || offlineMeta ? 'rgba(47,125,85,0.35)' : 'rgba(181,69,52,0.35)',
          }}
        >
          <WifiOff size={16} />
          <span>
            {offlineMeta || irvOfflineReady
              ? 'ऑफ़लाइन मोड सक्रिय • 66 पुस्तकें आपके फ़ोन में उपलब्ध हैं'
              : 'आप ऑफ़लाइन हैं — इंटरनेट आने पर बाइबल अपने आप सहेज दी जाएगी'}
          </span>
        </div>
      )}

      {!offlineSyncing && isOnline && !offlineMeta && translationId !== 'HINIRV' && (
        <div
          className="card"
          style={{
            padding: '11px 14px',
            marginBottom: 16,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            fontSize: 12.5,
          }}
        >
          <span style={{ color: 'var(--text-secondary)' }}>
            <strong>{activeTranslation.shortName}</strong> को ऑफ़लाइन पढ़ने के लिए 1 बार डाउनलोड करें
          </span>
          <button
            className="btn-primary"
            style={{ padding: '6px 12px', fontSize: 12, whiteSpace: 'nowrap' }}
            onClick={onDownloadOffline}
          >
            <Download size={14} /> डाउनलोड
          </button>
        </div>
      )}

      {!offlineSyncing && isOnline && offlineMeta && (
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 5,
            fontSize: 11.5,
            fontWeight: 600,
            color: 'var(--success)',
            background: 'rgba(47, 125, 85, 0.1)',
            padding: '4px 10px',
            borderRadius: 99,
            marginBottom: 12,
          }}
        >
          <CheckCircle2 size={13} />
          <span>{activeTranslation.shortName} ऑफ़लाइन तैयार • 66 पुस्तकें</span>
        </div>
      )}

      {/* Verse of the Day Hero */}
      <section className="votd-card">
        <div className="votd-top">
          <span className="votd-badge">
            <Sparkles size={13} /> आज का वचन
          </span>
          <span className="votd-theme">{todayRef.theme}</span>
        </div>
        <blockquote className="votd-text">“{votdText}”</blockquote>
        <div className="votd-ref">
          — {todayRefLabel} ({activeTranslation.shortName})
        </div>
        <div className="votd-actions">
          <button
            className="votd-btn solid"
            onClick={() => onOpenChapter(todayRef.bookId, todayRef.chapter, todayRef.verse)}
          >
            <BookOpen size={15} /> पूरा अध्याय पढ़ें
          </button>
          <button
            className="votd-btn"
            onClick={() =>
              onOpenAI(todayRef.bookId, todayRef.chapter, todayRef.verse, votdText, todayRefLabel)
            }
          >
            <Sparkles size={15} /> AI अर्थ
          </button>
          <button className="votd-btn" onClick={() => onOpenVerseCard(votdText, todayRefLabel)}>
            <ImageIcon size={15} /> चित्र कार्ड
          </button>
          <button
            className="votd-btn"
            onClick={() => {
              navigator.clipboard?.writeText(`“${votdText}” — ${todayRefLabel} (${activeTranslation.shortName})`);
              onToast('आज का वचन कॉपी किया गया!');
            }}
          >
            <Copy size={15} /> कॉपी
          </button>
        </div>
      </section>

      {/* Continue Reading */}
      <section
        className="card continue-card"
        onClick={() => onOpenChapter(lastRead.bookId, lastRead.chapter)}
      >
        <div className="continue-icon">
          <BookOpen size={22} />
        </div>
        <div className="continue-body">
          <div className="continue-eyebrow">पढ़ना जारी रखें</div>
          <div className="continue-title">
            {lastBook?.nameHi || lastRead.bookId} {lastRead.chapter}
          </div>
          <div className="continue-sub">
            {stats.chaptersRead.length} / 1,189 अध्याय पूर्ण ({readPct}%)
          </div>
        </div>
        <ChevronRight size={20} color="var(--text-muted)" />
      </section>

      {/* Guided Topics / Moods */}
      <div className="section-header">
        <h2 className="section-title">आज आपका मन क्या खोज रहा है?</h2>
      </div>
      <div className="topics-scroll hide-scrollbar">
        {GUIDED_TOPICS.map((topic) => (
          <button
            key={topic.id}
            className="topic-tile"
            style={{ background: `linear-gradient(135deg, ${topic.colorFrom}, ${topic.colorTo})` }}
            onClick={() => openTopic(topic)}
          >
            <div className="topic-emoji">{topic.emoji}</div>
            <div>
              <div className="topic-label">{topic.label}</div>
              <div className="topic-sub">{topic.sublabel}</div>
            </div>
          </button>
        ))}
      </div>

      {/* Featured Reading Plans */}
      <div className="section-header">
        <h2 className="section-title">दैनिक पठन योजनाएं</h2>
        <button className="section-link" onClick={onGoToPlans}>
          सभी देखें →
        </button>
      </div>
      <div className="plans-grid">
        {featuredPlans.map((plan) => {
          const prog = planProgress[plan.id];
          const done = prog?.completedDays.length || 0;
          const pct = Math.round((done / plan.totalDays) * 100);
          return (
            <div key={plan.id} className="card plan-card" onClick={() => onOpenPlan(plan.id)}>
              <div
                className="plan-banner"
                style={{ background: `linear-gradient(135deg, ${plan.accentFrom}, ${plan.accentTo})` }}
              >
                <span className="plan-cat">{plan.category}</span>
                <span className="plan-days">{plan.totalDays} दिन</span>
              </div>
              <div className="plan-card-body">
                <h3 className="plan-card-title">{plan.title}</h3>
                <p className="plan-card-sub">{plan.subtitle}</p>
                <div className="progress-track">
                  <div className="progress-fill" style={{ width: `${pct}%` }} />
                </div>
                <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 6 }}>
                  {done > 0 ? `${done} / ${plan.totalDays} दिन पूर्ण (${pct}%)` : 'शुरू करने के लिए टैप करें'}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Recent Highlights */}
      {recentHighlights.length > 0 && (
        <>
          <div className="section-header">
            <h2 className="section-title">हाल के हाइलाइट्स</h2>
            <button className="section-link" onClick={onGoToYou}>
              सभी देखें →
            </button>
          </div>
          {recentHighlights.map((hl) => {
            const b = getBookById(hl.bookId);
            return (
              <div
                key={hl.key}
                className="result-card"
                onClick={() => onOpenChapter(hl.bookId, hl.chapter, hl.verse)}
              >
                <div className="result-ref">
                  <span>
                    {b?.nameHi || hl.bookId} {hl.chapter}:{hl.verse}
                  </span>
                  <span
                    style={{
                      width: 12,
                      height: 12,
                      borderRadius: '50%',
                      background: `var(--hl-${hl.color}-swatch)`,
                    }}
                  />
                </div>
                <div className="result-text">{hl.text}</div>
              </div>
            );
          })}
        </>
      )}

      {/* Guided Topic Verses Modal */}
      {activeTopic && (
        <div className="modal-backdrop" onClick={closeTopic}>
          <div className="modal-sheet wide" onClick={(e) => e.stopPropagation()}>
            <div className="modal-handle" />
            <div className="modal-header">
              <h2 className="modal-title">
                {activeTopic.emoji} {activeTopic.label} पर प्रमुख वचन
              </h2>
              <button className="icon-btn" onClick={closeTopic}>
                <X size={20} />
              </button>
            </div>
            <div className="modal-body">
              {topicLoading ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="skeleton" style={{ height: 78 }} />
                  ))}
                </div>
              ) : topicVerses.length === 0 ? (
                <div className="empty-state">
                  <h3>इंटरनेट से वचन लोड नहीं हो सके</h3>
                  <p>कृपया कनेक्शन जाँचें या ऑफ़लाइन पैक डाउनलोड करें।</p>
                </div>
              ) : (
                topicVerses.map((tv) => {
                  const b = getBookById(tv.bookId);
                  const ref = `${b?.nameHi || tv.bookId} ${tv.chapter}:${tv.verse}`;
                  return (
                    <div
                      key={`${tv.bookId}:${tv.chapter}:${tv.verse}`}
                      className="result-card"
                      onClick={() => {
                        setActiveTopic(null);
                        onOpenChapter(tv.bookId, tv.chapter, tv.verse, true);
                      }}
                    >
                      <div className="result-ref">
                        <span>{ref}</span>
                        <span style={{ fontSize: 12, fontWeight: 500, color: 'var(--text-muted)' }}>
                          अध्याय खोलें →
                        </span>
                      </div>
                      <div className="result-text">{tv.text}</div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
