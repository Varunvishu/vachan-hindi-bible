import { BookCategory, BookMeta } from '../types/bible';

export const CATEGORY_LABELS: Record<BookCategory, { hi: string; en: string }> = {
  pentateuch: { hi: 'व्यवस्था (तोराह)', en: 'Law' },
  history: { hi: 'इतिहास', en: 'History' },
  poetry: { hi: 'काव्य एवं ज्ञान', en: 'Poetry & Wisdom' },
  major_prophets: { hi: 'बड़े भविष्यद्वक्ता', en: 'Major Prophets' },
  minor_prophets: { hi: 'छोटे भविष्यद्वक्ता', en: 'Minor Prophets' },
  gospels: { hi: 'सुसमाचार', en: 'Gospels' },
  acts: { hi: 'प्रेरितों के काम', en: 'Acts' },
  epistles: { hi: 'पत्रियाँ', en: 'Epistles' },
  revelation: { hi: 'प्रकाशितवाक्य', en: 'Revelation' },
};

export const BOOKS: BookMeta[] = [
  // Old Testament (39 books)
  { id: 'GEN', order: 1, testament: 'OT', category: 'pentateuch', nameHi: 'उत्पत्ति', shortHi: 'उत्प.', nameEn: 'Genesis', shortEn: 'Gen', chapters: 50, aliases: ['gen', 'genesis', 'utpatti', 'उत्पत्ति', 'उत्प'] },
  { id: 'EXO', order: 2, testament: 'OT', category: 'pentateuch', nameHi: 'निर्गमन', shortHi: 'निर्ग.', nameEn: 'Exodus', shortEn: 'Exo', chapters: 40, aliases: ['exo', 'exod', 'exodus', 'nirgaman', 'निर्गमन', 'निर्ग'] },
  { id: 'LEV', order: 3, testament: 'OT', category: 'pentateuch', nameHi: 'लैव्यव्यवस्था', shortHi: 'लैव्य.', nameEn: 'Leviticus', shortEn: 'Lev', chapters: 27, aliases: ['lev', 'leviticus', 'laivyavyavastha', 'लैव्यव्यवस्था', 'लैव्य'] },
  { id: 'NUM', order: 4, testament: 'OT', category: 'pentateuch', nameHi: 'गिनती', shortHi: 'गिन.', nameEn: 'Numbers', shortEn: 'Num', chapters: 36, aliases: ['num', 'numbers', 'ginti', 'गिनती', 'गिन'] },
  { id: 'DEU', order: 5, testament: 'OT', category: 'pentateuch', nameHi: 'व्यवस्थाविवरण', shortHi: 'व्यव.', nameEn: 'Deuteronomy', shortEn: 'Deu', chapters: 34, aliases: ['deu', 'deut', 'deuteronomy', 'vyavasthavivaran', 'व्यवस्थाविवरण', 'व्यव'] },

  { id: 'JOS', order: 6, testament: 'OT', category: 'history', nameHi: 'यहोशू', shortHi: 'यहो.', nameEn: 'Joshua', shortEn: 'Jos', chapters: 24, aliases: ['jos', 'josh', 'joshua', 'yahoshu', 'यहोशू', 'यहो'] },
  { id: 'JDG', order: 7, testament: 'OT', category: 'history', nameHi: 'न्यायियों', shortHi: 'न्या.', nameEn: 'Judges', shortEn: 'Jdg', chapters: 21, aliases: ['jdg', 'judg', 'judges', 'nyayiyon', 'न्यायियों', 'न्या'] },
  { id: 'RUT', order: 8, testament: 'OT', category: 'history', nameHi: 'रूत', shortHi: 'रूत', nameEn: 'Ruth', shortEn: 'Rut', chapters: 4, aliases: ['rut', 'ruth', 'रूत'] },
  { id: '1SA', order: 9, testament: 'OT', category: 'history', nameHi: '1 शमूएल', shortHi: '1 शमू.', nameEn: '1 Samuel', shortEn: '1Sa', chapters: 31, aliases: ['1sa', '1sam', '1 samuel', '1 शमूएल', '1शमूएल', 'शमूएल 1', '1samuel'] },
  { id: '2SA', order: 10, testament: 'OT', category: 'history', nameHi: '2 शमूएल', shortHi: '2 शमू.', nameEn: '2 Samuel', shortEn: '2Sa', chapters: 24, aliases: ['2sa', '2sam', '2 samuel', '2 शमूएल', '2शमूएल', '2samuel'] },
  { id: '1KI', order: 11, testament: 'OT', category: 'history', nameHi: '1 राजा', shortHi: '1 राजा', nameEn: '1 Kings', shortEn: '1Ki', chapters: 22, aliases: ['1ki', '1kgs', '1 kings', '1 राजा', '1राजा', '1kings'] },
  { id: '2KI', order: 12, testament: 'OT', category: 'history', nameHi: '2 राजा', shortHi: '2 राजा', nameEn: '2 Kings', shortEn: '2Ki', chapters: 25, aliases: ['2ki', '2kgs', '2 kings', '2 राजा', '2राजा', '2kings'] },
  { id: '1CH', order: 13, testament: 'OT', category: 'history', nameHi: '1 इतिहास', shortHi: '1 इति.', nameEn: '1 Chronicles', shortEn: '1Ch', chapters: 29, aliases: ['1ch', '1chr', '1 chronicles', '1 इतिहास', '1इतिहास', '1chronicles'] },
  { id: '2CH', order: 14, testament: 'OT', category: 'history', nameHi: '2 इतिहास', shortHi: '2 इति.', nameEn: '2 Chronicles', shortEn: '2Ch', chapters: 36, aliases: ['2ch', '2chr', '2 chronicles', '2 इतिहास', '2इतिहास', '2chronicles'] },
  { id: 'EZR', order: 15, testament: 'OT', category: 'history', nameHi: 'एज्रा', shortHi: 'एज्रा', nameEn: 'Ezra', shortEn: 'Ezr', chapters: 10, aliases: ['ezr', 'ezra', 'एज्रा'] },
  { id: 'NEH', order: 16, testament: 'OT', category: 'history', nameHi: 'नहेमायाह', shortHi: 'नहे.', nameEn: 'Nehemiah', shortEn: 'Neh', chapters: 13, aliases: ['neh', 'nehemiah', 'नहेमायाह', 'नहेम्याह', 'नहे'] },
  { id: 'EST', order: 17, testament: 'OT', category: 'history', nameHi: 'एस्तेर', shortHi: 'एस्ते.', nameEn: 'Esther', shortEn: 'Est', chapters: 10, aliases: ['est', 'esther', 'एस्तेर', 'एस्ते'] },

  { id: 'JOB', order: 18, testament: 'OT', category: 'poetry', nameHi: 'अय्यूब', shortHi: 'अय्यू.', nameEn: 'Job', shortEn: 'Job', chapters: 42, aliases: ['job', 'ayyub', 'अय्यूब', 'अय्यू'] },
  { id: 'PSA', order: 19, testament: 'OT', category: 'poetry', nameHi: 'भजन संहिता', shortHi: 'भज.', nameEn: 'Psalms', shortEn: 'Psa', chapters: 150, aliases: ['psa', 'ps', 'psalm', 'psalms', 'bhajan', 'bhajan sanhita', 'भजन संहिता', 'भजन', 'भज'] },
  { id: 'PRO', order: 20, testament: 'OT', category: 'poetry', nameHi: 'नीतिवचन', shortHi: 'नीति.', nameEn: 'Proverbs', shortEn: 'Pro', chapters: 31, aliases: ['pro', 'prov', 'proverbs', 'nitivachan', 'नीतिवचन', 'नीति'] },
  { id: 'ECC', order: 21, testament: 'OT', category: 'poetry', nameHi: 'सभोपदेशक', shortHi: 'सभो.', nameEn: 'Ecclesiastes', shortEn: 'Ecc', chapters: 12, aliases: ['ecc', 'eccl', 'ecclesiastes', 'सभोपदेशक', 'सभो'] },
  { id: 'SNG', order: 22, testament: 'OT', category: 'poetry', nameHi: 'श्रेष्ठगीत', shortHi: 'श्रेष्ठ.', nameEn: 'Song of Solomon', shortEn: 'Sng', chapters: 8, aliases: ['sng', 'song', 'sos', 'song of solomon', 'song of songs', 'श्रेष्ठगीत', 'श्रेष्ठ'] },

  { id: 'ISA', order: 23, testament: 'OT', category: 'major_prophets', nameHi: 'यशायाह', shortHi: 'यशा.', nameEn: 'Isaiah', shortEn: 'Isa', chapters: 66, aliases: ['isa', 'isaiah', 'yashayah', 'यशायाह', 'यशा'] },
  { id: 'JER', order: 24, testament: 'OT', category: 'major_prophets', nameHi: 'यिर्मयाह', shortHi: 'यिर्म.', nameEn: 'Jeremiah', shortEn: 'Jer', chapters: 52, aliases: ['jer', 'jeremiah', 'yirmayah', 'यिर्मयाह', 'यिर्म'] },
  { id: 'LAM', order: 25, testament: 'OT', category: 'major_prophets', nameHi: 'विलापगीत', shortHi: 'विला.', nameEn: 'Lamentations', shortEn: 'Lam', chapters: 5, aliases: ['lam', 'lamentations', 'विलापगीत', 'विला'] },
  { id: 'EZK', order: 26, testament: 'OT', category: 'major_prophets', nameHi: 'यहेजकेल', shortHi: 'यहे.', nameEn: 'Ezekiel', shortEn: 'Ezk', chapters: 48, aliases: ['ezk', 'eze', 'ezek', 'ezekiel', 'यहेजकेल', 'यहे'] },
  { id: 'DAN', order: 27, testament: 'OT', category: 'major_prophets', nameHi: 'दानिय्येल', shortHi: 'दानि.', nameEn: 'Daniel', shortEn: 'Dan', chapters: 12, aliases: ['dan', 'daniel', 'daniyyel', 'दानिय्येल', 'दानियल', 'दानि'] },

  { id: 'HOS', order: 28, testament: 'OT', category: 'minor_prophets', nameHi: 'होशे', shortHi: 'होशे', nameEn: 'Hosea', shortEn: 'Hos', chapters: 14, aliases: ['hos', 'hosea', 'होशे'] },
  { id: 'JOL', order: 29, testament: 'OT', category: 'minor_prophets', nameHi: 'योएल', shortHi: 'योएल', nameEn: 'Joel', shortEn: 'Jol', chapters: 3, aliases: ['jol', 'joel', 'योएल'] },
  { id: 'AMO', order: 30, testament: 'OT', category: 'minor_prophets', nameHi: 'आमोस', shortHi: 'आमोस', nameEn: 'Amos', shortEn: 'Amo', chapters: 9, aliases: ['amo', 'amos', 'आमोस'] },
  { id: 'OBA', order: 31, testament: 'OT', category: 'minor_prophets', nameHi: 'ओबद्याह', shortHi: 'ओब.', nameEn: 'Obadiah', shortEn: 'Oba', chapters: 1, aliases: ['oba', 'obad', 'obadiah', 'ओबद्याह'] },
  { id: 'JON', order: 32, testament: 'OT', category: 'minor_prophets', nameHi: 'योना', shortHi: 'योना', nameEn: 'Jonah', shortEn: 'Jon', chapters: 4, aliases: ['jon', 'jonah', 'योना'] },
  { id: 'MIC', order: 33, testament: 'OT', category: 'minor_prophets', nameHi: 'मीका', shortHi: 'मीका', nameEn: 'Micah', shortEn: 'Mic', chapters: 7, aliases: ['mic', 'micah', 'मीका'] },
  { id: 'NAM', order: 34, testament: 'OT', category: 'minor_prophets', nameHi: 'नहूम', shortHi: 'नहूम', nameEn: 'Nahum', shortEn: 'Nam', chapters: 3, aliases: ['nam', 'nah', 'nahum', 'नहूम'] },
  { id: 'HAB', order: 35, testament: 'OT', category: 'minor_prophets', nameHi: 'हबक्कूक', shortHi: 'हब.', nameEn: 'Habakkuk', shortEn: 'Hab', chapters: 3, aliases: ['hab', 'habakkuk', 'हबक्कूक', 'हब'] },
  { id: 'ZEP', order: 36, testament: 'OT', category: 'minor_prophets', nameHi: 'सपन्याह', shortHi: 'सप.', nameEn: 'Zephaniah', shortEn: 'Zep', chapters: 3, aliases: ['zep', 'zeph', 'zephaniah', 'सपन्याह', 'सप'] },
  { id: 'HAG', order: 37, testament: 'OT', category: 'minor_prophets', nameHi: 'हाग्गै', shortHi: 'हाग्गै', nameEn: 'Haggai', shortEn: 'Hag', chapters: 2, aliases: ['hag', 'haggai', 'हाग्गै'] },
  { id: 'ZEC', order: 38, testament: 'OT', category: 'minor_prophets', nameHi: 'जकर्याह', shortHi: 'जक.', nameEn: 'Zechariah', shortEn: 'Zec', chapters: 14, aliases: ['zec', 'zech', 'zechariah', 'जकर्याह', 'जक'] },
  { id: 'MAL', order: 39, testament: 'OT', category: 'minor_prophets', nameHi: 'मलाकी', shortHi: 'मला.', nameEn: 'Malachi', shortEn: 'Mal', chapters: 4, aliases: ['mal', 'malachi', 'मलाकी', 'मला'] },

  // New Testament (27 books)
  { id: 'MAT', order: 40, testament: 'NT', category: 'gospels', nameHi: 'मत्ती', shortHi: 'मत्ती', nameEn: 'Matthew', shortEn: 'Mat', chapters: 28, aliases: ['mat', 'matt', 'matthew', 'matti', 'मत्ती'] },
  { id: 'MRK', order: 41, testament: 'NT', category: 'gospels', nameHi: 'मरकुस', shortHi: 'मर.', nameEn: 'Mark', shortEn: 'Mrk', chapters: 16, aliases: ['mrk', 'mark', 'markus', 'मरकुस', 'मर'] },
  { id: 'LUK', order: 42, testament: 'NT', category: 'gospels', nameHi: 'लूका', shortHi: 'लूका', nameEn: 'Luke', shortEn: 'Luk', chapters: 24, aliases: ['luk', 'luke', 'luka', 'लूका'] },
  { id: 'JHN', order: 43, testament: 'NT', category: 'gospels', nameHi: 'यूहन्ना', shortHi: 'यूह.', nameEn: 'John', shortEn: 'Jhn', chapters: 21, aliases: ['jhn', 'jn', 'john', 'yuhanna', 'यूहन्ना', 'यूह', 'योहन्ना'] },
  { id: 'ACT', order: 44, testament: 'NT', category: 'acts', nameHi: 'प्रेरितों के काम', shortHi: 'प्रेरि.', nameEn: 'Acts', shortEn: 'Act', chapters: 28, aliases: ['act', 'acts', 'prerit', 'प्रेरितों के काम', 'प्रेरितों', 'प्रेरि'] },

  { id: 'ROM', order: 45, testament: 'NT', category: 'epistles', nameHi: 'रोमियों', shortHi: 'रोमि.', nameEn: 'Romans', shortEn: 'Rom', chapters: 16, aliases: ['rom', 'romans', 'romiyon', 'रोमियों', 'रोमि'] },
  { id: '1CO', order: 46, testament: 'NT', category: 'epistles', nameHi: '1 कुरिन्थियों', shortHi: '1 कुरि.', nameEn: '1 Corinthians', shortEn: '1Co', chapters: 16, aliases: ['1co', '1cor', '1 corinthians', '1 कुरिन्थियों', '1कुरिन्थियों', '1corinthians'] },
  { id: '2CO', order: 47, testament: 'NT', category: 'epistles', nameHi: '2 कुरिन्थियों', shortHi: '2 कुरि.', nameEn: '2 Corinthians', shortEn: '2Co', chapters: 13, aliases: ['2co', '2cor', '2 corinthians', '2 कुरिन्थियों', '2कुरिन्थियों', '2corinthians'] },
  { id: 'GAL', order: 48, testament: 'NT', category: 'epistles', nameHi: 'गलातियों', shortHi: 'गला.', nameEn: 'Galatians', shortEn: 'Gal', chapters: 6, aliases: ['gal', 'galatians', 'गलातियों', 'गला'] },
  { id: 'EPH', order: 49, testament: 'NT', category: 'epistles', nameHi: 'इफिसियों', shortHi: 'इफि.', nameEn: 'Ephesians', shortEn: 'Eph', chapters: 6, aliases: ['eph', 'ephesians', 'इफिसियों', 'इफि'] },
  { id: 'PHP', order: 50, testament: 'NT', category: 'epistles', nameHi: 'फिलिप्पियों', shortHi: 'फिलि.', nameEn: 'Philippians', shortEn: 'Php', chapters: 4, aliases: ['php', 'phil', 'philippians', 'फिलिप्पियों', 'फिलि'] },
  { id: 'COL', order: 51, testament: 'NT', category: 'epistles', nameHi: 'कुलुस्सियों', shortHi: 'कुलु.', nameEn: 'Colossians', shortEn: 'Col', chapters: 4, aliases: ['col', 'colossians', 'कुलुस्सियों', 'कुलु'] },
  { id: '1TH', order: 52, testament: 'NT', category: 'epistles', nameHi: '1 थिस्सलुनीकियों', shortHi: '1 थिस्स.', nameEn: '1 Thessalonians', shortEn: '1Th', chapters: 5, aliases: ['1th', '1thess', '1 thessalonians', '1 थिस्सलुनीकियों', '1thessalonians'] },
  { id: '2TH', order: 53, testament: 'NT', category: 'epistles', nameHi: '2 थिस्सलुनीकियों', shortHi: '2 थिस्स.', nameEn: '2 Thessalonians', shortEn: '2Th', chapters: 3, aliases: ['2th', '2thess', '2 thessalonians', '2 थिस्सलुनीकियों', '2thessalonians'] },
  { id: '1TI', order: 54, testament: 'NT', category: 'epistles', nameHi: '1 तीमुथियुस', shortHi: '1 तीमु.', nameEn: '1 Timothy', shortEn: '1Ti', chapters: 6, aliases: ['1ti', '1tim', '1 timothy', '1 तीमुथियुस', '1timothy'] },
  { id: '2TI', order: 55, testament: 'NT', category: 'epistles', nameHi: '2 तीमुथियुस', shortHi: '2 तीमु.', nameEn: '2 Timothy', shortEn: '2Ti', chapters: 4, aliases: ['2ti', '2tim', '2 timothy', '2 तीमुथियुस', '2timothy'] },
  { id: 'TIT', order: 56, testament: 'NT', category: 'epistles', nameHi: 'तीतुस', shortHi: 'तीतु.', nameEn: 'Titus', shortEn: 'Tit', chapters: 3, aliases: ['tit', 'titus', 'तीतुस'] },
  { id: 'PHM', order: 57, testament: 'NT', category: 'epistles', nameHi: 'फिलेमोन', shortHi: 'फिले.', nameEn: 'Philemon', shortEn: 'Phm', chapters: 1, aliases: ['phm', 'phlm', 'philemon', 'फिलेमोन'] },
  { id: 'HEB', order: 58, testament: 'NT', category: 'epistles', nameHi: 'इब्रानियों', shortHi: 'इब्रा.', nameEn: 'Hebrews', shortEn: 'Heb', chapters: 13, aliases: ['heb', 'hebrews', 'इब्रानियों', 'इब्रा'] },
  { id: 'JAS', order: 59, testament: 'NT', category: 'epistles', nameHi: 'याकूब', shortHi: 'याकू.', nameEn: 'James', shortEn: 'Jas', chapters: 5, aliases: ['jas', 'james', 'याकूब', 'याकू'] },
  { id: '1PE', order: 60, testament: 'NT', category: 'epistles', nameHi: '1 पतरस', shortHi: '1 पत.', nameEn: '1 Peter', shortEn: '1Pe', chapters: 5, aliases: ['1pe', '1pet', '1 peter', '1 पतरस', '1पतरस', '1peter'] },
  { id: '2PE', order: 61, testament: 'NT', category: 'epistles', nameHi: '2 पतरस', shortHi: '2 पत.', nameEn: '2 Peter', shortEn: '2Pe', chapters: 3, aliases: ['2pe', '2pet', '2 peter', '2 पतरस', '2पतरस', '2peter'] },
  { id: '1JN', order: 62, testament: 'NT', category: 'epistles', nameHi: '1 यूहन्ना', shortHi: '1 यूह.', nameEn: '1 John', shortEn: '1Jn', chapters: 5, aliases: ['1jn', '1jhn', '1 john', '1 यूहन्ना', '1यूहन्ना', '1john'] },
  { id: '2JN', order: 63, testament: 'NT', category: 'epistles', nameHi: '2 यूहन्ना', shortHi: '2 यूह.', nameEn: '2 John', shortEn: '2Jn', chapters: 1, aliases: ['2jn', '2jhn', '2 john', '2 यूहन्ना', '2यूहन्ना', '2john'] },
  { id: '3JN', order: 64, testament: 'NT', category: 'epistles', nameHi: '3 यूहन्ना', shortHi: '3 यूह.', nameEn: '3 John', shortEn: '3Jn', chapters: 1, aliases: ['3jn', '3jhn', '3 john', '3 यूहन्ना', '3यूहन्ना', '3john'] },
  { id: 'JUD', order: 65, testament: 'NT', category: 'epistles', nameHi: 'यहूदा', shortHi: 'यहू.', nameEn: 'Jude', shortEn: 'Jud', chapters: 1, aliases: ['jud', 'jude', 'यहूदा'] },

  { id: 'REV', order: 66, testament: 'NT', category: 'revelation', nameHi: 'प्रकाशितवाक्य', shortHi: 'प्रका.', nameEn: 'Revelation', shortEn: 'Rev', chapters: 22, aliases: ['rev', 'revelation', 'prakashitvakya', 'प्रकाशितवाक्य', 'प्रका'] },
];

