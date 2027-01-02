import { Check, Columns2, Volume2, X } from 'lucide-react';
import { ENGLISH_TRANSLATIONS, HINDI_TRANSLATIONS } from '../data/translations';
import { getTranslationDesc, getTranslationDisplayName, UI_COPY } from '../services/i18n';
import { TranslationId, UILang } from '../types/bible';

interface Props {
  uiLang: UILang;
  activeTranslationId: TranslationId;
  compareTranslationId: TranslationId | null;
  mode: 'primary' | 'compare';
  offlineIds: TranslationId[];
  onSelectPrimary: (id: TranslationId) => void;
  onSelectCompare: (id: TranslationId | null) => void;
  onClose: () => void;
}

export function VersionPicker({
  uiLang,
  activeTranslationId,
  compareTranslationId,
  mode,
  offlineIds,
  onSelectPrimary,
  onSelectCompare,
  onClose,
}: Props) {
  const copy = UI_COPY[uiLang];
  const isCompareMode = mode === 'compare';

  const renderGroup = (title: string, items: typeof HINDI_TRANSLATIONS) => (
    <div style={{ marginBottom: 18 }}>
      <div className="book-group-title">{title}</div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {items.map((t) => {
          const isSelected = isCompareMode ? compareTranslationId === t.id : activeTranslationId === t.id;
          const isOffline = offlineIds.includes(t.id);
          return (
            <button
              key={t.id}
              onClick={() => {
                if (isCompareMode) {
                  onSelectCompare(isSelected ? null : t.id);
                } else {
                  onSelectPrimary(t.id);
                }
                onClose();
              }}
              style={{
                width: '100%',
                textAlign: 'left',
                padding: '14px 16px',
                borderRadius: 'var(--radius-md)',
                border: `1.5px solid ${isSelected ? 'var(--accent)' : 'var(--border)'}`,
                background: isSelected ? 'var(--accent-soft)' : 'var(--surface)',
                display: 'flex',
                alignItems: 'flex-start',
                justifyContent: 'space-between',
                gap: 12,
                transition: 'border-color 0.14s ease',
              }}
            >
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <span
                    style={{
                      fontSize: 11.5,
                      fontWeight: 800,
                      padding: '2px 8px',
                      borderRadius: 6,
                      background: isSelected ? 'var(--accent)' : 'var(--bg-subtle)',
                      color: isSelected ? '#FFFFFF' : 'var(--text)',
                    }}
                  >
                    {t.shortName}
                  </span>
                  <span style={{ fontSize: 15, fontWeight: 700 }}>{getTranslationDisplayName(t, uiLang)}</span>
                  {t.hasAudio && (
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 3,
                        fontSize: 11,
                        fontWeight: 600,
                        color: 'var(--accent)',
                      }}
                    >
                      <Volume2 size={12} /> {copy.audioLabel}
                    </span>
                  )}
                  {isOffline && (
                    <span
                      style={{
                        fontSize: 10.5,
                        fontWeight: 700,
                        color: 'var(--success)',
                        background: 'rgba(47,125,85,0.12)',
                        padding: '2px 7px',
                        borderRadius: 99,
                      }}
                    >
                      {copy.offlineTag}
                    </span>
                  )}
                </div>
                <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginTop: 5, lineHeight: 1.45 }}>
                  {getTranslationDesc(t, uiLang)}
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 5 }}>
                  {t.publisher} • {t.year} • {t.licenseName}
                </div>
              </div>
              {isSelected && (
                <div
                  style={{
                    width: 24,
                    height: 24,
                    borderRadius: '50%',
                    background: 'var(--accent)',
                    color: '#fff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                    marginTop: 2,
                  }}
                >
                  <Check size={14} strokeWidth={3} />
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="modal-handle" />
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {isCompareMode && <Columns2 size={18} color="var(--accent)" />}
            <h2 className="modal-title">
              {isCompareMode ? copy.compareVersionTitle : copy.selectVersionTitle}
            </h2>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label={copy.close}>
            <X size={20} />
          </button>
        </div>

        <div className="modal-body">
          {isCompareMode && compareTranslationId && (
            <button
              className="btn-secondary"
              style={{ width: '100%', marginBottom: 14, color: 'var(--danger)' }}
              onClick={() => {
                onSelectCompare(null);
                onClose();
              }}
            >
              {copy.stopCompare}
            </button>
          )}
          {renderGroup(copy.hindiVersionsGroup, HINDI_TRANSLATIONS)}
          {renderGroup(copy.englishVersionsGroup, ENGLISH_TRANSLATIONS)}
        </div>
      </div>
    </div>
  );
}
