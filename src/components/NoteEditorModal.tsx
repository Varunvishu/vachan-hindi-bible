import { useState } from 'react';
import { Trash2, X } from 'lucide-react';
import { NoteEntry } from '../types/bible';

interface Props {
  reference: string;
  verseText: string;
  existingNote?: NoteEntry;
  onSave: (noteText: string, tags: string[]) => void;
  onDelete?: () => void;
  onClose: () => void;
}

const SUGGESTED_TAGS = ['प्रार्थना', 'आशीष', 'सीख', 'विश्वास', 'क्षमा', 'धन्यवाद'];

export function NoteEditorModal({ reference, verseText, existingNote, onSave, onDelete, onClose }: Props) {
  const [text, setText] = useState(existingNote?.note || '');
  const [tags, setTags] = useState<string[]>(existingNote?.tags || []);

  const toggleTag = (tag: string) => {
    setTags((prev) => (prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]));
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="modal-handle" />
        <div className="modal-header">
          <h2 className="modal-title">{existingNote ? 'नोट संपादित करें' : 'नया नोट लिखें'}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="बंद करें">
            <X size={20} />
          </button>
        </div>

        <div className="modal-body">
          <div
            style={{
              padding: '12px 14px',
              borderRadius: 'var(--radius-sm)',
              background: 'var(--bg-subtle)',
              borderLeft: '3px solid var(--accent)',
              marginBottom: 14,
            }}
          >
            <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--accent)', marginBottom: 4 }}>
              {reference}
            </div>
            <div style={{ fontFamily: 'var(--font-serif)', fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.55 }}>
              {verseText.length > 180 ? `${verseText.slice(0, 180)}…` : verseText}
            </div>
          </div>

          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="इस वचन से आज आपने क्या सीखा? अपने विचार, प्रार्थना या मनन यहाँ लिखें..."
            rows={5}
            autoFocus
            style={{
              width: '100%',
              padding: 14,
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border)',
              background: 'var(--surface)',
              fontSize: 15,
              lineHeight: 1.6,
              resize: 'vertical',
              outline: 'none',
              marginBottom: 14,
            }}
          />

          <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 8 }}>
            टैग चुनें
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 20 }}>
            {SUGGESTED_TAGS.map((tag) => (
              <button
                key={tag}
                className={`pill-chip ${tags.includes(tag) ? 'active' : ''}`}
                onClick={() => toggleTag(tag)}
              >
                #{tag}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', gap: 10, justifyContent: 'space-between' }}>
            {existingNote && onDelete ? (
              <button
                className="btn-secondary"
                style={{ color: 'var(--danger)' }}
                onClick={() => {
                  onDelete();
                  onClose();
                }}
              >
                <Trash2 size={16} /> हटाएँ
              </button>
            ) : (
              <div />
            )}
            <div style={{ display: 'flex', gap: 8 }}>
              <button className="btn-ghost" onClick={onClose}>
                रद्द करें
              </button>
              <button
                className="btn-primary"
                disabled={!text.trim()}
                onClick={() => {
                  onSave(text.trim(), tags);
                  onClose();
                }}
              >
                सहेजें
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