export const BOOK_MAP: Record<string, BookMeta> = BOOKS.reduce((acc, b) => {
  acc[b.id] = b;
  return acc;
}, {} as Record<string, BookMeta>);

export function getBookById(id: string): BookMeta | undefined {
  return BOOK_MAP[id];
}

export function getNextChapter(bookId: string, chapter: number): { bookId: string; chapter: number } | null {
  const book = BOOK_MAP[bookId];
  if (!book) return null;
  if (chapter < book.chapters) {
    return { bookId, chapter: chapter + 1 };
  }
  const idx = BOOKS.findIndex((b) => b.id === bookId);
  if (idx >= 0 && idx < BOOKS.length - 1) {
    return { bookId: BOOKS[idx + 1].id, chapter: 1 };
  }
  return null;
}

export function getPrevChapter(bookId: string, chapter: number): { bookId: string; chapter: number } | null {
  const book = BOOK_MAP[bookId];
  if (!book) return null;
  if (chapter > 1) {
    return { bookId, chapter: chapter - 1 };
  }
  const idx = BOOKS.findIndex((b) => b.id === bookId);
  if (idx > 0) {
    const prev = BOOKS[idx - 1];
    return { bookId: prev.id, chapter: prev.chapters };
  }
  return null;
}

export interface ParsedReference {
  book: BookMeta;
  chapter: number;
  verse?: number;
}

