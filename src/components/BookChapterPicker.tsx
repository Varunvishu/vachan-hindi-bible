import { useMemo, useState } from 'react';
import { ArrowLeft, ChevronRight, Search, X } from 'lucide-react';
import { BOOKS, searchBooks } from '../data/books';
import { getBookAltName, getBookName, getCategoryLabel, UI_COPY } from '../services/i18n';
import { BookCategory, BookMeta, Testament, UILang } from '../types/bible';

interface Props {
  uiLang: UILang;
  currentBookId: string;
  currentChapter: number;
  onSelect: (bookId: string, chapter: number) => void;
  onClose: () => void;
}

const OT_ORDER: BookCategory[] = ['pentateuch', 'history', 'poetry', 'major_prophets', 'minor_prophets'];
const NT_ORDER: BookCategory[] = ['gospels', 'acts', 'epistles', 'revelation'];

export function BookChapterPicker({ uiLang, currentBookId, currentChapter, onSelect, onClose }: Props) {
  const t = UI_COPY[uiLang];
  const [testament, setTestament] = useState<Testament>(
    BOOKS.find((b) => b.id === currentBookId)?.testament || 'NT'
  );
  const [query, setQuery] = useState('');
  const [selectedBook, setSelectedBook] = useState<BookMeta | null>(null);

  const filteredBooks = useMemo(() => {
    const base = query.trim() ? searchBooks(query) : BOOKS.filter((b) => b.testament === testament);
    return base;
  }, [query, testament]);

  const grouped = useMemo(() => {
    if (query.trim()) {
      return [{ category: null as BookCategory | null, books: filteredBooks }];
    }
    const order = testament === 'OT' ? OT_ORDER : NT_ORDER;
    return order
      .map((cat) => ({
        category: cat,
        books: filteredBooks.filter((b) => b.category === cat),
      }))
      .filter((g) => g.books.length > 0);
  }, [filteredBooks, query, testament]);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-sheet wide" onClick={(e) => e.stopPropagation()}>
        <div className="modal-handle" />
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {selectedBook && (
              <button className="icon-btn" onClick={() => setSelectedBook(null)} aria-label={t.back}>
                <ArrowLeft size={20} />
              </button>
            )}
            <h2 className="modal-title">
              {selectedBook
                ? `${getBookName(selectedBook.id, uiLang)} — ${t.selectChapterSuffix}`
                : t.bookPickerTitle}
            </h2>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label={t.close}>
            <X size={20} />
          </button>
        </div>

        <div className="modal-body">
          {!selectedBook ? (
            <>
              <div className="search-input-wrap" style={{ marginBottom: 12 }}>
                <Search size={18} color="var(--text-muted)" />
                <input
                  type="text"
                  placeholder={t.bookSearchPlaceholder}
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  autoFocus
                />
                {query && (
                  <button className="icon-btn" style={{ width: 28, height: 28 }} onClick={() => setQuery('')}>
                    <X size={16} />
                  </button>
                )}
              </div>

              {!query.trim() && (
                <div className="picker-tabs">
                  <button
                    className={`picker-tab ${testament === 'OT' ? 'active' : ''}`}
                    onClick={() => setTestament('OT')}
                  >
                    {t.oldTestament} (39)
                  </button>
                  <button
                    className={`picker-tab ${testament === 'NT' ? 'active' : ''}`}
                    onClick={() => setTestament('NT')}
                  >
                    {t.newTestament} (27)
                  </button>
                </div>
              )}

              {grouped.map((group) => (
                <div key={group.category || 'search'}>
                  {group.category && (
                    <div className="book-group-title">{getCategoryLabel(group.category, uiLang)}</div>
                  )}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                    {group.books.map((book) => (
                      <button
                        key={book.id}
                        className={`book-list-item ${book.id === currentBookId ? 'active' : ''}`}
                        onClick={() => {
                          if (book.chapters === 1) {
                            onSelect(book.id, 1);
                          } else {
                            setSelectedBook(book);
                          }
                        }}
                      >
                        <div>
                          <div className="book-item-hi">{getBookName(book.id, uiLang)}</div>
                          <div className="book-item-en">
                            {getBookAltName(book.id, uiLang)} • {book.chapters} {t.chaptersWord}
                          </div>
                        </div>
                        <ChevronRight size={17} color="var(--text-muted)" />
                      </button>
                    ))}
                  </div>
                </div>
              ))}

              {filteredBooks.length === 0 && (
                <div className="empty-state">
                  <h3>{t.noBookFound}</h3>
                  <p>{t.noBookFoundSub}</p>
                </div>
              )}
            </>
          ) : (
            <div>
              <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 14 }}>
                {getBookAltName(selectedBook.id, uiLang)} • {t.totalChapters(selectedBook.chapters)}
              </div>
              <div className="number-grid">
                {Array.from({ length: selectedBook.chapters }, (_, i) => i + 1).map((ch) => (
                  <button
                    key={ch}
                    className={`num-tile ${
                      selectedBook.id === currentBookId && ch === currentChapter ? 'active' : ''
                    }`}
                    onClick={() => {
                      onSelect(selectedBook.id, ch);
                    }}
                  >
                    {ch}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
