import { Minus, Plus, X } from 'lucide-react';
import { UI_COPY } from '../services/i18n';
import { AppSettings, ThemeMode } from '../types/bible';

interface Props {
  settings: AppSettings;
  onChange: (patch: Partial<AppSettings>) => void;
  onClose: () => void;
}

export function AppearanceSheet({ settings, onChange, onClose }: Props) {
  const t = UI_COPY[settings.uiLang];
  const glyph = settings.uiLang === 'hi' ? 'अ' : 'A';
  const themes: { id: ThemeMode; label: string; bg: string; ink: string }[] = [
    { id: 'light', label: t.themeLight, bg: '#FAF8F5', ink: '#1F1C18' },
    { id: 'sepia', label: t.themeSepia, bg: '#F4ECDA', ink: '#35291C' },
    { id: 'dark', label: t.themeDark, bg: '#1A1A1E', ink: '#F2EEE7' },
    { id: 'oled', label: t.themeOled, bg: '#000000', ink: '#F0ECE5' },
  ];

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="modal-handle" />
        <div className="modal-header">
          <h2 className="modal-title">{t.appearanceTitle}</h2>
          <button className="icon-btn" onClick={onClose} aria-label={t.close}>
            <X size={20} />
          </button>
        </div>
        <div className="modal-body">
          <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 8 }}>
            {t.readingTheme}
          </div>
          <div className="theme-grid">
            {themes.map((th) => (
              <button
                key={th.id}
                className={`theme-swatch-btn ${settings.theme === th.id ? 'active' : ''}`}
                style={{ background: th.bg, color: th.ink }}
                onClick={() => onChange({ theme: th.id })}
              >
                <span style={{ fontFamily: 'var(--font-serif)', fontSize: 18, fontWeight: 700 }}>{glyph}</span>
                <span>{th.label}</span>
              </button>
            ))}
          </div>

          <div className="setting-row">
            <div>
              <div style={{ fontSize: 14.5, fontWeight: 600 }}>{t.fontStyle}</div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{t.fontStyleSub}</div>
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                className={`pill-chip ${settings.fontFamily === 'serif' ? 'active' : ''}`}
                style={{ fontFamily: 'var(--font-serif)' }}
                onClick={() => onChange({ fontFamily: 'serif' })}
              >
                {t.serifLabel}
              </button>
              <button
                className={`pill-chip ${settings.fontFamily === 'sans' ? 'active' : ''}`}
                style={{ fontFamily: 'var(--font-sans)' }}
                onClick={() => onChange({ fontFamily: 'sans' })}
              >
                {t.sansLabel}
              </button>
            </div>
          </div>

          <div className="setting-row">
            <div>
              <div style={{ fontSize: 14.5, fontWeight: 600 }}>{t.fontSize}</div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{settings.fontSize}px</div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <button
                className="btn-secondary"
                style={{ padding: '6px 12px' }}
                disabled={settings.fontSize <= 15}
                onClick={() => onChange({ fontSize: Math.max(15, settings.fontSize - 1) })}
              >
                <Minus size={16} />
              </button>
              <span style={{ minWidth: 28, textAlign: 'center', fontWeight: 700 }}>{settings.fontSize}</span>
              <button
                className="btn-secondary"
                style={{ padding: '6px 12px' }}
                disabled={settings.fontSize >= 28}
                onClick={() => onChange({ fontSize: Math.min(28, settings.fontSize + 1) })}
              >
                <Plus size={16} />
              </button>
            </div>
          </div>

          <div className="setting-row">
            <div>
              <div style={{ fontSize: 14.5, fontWeight: 600 }}>{t.lineSpacing}</div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{t.lineSpacingSub}</div>
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              {[
                { label: t.spacingCompact, val: 1.65 },
                { label: t.spacingNormal, val: 1.9 },
                { label: t.spacingRelaxed, val: 2.2 },
              ].map((opt) => (
                <button
                  key={opt.val}
                  className={`pill-chip ${Math.abs(settings.lineHeight - opt.val) < 0.05 ? 'active' : ''}`}
                  onClick={() => onChange({ lineHeight: opt.val })}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="setting-row">
            <div>
              <div style={{ fontSize: 14.5, fontWeight: 600 }}>{t.layoutLabel}</div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{t.layoutSub}</div>
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                className={`pill-chip ${settings.readLayout === 'paragraph' ? 'active' : ''}`}
                onClick={() => onChange({ readLayout: 'paragraph' })}
              >
                {t.layoutParagraph}
              </button>
              <button
                className={`pill-chip ${settings.readLayout === 'verse' ? 'active' : ''}`}
                onClick={() => onChange({ readLayout: 'verse' })}
              >
                {t.layoutVerse}
              </button>
            </div>
          </div>

          <div className="setting-row">
            <div>
              <div style={{ fontSize: 14.5, fontWeight: 600 }}>{t.redLetters}</div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{t.redLettersSub}</div>
            </div>
            <button
              className={`toggle-switch ${settings.showRedLetters ? 'on' : ''}`}
              onClick={() => onChange({ showRedLetters: !settings.showRedLetters })}
              aria-label={t.redLetters}
            />
          </div>

          <div className="setting-row">
            <div>
              <div style={{ fontSize: 14.5, fontWeight: 600 }}>{t.verseNumbers}</div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{t.verseNumbersSub}</div>
            </div>
            <button
              className={`toggle-switch ${settings.showVerseNumbers ? 'on' : ''}`}
              onClick={() => onChange({ showVerseNumbers: !settings.showVerseNumbers })}
              aria-label={t.verseNumbers}
            />
          </div>

          <div className="setting-row">
            <div>
              <div style={{ fontSize: 14.5, fontWeight: 600 }}>{t.headingsLabel}</div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{t.headingsSub}</div>
            </div>
            <button
              className={`toggle-switch ${settings.showHeadings ? 'on' : ''}`}
              onClick={() => onChange({ showHeadings: !settings.showHeadings })}
              aria-label={t.headingsLabel}
            />
          </div>

          <div className="setting-row">
            <div>
              <div style={{ fontSize: 14.5, fontWeight: 600 }}>{t.footnotesLabel}</div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{t.footnotesSub}</div>
            </div>
            <button
              className={`toggle-switch ${settings.showFootnotes ? 'on' : ''}`}
              onClick={() => onChange({ showFootnotes: !settings.showFootnotes })}
              aria-label={t.footnotesLabel}
            />
          </div>

          <div className="setting-row">
            <div>
              <div style={{ fontSize: 14.5, fontWeight: 600 }}>{t.autoNextAudio}</div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{t.autoNextAudioSub}</div>
            </div>
            <button
              className={`toggle-switch ${settings.autoNextChapter ? 'on' : ''}`}
              onClick={() => onChange({ autoNextChapter: !settings.autoNextChapter })}
              aria-label={t.autoNextAudio}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