export function parseReference(input: string): ParsedReference | null {
  const clean = input.trim().toLowerCase().replace(/\s+/g, ' ');
  if (!clean) return null;

  // Match optional leading book name (including leading 1/2/3), followed by chapter and optional :verse
  const match = clean.match(/^([1-3]?\s*[^\d:]+?)\s+(\d+)(?:\s*[:.]\s*(\d+))?$/);
  if (!match) return null;

  const bookQuery = match[1].trim().replace(/\s+/g, ' ');
  const bookQueryNoSpace = bookQuery.replace(/\s+/g, '');
  const chapter = parseInt(match[2], 10);
  const verse = match[3] ? parseInt(match[3], 10) : undefined;

  if (Number.isNaN(chapter) || chapter < 1) return null;

  // Exact match first, then prefix match
  let matched = BOOKS.find(
    (b) =>
      b.id.toLowerCase() === bookQueryNoSpace ||
      b.nameHi.toLowerCase() === bookQuery ||
      b.nameEn.toLowerCase() === bookQuery ||
      b.aliases.some((a) => a === bookQuery || a.replace(/\s+/g, '') === bookQueryNoSpace)
  );

  if (!matched) {
    matched = BOOKS.find(
      (b) =>
        b.nameHi.toLowerCase().startsWith(bookQuery) ||
        b.nameEn.toLowerCase().startsWith(bookQuery) ||
        b.aliases.some((a) => a.startsWith(bookQuery) || a.replace(/\s+/g, '').startsWith(bookQueryNoSpace))
    );
  }

  if (!matched) return null;
  if (chapter > matched.chapters) return null;

  return { book: matched, chapter, verse };
}

export function searchBooks(query: string): BookMeta[] {
  const q = query.trim().toLowerCase();
  if (!q) return BOOKS;
  return BOOKS.filter(
    (b) =>
      b.nameHi.toLowerCase().includes(q) ||
      b.nameEn.toLowerCase().includes(q) ||
      b.id.toLowerCase().includes(q) ||
      b.aliases.some((a) => a.includes(q))
  );
}
