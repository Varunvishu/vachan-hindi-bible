import { GoogleGenAI } from '@google/genai';

type ExplainMode = 'meaning' | 'context' | 'apply' | 'crossref' | 'prayer' | 'followup';
type ExplainLang = 'hi' | 'hinglish' | 'en';

interface ChatTurn {
  role: 'user' | 'assistant';
  text: string;
}

interface ExplainRequestBody {
  reference?: string;
  verseText?: string;
  translationName?: string;
  bookName?: string;
  chapter?: number;
  verse?: string | number;
  mode?: ExplainMode;
  language?: ExplainLang;
  question?: string;
  history?: ChatTurn[];
}

const LANGUAGE_INSTRUCTIONS: Record<ExplainLang, string> = {
  hi: 'Respond in clear, warm, natural, easy-to-understand Hindi (Devanagari script). Keep Biblical names in standard Hindi form.',
  hinglish:
    'Respond in simple, warm, friendly Hinglish (Hindi written in English/Roman letters, everyday conversational Indian style).',
  en: 'Respond in clear, warm, accessible English suitable for everyday devotional study.',
};

const MODE_PROMPTS: Record<Exclude<ExplainMode, 'followup'>, string> = {
  meaning: `Explain this Bible verse clearly with these short structured sections (using exact markdown headings with bold):
### सरल अर्थ
(2–3 clear sentences explaining what the verse literally means.)

### मुख्य शिक्षा
(2–3 short bullet points with the core spiritual truth.)

### जीवन में लागू
(1–2 practical sentences on how to live this verse today.)

### छोटी प्रार्थना
(A short 2-sentence personal prayer inspired by this verse.)`,

  context: `Give the background and context of this Bible verse in short, clear sections:
### ऐतिहासिक संदर्भ
(Who wrote/spoke it, to whom, and what was happening around this chapter.)

### प्रमुख शब्द का अर्थ
(Explain 1–2 important words or phrases from the verse in simple language, mentioning Hebrew/Greek meaning only if genuinely helpful.)

### मुख्य संदेश
(1–2 sentences summarizing why this context matters.)`,

  apply: `Explain how a believer can practically apply this Bible verse in everyday life:
### आज के जीवन में अर्थ
(2 clear sentences connecting the verse to modern life, family, work, or stress.)

### 3 व्यावहारिक कदम
(3 concrete, simple actions the reader can practice today.)

### आत्म-चिंतन प्रश्न
(1 gentle question to think and pray about today.)`,

  crossref: `List 4–5 closely related Bible verses that deepen the meaning of this verse. For each one, give:
- **संदर्भ (Book Chapter:Verse)** — short 1-sentence explanation of how it connects to this verse.
Use standard Hindi book names if responding in Hindi, or English book names if responding in English/Hinglish. Keep it accurate and grounded in Scripture.`,

  prayer: `Write a heartfelt, comforting, reverent personal prayer (about 6–8 lines) directly based on the truth and promises of this Bible verse. End with "आमीन।" (or "Amen." in English/Hinglish).`,
};

function getSystemInstruction(language: ExplainLang): string {
  return [
    'You are "वचन AI" (Vachan AI), a warm, faithful, humble, and accurate Bible study companion built into a Hindi Bible app.',
    'Explain Scripture faithfully, clearly, and lovingly in a way that respects mainstream historic Christian teaching across denominations.',
    'Be concise, encouraging, well-structured, and avoid unnecessary jargon or speculative/controversial claims.',
    'If a user asks a question about a verse, stay grounded in the actual verse text and surrounding biblical context.',
    LANGUAGE_INSTRUCTIONS[language],
  ].join('\n');
}

