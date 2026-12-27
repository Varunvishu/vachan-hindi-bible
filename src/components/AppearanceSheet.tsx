import { Minus, Plus, X } from 'lucide-react';
import { AppSettings, ThemeMode } from '../types/bible';

interface Props {
  settings: AppSettings;
  onChange: (patch: Partial<AppSettings>) => void;
  onClose: () => void;
}

const THEMES: { id: ThemeMode; label: string; bg: string; ink: string }[] = [
  { id: 'light', label: 'श्वेत', bg: '#FAF8F5', ink: '#1F1C18' },
  { id: 'sepia', label: 'कागज़', bg: '#F4ECDA', ink: '#35291C' },
  { id: 'dark', label: 'रात्रि', bg: '#1A1A1E', ink: '#F2EEE7' },
  { id: 'oled', label: 'काला', bg: '#000000', ink: '#F0ECE5' },
];

export function AppearanceSheet({ settings, onChange, onClose }: Props) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="modal-handle" />
        <div className="modal-header">
          <h2 className="modal-title">पठन सेटिंग्स (Aa)</h2>
          <button className="icon-btn" onClick={onClose} aria-label="बंद करें">
            <X size={20} />
          </button>
        </div>
        <div className="modal-body">
          <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 8 }}>
            पठन थीम
          </div>
          <div className="theme-grid">
            {THEMES.map((t) => (
              <button
                key={t.id}
                className={`theme-swatch-btn ${settings.theme === t.id ? 'active' : ''}`}
                style={{ background: t.bg, color: t.ink }}
                onClick={() => onChange({ theme: t.id })}
              >
                <span style={{ fontFamily: 'var(--font-serif)', fontSize: 18, fontWeight: 700 }}>अ</span>
                <span>{t.label}</span>
              </button>
            ))}
          </div>

          <div className="setting-row">
            <div>
              <div style={{ fontSize: 14.5, fontWeight: 600 }}>फ़ॉन्ट शैली</div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Serif (साहित्यिक) या Sans (आधुनिक)</div>
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                className={`pill-chip ${settings.fontFamily === 'serif' ? 'active' : ''}`}
                style={{ fontFamily: 'var(--font-serif)' }}
                onClick={() => onChange({ fontFamily: 'serif' })}
              >
                सेरिफ़
              </button>
              <button
                className={`pill-chip ${settings.fontFamily === 'sans' ? 'active' : ''}`}
                style={{ fontFamily: 'var(--font-sans)' }}
                onClick={() => onChange({ fontFamily: 'sans' })}
              >
                सैन्स
              </button>
            </div>
          </div>

          <div className="setting-row">
            <div>
              <div style={{ fontSize: 14.5, fontWeight: 600 }}>अक्षर का आकार</div>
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
              <div style={{ fontSize: 14.5, fontWeight: 600 }}>पंक्ति अंतराल</div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>पढ़ने में आसानी के लिए</div>
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              {[
                { label: 'सघन', val: 1.65 },
                { label: 'सामान्य', val: 1.9 },
                { label: 'विस्तृत', val: 2.2 },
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
              <div style={{ fontSize: 14.5, fontWeight: 600 }}>लेआउट</div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>अनुच्छेद या प्रति-पंक्ति एक वचन</div>
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                className={`pill-chip ${settings.readLayout === 'paragraph' ? 'active' : ''}`}
                onClick={() => onChange({ readLayout: 'paragraph' })}
              >
                अनुच्छेद
              </button>
              <button
                className={`pill-chip ${settings.readLayout === 'verse' ? 'active' : ''}`}
                onClick={() => onChange({ readLayout: 'verse' })}
              >
                पंक्ति-दर-पंक्ति
              </button>
            </div>
          </div>

          <div className="setting-row">
            <div>
              <div style={{ fontSize: 14.5, fontWeight: 600 }}>यीशु के वचन लाल रंग में</div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Red-letter edition (IRV में समर्थित)</div>
            </div>
            <button
              className={`toggle-switch ${settings.showRedLetters ? 'on' : ''}`}
              onClick={() => onChange({ showRedLetters: !settings.showRedLetters })}
              aria-label="यीशु के वचन लाल रंग में"
            />
          </div>

          <div className="setting-row">
            <div>
              <div style={{ fontSize: 14.5, fontWeight: 600 }}>वचन संख्या दिखाएँ</div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>अध्याय में छोटे संख्या चिह्न</div>
            </div>
            <button
              className={`toggle-switch ${settings.showVerseNumbers ? 'on' : ''}`}
              onClick={() => onChange({ showVerseNumbers: !settings.showVerseNumbers })}
              aria-label="वचन संख्या"
            />
          </div>

          <div className="setting-row">
            <div>
              <div style={{ fontSize: 14.5, fontWeight: 600 }}>अनुभाग शीर्षक दिखाएँ</div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>अध्याय के भीतर विषय-शीर्षक</div>
            </div>
            <button
              className={`toggle-switch ${settings.showHeadings ? 'on' : ''}`}
              onClick={() => onChange({ showHeadings: !settings.showHeadings })}
              aria-label="अनुभाग शीर्षक"
            />
          </div>

          <div className="setting-row">
            <div>
              <div style={{ fontSize: 14.5, fontWeight: 600 }}>पाद-टिप्पणियाँ (Footnotes)</div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>अध्ययन हेतु संदर्भ चिह्न (+)</div>
            </div>
            <button
              className={`toggle-switch ${settings.showFootnotes ? 'on' : ''}`}
              onClick={() => onChange({ showFootnotes: !settings.showFootnotes })}
              aria-label="पाद-टिप्पणियाँ"
            />
          </div>

          <div className="setting-row">
            <div>
              <div style={{ fontSize: 14.5, fontWeight: 600 }}>ऑडियो स्वतः अगला अध्याय</div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>समाप्ति पर अगला अध्याय स्वतः चलाएँ</div>
            </div>
            <button
              className={`toggle-switch ${settings.autoNextChapter ? 'on' : ''}`}
              onClick={() => onChange({ autoNextChapter: !settings.autoNextChapter })}
              aria-label="ऑडियो स्वतः अगला अध्याय"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
