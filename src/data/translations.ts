import { TranslationMeta, TranslationId } from '../types/bible';

export const TRANSLATIONS: TranslationMeta[] = [
  {
    id: 'HINIRV',
    shortName: 'IRV',
    name: 'इंडियन रिवाइज्ड वर्जन',
    englishName: 'Hindi Indian Revised Version (IRV)',
    language: 'hin',
    languageLabel: 'हिन्दी',
    description: 'स्पष्ट, आधुनिक और मूल पाठ के प्रति विश्वसनीय हिन्दी अनुवाद — ऑडियो बाइबल और लाल अक्षरों (यीशु के वचन) के साथ।',
    publisher: 'Bridge Connectivity Solutions Pvt. Ltd.',
    licenseName: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
    website: 'https://ebible.org/Scriptures/details.php?id=hin2017',
    hasAudio: true,
    year: '2019',
    badge: 'ऑडियो सहित',
  },
  {
    id: 'hin_cvb',
    shortName: 'CVB',
    name: 'हिन्दी समकालीन संस्करण',
    englishName: 'Biblica® Open Hindi Contemporary Version',
    language: 'hin',
    languageLabel: 'हिन्दी',
    description: 'सरल, प्रवाहपूर्ण और रोज़मर्रा की आधुनिक हिन्दी में लिखा गया नवीनतम मुक्त-लाइसेंस संस्करण।',
    publisher: 'Biblica®, Inc.',
    licenseName: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
    website: 'https://ebible.org/Scriptures/details.php?id=hincv',
    hasAudio: false,
    year: '2020',
    badge: 'सरल हिन्दी',
  },
  {
    id: 'BSB',
    shortName: 'BSB',
    name: 'Berean Standard Bible',
    englishName: 'Berean Standard Bible',
    language: 'eng',
    languageLabel: 'English',
    description: 'Modern, faithful English translation ideal for side-by-side comparison with Hindi.',
    publisher: 'Berean Bible / Bible Hub',
    licenseName: 'Public Domain',
    licenseUrl: 'https://berean.bible/',
    website: 'https://berean.bible/',
    hasAudio: true,
    year: '2023',
    badge: 'Modern EN',
  },
  {
    id: 'eng_web',
    shortName: 'WEB',
    name: 'World English Bible',
    englishName: 'World English Bible Classic',
    language: 'eng',
    languageLabel: 'English',
    description: 'Public domain modern English Bible suitable for parallel reading and study.',
    publisher: 'World English Bible',
    licenseName: 'Public Domain',
    licenseUrl: 'https://ebible.org/Scriptures/details.php?id=eng-web',
    website: 'https://ebible.org/Scriptures/details.php?id=eng-web',
    hasAudio: false,
    year: '2020',
    badge: 'Public Domain',
  },
  {
    id: 'eng_kjv',
    shortName: 'KJV',
    name: 'King James Version',
    englishName: 'King James (Authorized) Version',
    language: 'eng',
    languageLabel: 'English',
    description: 'Classic historic English translation (1769 standardized edition).',
    publisher: 'Public Domain',
    licenseName: 'Public Domain',
    licenseUrl: 'https://ebible.org/Scriptures/details.php?id=eng-kjv2006',
    website: 'https://ebible.org/Scriptures/details.php?id=eng-kjv2006',
    hasAudio: false,
    year: '1769',
    badge: 'Classic EN',
  },
];

export const TRANSLATION_MAP: Record<TranslationId, TranslationMeta> = TRANSLATIONS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<TranslationId, TranslationMeta>
);

export const HINDI_TRANSLATIONS = TRANSLATIONS.filter((t) => t.language === 'hin');
export const ENGLISH_TRANSLATIONS = TRANSLATIONS.filter((t) => t.language === 'eng');