export default async function handler(req: any, res: any) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'OPTIONS') {
    res.setHeader('Allow', 'POST, OPTIONS');
    return res.status(204).end();
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST, OPTIONS');
    return res.status(405).json({ error: 'METHOD_NOT_ALLOWED', message: 'Only POST requests are allowed.' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(503).json({
      error: 'MISSING_API_KEY',
      message:
        'AI सेवा अभी सेटअप नहीं हुई है। कृपया Vercel Project Settings → Environment Variables में GEMINI_API_KEY जोड़ें।',
    });
  }

  let body: ExplainRequestBody = {};
  try {
    body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
  } catch {
    return res.status(400).json({ error: 'INVALID_JSON', message: 'Invalid request body.' });
  }

  const reference = String(body.reference || '').trim().slice(0, 120);
  const verseText = String(body.verseText || '').trim().slice(0, 3000);
  const translationName = String(body.translationName || 'Hindi IRV').trim().slice(0, 100);
  const mode: ExplainMode =
    body.mode && ['meaning', 'context', 'apply', 'crossref', 'prayer', 'followup'].includes(body.mode)
      ? body.mode
      : 'meaning';
  const language: ExplainLang =
    body.language && ['hi', 'hinglish', 'en'].includes(body.language) ? body.language : 'hi';
  const question = String(body.question || '').trim().slice(0, 500);
  const history = Array.isArray(body.history) ? body.history.slice(-6) : [];

  if (!reference || !verseText) {
    return res.status(400).json({
      error: 'MISSING_VERSE',
      message: 'कृपया पहले कोई वचन चुनें।',
    });
  }

  if (mode === 'followup' && !question) {
    return res.status(400).json({
      error: 'MISSING_QUESTION',
      message: 'कृपया इस वचन के बारे में अपना प्रश्न लिखें।',
    });
  }

  let prompt = `Bible Verse: ${reference} (${translationName})\n"${verseText}"\n\n`;

  if (mode === 'followup') {
    if (history.length > 0) {
      prompt += 'Previous conversation about this verse:\n';
      for (const turn of history) {
        const speaker = turn.role === 'user' ? 'User' : 'Vachan AI';
        prompt += `${speaker}: ${String(turn.text || '').slice(0, 1200)}\n`;
      }
      prompt += '\n';
    }
    prompt += `User's question about ${reference}: ${question}\n\nAnswer clearly, faithfully, and concisely (around 4–10 lines unless detail is needed).`;
  } else {
    prompt += MODE_PROMPTS[mode];
    if (language === 'en') {
      prompt = prompt
        .replace(/सरल अर्थ/g, 'Simple Meaning')
        .replace(/मुख्य शिक्षा/g, 'Key Teaching')
        .replace(/जीवन में लागू/g, 'Life Application')
        .replace(/छोटी प्रार्थना/g, 'Short Prayer')
        .replace(/ऐतिहासिक संदर्भ/g, 'Historical Context')
        .replace(/प्रमुख शब्द का अर्थ/g, 'Key Word Meaning')
        .replace(/मुख्य संदेश/g, 'Core Message')
        .replace(/आज के जीवन में अर्थ/g, 'Meaning for Today')
        .replace(/3 व्यावहारिक कदम/g, '3 Practical Steps')
        .replace(/आत्म-चिंतन प्रश्न/g, 'Reflection Question')
        .replace(/संदर्भ \(Book Chapter:Verse\)/g, 'Reference (Book Chapter:Verse)');
    } else if (language === 'hinglish') {
      prompt = prompt
        .replace(/सरल अर्थ/g, 'Saral Arth')
        .replace(/मुख्य शिक्षा/g, 'Mukhya Shiksha')
        .replace(/जीवन में लागू/g, 'Jeevan Mein Laagu')
        .replace(/छोटी प्रार्थना/g, 'Chhoti Prarthna')
        .replace(/ऐतिहासिक संदर्भ/g, 'Etihaasik Sandarbh')
        .replace(/प्रमुख शब्द का अर्थ/g, 'Pramukh Shabd Ka Arth')
        .replace(/मुख्य संदेश/g, 'Mukhya Sandesh')
        .replace(/आज के जीवन में अर्थ/g, 'Aaj Ke Jeevan Mein Arth')
        .replace(/3 व्यावहारिक कदम/g, '3 Practical Kadam')
        .replace(/आत्म-चिंतन प्रश्न/g, 'Chintan Prashna')
        .replace(/संदर्भ \(Book Chapter:Verse\)/g, 'Sandarbh (Book Chapter:Verse)');
    }
  }

  try {
    const client = new GoogleGenAI({ apiKey });
    const interaction = await client.interactions.create({
      model: 'gemini-helium',
      system_instruction: getSystemInstruction(language),
      input: prompt,
      store: false,
      generation_config: {
        max_output_tokens: 1400,
      },
    });

    const text = (interaction.output_text || '').trim();
    if (!text) {
      return res.status(502).json({
        error: 'EMPTY_RESPONSE',
        message: 'AI से उत्तर प्राप्त नहीं हो सका। कृपया पुनः प्रयास करें।',
      });
    }

    return res.status(200).json({
      answer: text,
      model: 'gemini-helium',
      reference,
      mode,
      language,
    });
  } catch (err: any) {
    const status = Number(err?.status || err?.statusCode || 500);
    if (status === 429) {
      return res.status(429).json({
        error: 'RATE_LIMITED',
        message: 'अभी बहुत अधिक प्रश्न पूछे जा रहे हैं। कृपया कुछ सेकंड बाद पुनः प्रयास करें।',
      });
    }
    return res.status(500).json({
      error: 'AI_ERROR',
      message: 'उत्तर तैयार करने में समस्या आई। कृपया पुनः प्रयास करें।',
    });
  }
}
