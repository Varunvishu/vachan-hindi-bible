import { useEffect, useRef, useState } from 'react';
import { AlignCenter, AlignLeft, Download, Share2, X } from 'lucide-react';
import { renderVerseCardToCanvas, VERSE_CARD_TEMPLATES } from '../services/verseCard';

interface Props {
  text: string;
  reference: string;
  translationLabel: string;
  onClose: () => void;
  onToast: (msg: string) => void;
}

export function VerseCardModal({ text, reference, translationLabel, onClose, onToast }: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [templateId, setTemplateId] = useState(VERSE_CARD_TEMPLATES[0].id);
  const [ratio, setRatio] = useState<'1:1' | '9:16'>('1:1');
  const [align, setAlign] = useState<'center' | 'left'>('center');
  const [scale, setScale] = useState(1);

  const template = VERSE_CARD_TEMPLATES.find((t) => t.id === templateId) || VERSE_CARD_TEMPLATES[0];

  useEffect(() => {
    if (!canvasRef.current) return;
    void renderVerseCardToCanvas(canvasRef.current, {
      text,
      reference,
      translationLabel,
      template,
      ratio,
      align,
      scale,
    });
  }, [text, reference, translationLabel, template, ratio, align, scale]);

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    const safeName = reference.replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '');
    link.download = `vachan-${safeName || 'verse'}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    onToast('वचन कार्ड डाउनलोड हो गया!');
  };

  const handleShare = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
      if (blob && navigator.canShare) {
        const file = new File([blob], 'vachan-verse.png', { type: 'image/png' });
        if (navigator.canShare({ files: [file] })) {
          await navigator.share({
            files: [file],
            title: reference,
            text: `“${text}” — ${reference}`,
          });
          return;
        }
      }
      handleDownload();
    } catch {
      // user canceled share
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-sheet wide" onClick={(e) => e.stopPropagation()}>
        <div className="modal-handle" />
        <div className="modal-header">
          <h2 className="modal-title">वचन चित्र कार्ड बनाएँ</h2>
          <button className="icon-btn" onClick={onClose} aria-label="बंद करें">
            <X size={20} />
          </button>
        </div>

        <div className="modal-body">
          <div
            style={{
              display: 'flex',
              justifyContent: 'center',
              marginBottom: 16,
              background: 'var(--bg-subtle)',
              borderRadius: 'var(--radius-md)',
              padding: 14,
            }}
          >
            <canvas
              ref={canvasRef}
              style={{
                maxWidth: '100%',
                maxHeight: ratio === '9:16' ? 380 : 320,
                borderRadius: 12,
                boxShadow: 'var(--shadow-md)',
              }}
            />
          </div>

          <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 8 }}>
            पृष्ठभूमि चुनें
          </div>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
              gap: 8,
              marginBottom: 16,
            }}
          >
            {VERSE_CARD_TEMPLATES.map((tpl) => (
              <button
                key={tpl.id}
                onClick={() => setTemplateId(tpl.id)}
                title={tpl.name}
                style={{
                  height: 44,
                  borderRadius: 12,
                  background: `linear-gradient(135deg, ${tpl.from}, ${tpl.to})`,
                  border: templateId === tpl.id ? '3px solid var(--accent)' : '1px solid var(--border)',
                  boxShadow: templateId === tpl.id ? 'var(--shadow-sm)' : 'none',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 11,
                  fontWeight: 700,
                  color: tpl.textColor,
                  padding: '0 4px',
                }}
              >
                {tpl.name.split(' ')[0]}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 }}>
            <div style={{ display: 'flex', gap: 6 }}>
              <button className={`pill-chip ${ratio === '1:1' ? 'active' : ''}`} onClick={() => setRatio('1:1')}>
                1:1 पोस्ट
              </button>
              <button className={`pill-chip ${ratio === '9:16' ? 'active' : ''}`} onClick={() => setRatio('9:16')}>
                9:16 स्टोरी
              </button>
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              <button className={`icon-btn ${align === 'center' ? 'active' : ''}`} onClick={() => setAlign('center')}>
                <AlignCenter size={18} />
              </button>
              <button className={`icon-btn ${align === 'left' ? 'active' : ''}`} onClick={() => setAlign('left')}>
                <AlignLeft size={18} />
              </button>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 140 }}>
              <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>आकार</span>
              <input
                type="range"
                min={0.85}
                max={1.2}
                step={0.05}
                value={scale}
                onChange={(e) => setScale(Number(e.target.value))}
                style={{ accentColor: 'var(--accent)', flex: 1 }}
              />
            </div>
          </div>

          <div style={{ display: 'flex', gap: 10 }}>
            <button className="btn-primary" style={{ flex: 1 }} onClick={handleDownload}>
              <Download size={17} /> PNG डाउनलोड करें
            </button>
            <button className="btn-secondary" style={{ flex: 1 }} onClick={handleShare}>
              <Share2 size={17} /> साझा करें
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
