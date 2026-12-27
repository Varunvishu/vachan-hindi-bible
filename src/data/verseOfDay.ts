export interface DailyVerseRef {
  bookId: string;
  chapter: number;
  verse: number;
  fallbackText: string;
  theme: string;
}

export const VERSE_OF_THE_DAY_POOL: DailyVerseRef[] = [
  {
    bookId: 'JHN',
    chapter: 3,
    verse: 16,
    fallbackText: 'क्योंकि परमेश्वर ने जगत से ऐसा प्रेम रखा कि उसने अपना एकलौता पुत्र दे दिया, ताकि जो कोई उस पर विश्वास करे, वह नाश न हो, परन्तु अनन्त जीवन पाए।',
    theme: 'परमेश्वर का प्रेम',
  },
  {
    bookId: 'PSA',
    chapter: 23,
    verse: 1,
    fallbackText: 'यहोवा मेरा चरवाहा है, मुझे कुछ घटी न होगी।',
    theme: 'शांति और भरोसा',
  },
  {
    bookId: 'PHP',
    chapter: 4,
    verse: 13,
    fallbackText: 'जो मुझे सामर्थ्य देता है उसमें मैं सब कुछ कर सकता हूँ।',
    theme: 'सामर्थ्य',
  },
  {
    bookId: 'PRO',
    chapter: 3,
    verse: 5,
    fallbackText: 'तू अपनी समझ का सहारा न लेना, वरन् सम्पूर्ण मन से यहोवा पर भरोसा रखना।',
    theme: 'विश्वास और ज्ञान',
  },
  {
    bookId: 'JER',
    chapter: 29,
    verse: 11,
    fallbackText: 'क्योंकि यहोवा की यह वाणी है, कि जो कल्पनाएँ मैं तुम्हारे विषय करता हूँ उन्हें मैं जानता हूँ, वे हानि की नहीं, वरन् कुशल की ही हैं, और अन्त में तुम्हारी आशा पूरी करूँगा।',
    theme: 'आशा',
  },
  {
    bookId: 'ROM',
    chapter: 8,
    verse: 28,
    fallbackText: 'और हम जानते हैं कि जो लोग परमेश्वर से प्रेम रखते हैं, उनके लिये सब बातें मिलकर भलाई ही को उत्पन्न करती हैं।',
    theme: 'विश्वास',
  },
  {
    bookId: 'ISA',
    chapter: 41,
    verse: 10,
    fallbackText: 'मत डर, क्योंकि मैं तेरे संग हूँ; इधर उधर मत ताक, क्योंकि मैं तेरा परमेश्वर हूँ; मैं तुझे दृढ़ करूँगा और तेरी सहायता करूँगा।',
    theme: 'साहस',
  },
  {
    bookId: 'MAT',
    chapter: 11,
    verse: 28,
    fallbackText: 'हे सब परिश्रम करनेवालों और बोझ से दबे लोगों, मेरे पास आओ; मैं तुम्हें विश्राम दूँगा।',
    theme: 'विश्राम',
  },
  {
    bookId: 'JOS',
    chapter: 1,
    verse: 9,
    fallbackText: 'क्या मैंने तुझे आज्ञा नहीं दी? हियाव बाँधकर दृढ़ हो जा; भय न खा, और तेरा मन कच्चा न हो; क्योंकि जहाँ जहाँ तू जाएगा वहाँ वहाँ तेरा परमेश्वर यहोवा तेरे संग रहेगा।',
    theme: 'निर्भयता',
  },
  {
    bookId: 'PHP',
    chapter: 4,
    verse: 6,
    fallbackText: 'किसी भी बात की चिन्ता मत करो; परन्तु हर एक बात में तुम्हारे निवेदन, प्रार्थना और विनती के द्वारा धन्यवाद के साथ परमेश्वर के सम्मुख उपस्थित किए जाएँ।',
    theme: 'प्रार्थना',
  },
  {
    bookId: 'PSA',
    chapter: 46,
    verse: 1,
    fallbackText: 'परमेश्वर हमारा शरणस्थान और बल है, संकट में अति सहज से मिलनेवाला सहायक।',
    theme: 'शरणस्थान',
  },
  {
    bookId: 'JHN',
    chapter: 14,
    verse: 27,
    fallbackText: 'मैं तुम्हें शान्ति दिए जाता हूँ, अपनी शान्ति तुम्हें देता हूँ; जैसे संसार देता है, मैं तुम्हें नहीं देता: तुम्हारा मन व्याकुल न हो और न डरे।',
    theme: 'शांति',
  },
  {
    bookId: '1CO',
    chapter: 13,
    verse: 13,
    fallbackText: 'पर अब विश्वास, आशा, प्रेम ये तीनों स्थायी हैं; पर इनमें सबसे बड़ा प्रेम है।',
    theme: 'प्रेम',
  },
  {
    bookId: 'PSA',
    chapter: 119,
    verse: 105,
    fallbackText: 'तेरा वचन मेरे पाँव के लिये दीपक, और मेरे मार्ग के लिये उजियाला है।',
    theme: 'मार्गदर्शन',
  },
  {
    bookId: '2TI',
    chapter: 1,
    verse: 7,
    fallbackText: 'क्योंकि परमेश्वर ने हमें भय की नहीं, पर सामर्थ्य, और प्रेम, और संयम की आत्मा दी है।',
    theme: 'आत्मबल',
  },
  {
    bookId: 'LAM',
    chapter: 3,
    verse: 22,
    fallbackText: 'यहोवा की करुणाएँ समाप्त नहीं होतीं; उसकी दया कभी नहीं चूकती; वे प्रति भोर नई होती हैं; तेरी सच्चाई महान है।',
    theme: 'दया',
  },
  {
    bookId: 'MAT',
    chapter: 6,
    verse: 33,
    fallbackText: 'इसलिये पहले तुम परमेश्वर के राज्य और उसके धर्म की खोज करो तो ये सब वस्तुएँ भी तुम्हें मिल जाएँगी।',
    theme: 'प्राथमिकता',
  },
  {
    bookId: 'HEB',
    chapter: 11,
    verse: 1,
    fallbackText: 'अब विश्वास आशा की हुई वस्तुओं का निश्चय, और अनदेखी वस्तुओं का प्रमाण है।',
    theme: 'विश्वास',
  },
  {
    bookId: 'ROM',
    chapter: 12,
    verse: 2,
    fallbackText: 'और इस संसार के सदृश न बनो; परन्तु तुम्हारी बुद्धि के नए हो जाने से तुम्हारा चाल-चलन भी बदलता जाए।',
    theme: 'नवीनीकरण',
  },
  {
    bookId: 'PSA',
    chapter: 27,
    verse: 1,
    fallbackText: 'यहोवा मेरी ज्योति और मेरा उद्धार है; मैं किससे डरूँ? यहोवा मेरे जीवन का दृढ़ गढ़ ठहरा है, मैं किसका भय खाऊँ?',
    theme: 'ज्योति',
  },
  {
    bookId: 'GAL',
    chapter: 5,
    verse: 22,
    fallbackText: 'पर आत्मा का फल प्रेम, आनन्द, शान्ति, धीरज, कृपा, भलाई, विश्वास, नम्रता, और संयम हैं।',
    theme: 'आत्मा का फल',
  },
  {
    bookId: 'PRO',
    chapter: 16,
    verse: 3,
    fallbackText: 'अपने कामों को यहोवा पर डाल दे, इससे तेरी कल्पनाएँ सिद्ध होंगी।',
    theme: 'समर्पण',
  },
  {
    bookId: 'ISA',
    chapter: 40,
    verse: 31,
    fallbackText: 'परन्तु जो यहोवा की बाट जोहते हैं, वे नया बल प्राप्त करते जाएँगे, वे उकाबों के समान पंख फैलाकर उड़ेंगे।',
    theme: 'नवीन बल',
  },
  {
    bookId: '1PE',
    chapter: 5,
    verse: 7,
    fallbackText: 'अपनी सारी चिन्ता उसी पर डाल दो, क्योंकि उसको तुम्हारा ध्यान है।',
    theme: 'देखभाल',
  },
];

