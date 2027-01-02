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
import { READING_PLANS } from '../data/plans';
import { getTodayVerseRef, GUIDED_TOPICS, GuidedTopic } from '../data/verseOfDay';
import { TRANSLATION_MAP } from '../data/translations';
import { fetchChapter, getVerseText } from '../services/bibleApi';
import {
  formatRef,
  getBookName,
  getGreeting,
  getPlanCategory,
  getPlanSubtitle,
  getPlanTitle,
  getVotdTheme,
  UI_COPY,
} from '../services/i18n';
import {
  HighlightEntry,
  LastReadPosition,
  OfflinePackMeta,
  PlanProgress,
  ReadingStats,
  ThemeMode,
  TranslationId,
  UILang,
} from '../types/bible';

interface Props {
  uiLang: UILang;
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
  onToggleLang: () => void;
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

export function HomeView({
  uiLang,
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
  onToggleLang,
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
  const t = UI_COPY[uiLang];
  const todayRef = getTodayVerseRef();
  const todayRefLabel = formatRef(todayRef.bookId, todayRef.chapter, todayRef.verse, uiLang);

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
        // Keep curated fallback verse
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
      .filter(
        (s): s is PromiseFulfilledResult<{ bookId: string; chapter: number; verse: number; text: string }> =>
          s.status === 'fulfilled' && !!s.value.text
      )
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
          <div className="home-greeting">
            {getGreeting(uiLang)} • {t.blessedDay}
          </div>
          <h1 className="home-title">{t.brandName}</h1>
        </div>
        <div className="home-header-actions">
          <div className="streak-badge" title={t.streakTitle}>
            <Flame size={15} fill="currentColor" />
            <span>
              {stats.streak} {stats.streak === 1 ? t.dayWord : t.daysWord}
            </span>
          </div>
          <button className="lang-toggle-pill" onClick={onToggleLang} title={t.langSwitchTooltip}>
            {uiLang === 'en' ? 'हिन्दी' : 'EN'}
          </button>
          <button
            className="icon-btn"
            style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}
            onClick={onToggleTheme}
            title={t.toggleThemeTitle}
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
            <span>{offlineStatus || t.offlineSyncingDefault}</span>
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
          <span>{offlineMeta || irvOfflineReady ? t.offlineModeActive : t.offlineModeWaiting}</span>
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
            {t.offlineDownloadPrompt(activeTranslation.shortName)}
          </span>
          <button
            className="btn-primary"
            style={{ padding: '6px 12px', fontSize: 12, whiteSpace: 'nowrap' }}
            onClick={onDownloadOffline}
          >
            <Download size={14} /> {t.download}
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
          <span>{t.offlineReadyPill(activeTranslation.shortName)}</span>
        </div>
      )}

      {/* Verse of the Day Hero */}
      <section className="votd-card">
        <div className="votd-top">
          <span className="votd-badge">
            <Sparkles size={13} /> {t.votdBadge}
          </span>
          <span className="votd-theme">{getVotdTheme(todayRef.theme, uiLang)}</span>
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
            <BookOpen size={15} /> {t.readFullChapter}
          </button>
          <button
            className="votd-btn"
            onClick={() =>
              onOpenAI(todayRef.bookId, todayRef.chapter, todayRef.verse, votdText, todayRefLabel)
            }
          >
            <Sparkles size={15} /> {t.aiMeaning}
          </button>
          <button className="votd-btn" onClick={() => onOpenVerseCard(votdText, todayRefLabel)}>
            <ImageIcon size={15} /> {t.verseCard}
          </button>
          <button
            className="votd-btn"
            onClick={() => {
              navigator.clipboard?.writeText(`“${votdText}” — ${todayRefLabel} (${activeTranslation.shortName})`);
              onToast(t.toastCopiedVerse);
            }}
          >
            <Copy size={15} /> {t.copy}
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
          <div className="continue-eyebrow">{t.continueReading}</div>
          <div className="continue-title">
            {getBookName(lastRead.bookId, uiLang)} {lastRead.chapter}
          </div>
          <div className="continue-sub">{t.chaptersDone(stats.chaptersRead.length, readPct)}</div>
        </div>
        <ChevronRight size={20} color="var(--text-muted)" />
      </section>

      {/* Guided Topics / Moods */}
      <div className="section-header">
        <h2 className="section-title">{t.guidedTopicsTitle}</h2>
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
              <div className="topic-label">{uiLang === 'hi' ? topic.label : topic.sublabel}</div>
              <div className="topic-sub">{uiLang === 'hi' ? topic.sublabel : topic.label}</div>
            </div>
          </button>
        ))}
      </div>

      {/* Featured Reading Plans */}
      <div className="section-header">
        <h2 className="section-title">{t.dailyPlansTitle}</h2>
        <button className="section-link" onClick={onGoToPlans}>
          {t.seeAll}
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
                <span className="plan-cat">{getPlanCategory(plan.category, uiLang)}</span>
                <span className="plan-days">
                  {plan.totalDays} {t.daysWord}
                </span>
              </div>
              <div className="plan-card-body">
                <h3 className="plan-card-title">{getPlanTitle(plan, uiLang)}</h3>
                <p className="plan-card-sub">{getPlanSubtitle(plan, uiLang)}</p>
                <div className="progress-track">
                  <div className="progress-fill" style={{ width: `${pct}%` }} />
                </div>
                <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 6 }}>
                  {done > 0 ? t.daysDone(done, plan.totalDays, pct) : t.tapToStart}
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
            <h2 className="section-title">{t.recentHighlights}</h2>
            <button className="section-link" onClick={onGoToYou}>
              {t.seeAll}
            </button>
          </div>
          {recentHighlights.map((hl) => (
            <div
              key={hl.key}
              className="result-card"
              onClick={() => onOpenChapter(hl.bookId, hl.chapter, hl.verse)}
            >
              <div className="result-ref">
                <span>{formatRef(hl.bookId, hl.chapter, hl.verse, uiLang)}</span>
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
          ))}
        </>
      )}

      {/* Guided Topic Verses Modal */}
      {activeTopic && (
        <div className="modal-backdrop" onClick={closeTopic}>
          <div className="modal-sheet wide" onClick={(e) => e.stopPropagation()}>
            <div className="modal-handle" />
            <div className="modal-header">
              <h2 className="modal-title">
                {activeTopic.emoji}{' '}
                {t.topicVersesTitle(uiLang === 'hi' ? activeTopic.label : activeTopic.sublabel)}
              </h2>
              <button className="icon-btn" onClick={closeTopic} aria-label={t.close}>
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
                  <h3>{t.topicLoadFail}</h3>
                  <p>{t.topicLoadFailSub}</p>
                </div>
              ) : (
                topicVerses.map((tv) => {
                  const ref = formatRef(tv.bookId, tv.chapter, tv.verse, uiLang);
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
                          {t.openChapterArrow}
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
