import { useMemo, useState } from 'react';
import { ArrowLeft, ChevronRight, Search, X } from 'lucide-react';
import { BOOKS, CATEGORY_LABELS, searchBooks } from '../data/books';
import { BookCategory, BookMeta, Testament } from '../types/bible';

interface Props {
  currentBookId: string;
  currentChapter: number;
  onSelect: (bookId: string, chapter: number) => void;
  onClose: () => void;
}

const OT_ORDER: BookCategory[] = ['pentateuch', 'history', 'poetry', 'major_prophets', 'minor_prophets'];
const NT_ORDER: BookCategory[] = ['gospels', 'acts', 'epistles', 'revelation'];

export function BookChapterPicker({ currentBookId, currentChapter, onSelect, onClose }: Props) {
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
              <button className="icon-btn" onClick={() => setSelectedBook(null)} aria-label="वापस">
                <ArrowLeft size={20} />
              </button>
            )}
            <h2 className="modal-title">
              {selectedBook ? `${selectedBook.nameHi} — अध्याय चुनें` : 'पुस्तक चुनें (66 पुस्तकें)'}
            </h2>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="बंद करें">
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
                  placeholder="पुस्तक खोजें (जैसे: यूहन्ना, भजन, Psalms, Genesis)..."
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
                    पुराना नियम (39)
                  </button>
                  <button
                    className={`picker-tab ${testament === 'NT' ? 'active' : ''}`}
                    onClick={() => setTestament('NT')}
                  >
                    नया नियम (27)
                  </button>
                </div>
              )}

              {grouped.map((group) => (
                <div key={group.category || 'search'}>
                  {group.category && (
                    <div className="book-group-title">
                      {CATEGORY_LABELS[group.category].hi} • {CATEGORY_LABELS[group.category].en}
                    </div>
                  )}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                    {group.books.map((book) => (
                      <button
                        key={book.id}
                        className={`book-list-item ${book.id === currentBookId ? 'active' : ''}`}
                        onClick={() => {
                          if (book.chapters === 1) {
                            onSelect(book.id, 1);
                            onClose();
                          } else {
                            setSelectedBook(book);
                          }
                        }}
                      >
                        <div>
                          <div className="book-item-hi">{book.nameHi}</div>
                          <div className="book-item-en">
                            {book.nameEn} • {book.chapters} अध्याय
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
                  <h3>कोई पुस्तक नहीं मिली</h3>
                  <p>हिन्दी या अंग्रेजी में नाम टाइप करके दोबारा प्रयास करें।</p>
                </div>
              )}
            </>
          ) : (
            <div>
              <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 14 }}>
                {selectedBook.nameEn} • कुल {selectedBook.chapters} अध्याय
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
                      onClose();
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