export function getTodayVerseRef(): DailyVerseRef {
  const now = new Date();
  const start = new Date(now.getFullYear(), 0, 0);
  const diff = now.getTime() - start.getTime();
  const dayOfYear = Math.floor(diff / 86400000);
  return VERSE_OF_THE_DAY_POOL[dayOfYear % VERSE_OF_THE_DAY_POOL.length];
}

export interface GuidedTopic {
  id: string;
  label: string;
  sublabel: string;
  emoji: string;
  colorFrom: string;
  colorTo: string;
  verses: { bookId: string; chapter: number; verse: number }[];
}

export const GUIDED_TOPICS: GuidedTopic[] = [
  {
    id: 'peace',
    label: 'शांति',
    sublabel: 'Peace',
    emoji: '🕊️',
    colorFrom: '#2F6F7E',
    colorTo: '#4E9AA8',
    verses: [
      { bookId: 'JHN', chapter: 14, verse: 27 },
      { bookId: 'PHP', chapter: 4, verse: 7 },
      { bookId: 'ISA', chapter: 26, verse: 3 },
      { bookId: 'PSA', chapter: 29, verse: 11 },
      { bookId: 'MAT', chapter: 11, verse: 28 },
    ],
  },
  {
    id: 'hope',
    label: 'आशा',
    sublabel: 'Hope',
    emoji: '🌅',
    colorFrom: '#C26A36',
    colorTo: '#E39A54',
    verses: [
      { bookId: 'JER', chapter: 29, verse: 11 },
      { bookId: 'ROM', chapter: 15, verse: 13 },
      { bookId: 'PSA', chapter: 42, verse: 5 },
      { bookId: 'ISA', chapter: 40, verse: 31 },
      { bookId: 'HEB', chapter: 10, verse: 23 },
    ],
  },
  {
    id: 'love',
    label: 'प्रेम',
    sublabel: 'Love',
    emoji: '❤️',
    colorFrom: '#A83232',
    colorTo: '#D15B5B',
    verses: [
      { bookId: 'JHN', chapter: 3, verse: 16 },
      { bookId: '1CO', chapter: 13, verse: 4 },
      { bookId: '1JN', chapter: 4, verse: 19 },
      { bookId: 'ROM', chapter: 8, verse: 38 },
      { bookId: 'PRO', chapter: 10, verse: 12 },
    ],
  },
  {
    id: 'prayer',
    label: 'प्रार्थना',
    sublabel: 'Prayer',
    emoji: '🙏',
    colorFrom: '#584B8C',
    colorTo: '#8474BA',
    verses: [
      { bookId: 'PHP', chapter: 4, verse: 6 },
      { bookId: 'MAT', chapter: 7, verse: 7 },
      { bookId: '1TH', chapter: 5, verse: 17 },
      { bookId: 'JER', chapter: 33, verse: 3 },
      { bookId: 'PSA', chapter: 145, verse: 18 },
    ],
  },
  {
    id: 'strength',
    label: 'शक्ति',
    sublabel: 'Strength',
    emoji: '⛰️',
    colorFrom: '#3B634B',
    colorTo: '#5B8F6F',
    verses: [
      { bookId: 'PHP', chapter: 4, verse: 13 },
      { bookId: 'ISA', chapter: 41, verse: 10 },
      { bookId: 'PSA', chapter: 46, verse: 1 },
      { bookId: '2TI', chapter: 1, verse: 7 },
      { bookId: 'JOS', chapter: 1, verse: 9 },
    ],
  },
  {
    id: 'forgiveness',
    label: 'क्षमा',
    sublabel: 'Forgiveness',
    emoji: '✨',
    colorFrom: '#8C6239',
    colorTo: '#BA8B59',
    verses: [
      { bookId: '1JN', chapter: 1, verse: 9 },
      { bookId: 'EPH', chapter: 4, verse: 32 },
      { bookId: 'COL', chapter: 3, verse: 13 },
      { bookId: 'PSA', chapter: 103, verse: 12 },
      { bookId: 'MAT', chapter: 6, verse: 14 },
    ],
  },
  {
    id: 'wisdom',
    label: 'ज्ञान',
    sublabel: 'Wisdom',
    emoji: '📖',
    colorFrom: '#4A5568',
    colorTo: '#718096',
    verses: [
      { bookId: 'JAS', chapter: 1, verse: 5 },
      { bookId: 'PRO', chapter: 3, verse: 5 },
      { bookId: 'PRO', chapter: 9, verse: 10 },
      { bookId: 'PSA', chapter: 119, verse: 105 },
      { bookId: 'COL', chapter: 3, verse: 16 },
    ],
  },
  {
    id: 'gratitude',
    label: 'धन्यवाद',
    sublabel: 'Gratitude',
    emoji: '🌿',
    colorFrom: '#5C6F38',
    colorTo: '#839D52',
    verses: [
      { bookId: '1TH', chapter: 5, verse: 18 },
      { bookId: 'PSA', chapter: 107, verse: 1 },
      { bookId: 'PSA', chapter: 100, verse: 4 },
      { bookId: 'COL', chapter: 3, verse: 17 },
      { bookId: 'PSA', chapter: 118, verse: 24 },
    ],
  },
];
