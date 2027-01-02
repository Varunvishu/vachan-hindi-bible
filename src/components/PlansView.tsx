import { useState } from 'react';
import { ArrowLeft, BookOpen, Check, CheckCircle2, Circle } from 'lucide-react';
import { READING_PLANS } from '../data/plans';
import {
  formatRef,
  getPlanCategory,
  getPlanDescription,
  getPlanTitle,
  UI_COPY,
} from '../services/i18n';
import { PlanProgress, ReadingPlan, UILang } from '../types/bible';

interface Props {
  uiLang: UILang;
  selectedPlanId: string | null;
  planProgress: Record<string, PlanProgress>;
  onSelectPlan: (planId: string | null) => void;
  onToggleDay: (planId: string, day: number) => void;
  onOpenChapter: (bookId: string, chapter: number) => void;
}

const CATEGORIES = ['सभी', 'सक्रिय', 'शांति', 'सुसमाचार', 'प्रार्थना', 'भजन', 'ज्ञान'] as const;

export function PlansView({ uiLang, selectedPlanId, planProgress, onSelectPlan, onToggleDay, onOpenChapter }: Props) {
  const t = UI_COPY[uiLang];
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>('सभी');

  const activePlan: ReadingPlan | undefined = selectedPlanId
    ? READING_PLANS.find((p) => p.id === selectedPlanId)
    : undefined;

  if (activePlan) {
    const prog = planProgress[activePlan.id];
    const doneSet = new Set(prog?.completedDays || []);
    const doneCount = doneSet.size;
    const pct = Math.round((doneCount / activePlan.totalDays) * 100);
    const nextDay = activePlan.days.find((d) => !doneSet.has(d.day)) || activePlan.days[0];

    return (
      <div className="page-container fade-up">
        <button className="btn-ghost" style={{ marginBottom: 14 }} onClick={() => onSelectPlan(null)}>
          <ArrowLeft size={17} /> {t.allPlans}
        </button>

        <div
          style={{
            borderRadius: 'var(--radius-xl)',
            padding: '26px 22px',
            color: '#FFFFFF',
            background: `linear-gradient(135deg, ${activePlan.accentFrom}, ${activePlan.accentTo})`,
            boxShadow: 'var(--shadow-md)',
            marginBottom: 22,
          }}
        >
          <span className="plan-cat">{getPlanCategory(activePlan.category, uiLang)}</span>
          <h1 style={{ fontFamily: 'var(--font-serif)', fontSize: 28, margin: '10px 0 6px' }}>
            {getPlanTitle(activePlan, uiLang)}
          </h1>
          <p style={{ margin: '0 0 18px', fontSize: 14.5, opacity: 0.92, lineHeight: 1.55 }}>
            {getPlanDescription(activePlan, uiLang)}
          </p>

          <div
            style={{
              height: 8,
              borderRadius: 99,
              background: 'rgba(255,255,255,0.24)',
              overflow: 'hidden',
              marginBottom: 8,
            }}
          >
            <div
              style={{
                height: '100%',
                width: `${pct}%`,
                background: '#FFFFFF',
                borderRadius: 99,
                transition: 'width 0.3s ease',
              }}
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13 }}>
            <span>{t.daysDone(doneCount, activePlan.totalDays, pct)}</span>
            {doneCount < activePlan.totalDays && (
              <button
                className="votd-btn solid"
                onClick={() => onOpenChapter(nextDay.readings[0].bookId, nextDay.readings[0].chapter)}
              >
                <BookOpen size={14} /> {t.readDayBtn(nextDay.day)}
              </button>
            )}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {activePlan.days.map((d) => {
            const isDone = doneSet.has(d.day);
            return (
              <div
                key={d.day}
                className="card"
                style={{
                  padding: '16px 18px',
                  borderColor: isDone ? 'rgba(47,125,85,0.4)' : 'var(--border)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
                  <button
                    onClick={() => onToggleDay(activePlan.id, d.day)}
                    style={{
                      marginTop: 2,
                      color: isDone ? 'var(--success)' : 'var(--text-muted)',
                      flexShrink: 0,
                    }}
                    title={t.markComplete}
                  >
                    {isDone ? <CheckCircle2 size={24} /> : <Circle size={24} />}
                  </button>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--accent)', letterSpacing: '0.03em' }}>
                      {t.dayLabel(d.day)} {isDone ? `• ${t.doneWord} ✓` : ''}
                    </div>
                    <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: 18, margin: '2px 0 6px' }}>
                      {d.title}
                    </h3>
                    <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', margin: '0 0 8px', lineHeight: 1.6 }}>
                      {d.reflection}
                    </p>
                    <p
                      style={{
                        fontSize: 13,
                        fontStyle: 'italic',
                        color: 'var(--text-muted)',
                        margin: '0 0 12px',
                        paddingLeft: 10,
                        borderLeft: '2px solid var(--border)',
                      }}
                    >
                      {t.prayerLabel}: {d.prayer}
                    </p>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                      {d.readings.map((r) => (
                        <button
                          key={`${r.bookId}-${r.chapter}`}
                          className="btn-primary"
                          style={{ padding: '7px 14px', fontSize: 12.5 }}
                          onClick={() => onOpenChapter(r.bookId, r.chapter)}
                        >
                          <BookOpen size={14} /> {formatRef(r.bookId, r.chapter, undefined, uiLang)}
                        </button>
                      ))}
                      <button
                        className="btn-secondary"
                        style={{ padding: '7px 12px', fontSize: 12.5 }}
                        onClick={() => onToggleDay(activePlan.id, d.day)}
                      >
                        <Check size={14} /> {isDone ? t.doneWord : t.markComplete}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  const filtered = READING_PLANS.filter((p) => {
    if (category === 'सभी') return true;
    if (category === 'सक्रिय') return (planProgress[p.id]?.completedDays.length || 0) > 0;
    return p.category === category;
  });

  return (
    <div className="page-container fade-up">
      <h1 className="home-title" style={{ marginBottom: 6 }}>
        {t.plansTitle}
      </h1>
      <p style={{ fontSize: 14, color: 'var(--text-secondary)', margin: '0 0 18px' }}>
        {t.plansSub}
      </p>

      <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 14 }} className="hide-scrollbar">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            className={`pill-chip ${category === cat ? 'active' : ''}`}
            onClick={() => setCategory(cat)}
          >
            {getPlanCategory(cat, uiLang)}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="empty-state">
          <h3>{t.noActivePlans}</h3>
          <p>{t.noActivePlansSub}</p>
          <button className="btn-primary" onClick={() => setCategory('सभी')}>
            {t.viewAllPlans}
          </button>
        </div>
      ) : (
        <div className="plans-grid">
          {filtered.map((plan) => {
            const done = planProgress[plan.id]?.completedDays.length || 0;
            const pct = Math.round((done / plan.totalDays) * 100);
            return (
              <div key={plan.id} className="card plan-card" onClick={() => onSelectPlan(plan.id)}>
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
                  <p className="plan-card-sub">{getPlanDescription(plan, uiLang)}</p>
                  <div className="progress-track">
                    <div className="progress-fill" style={{ width: `${pct}%` }} />
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 8 }}>
                    {done > 0 ? t.daysDone(done, plan.totalDays, pct) : t.startArrow}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
