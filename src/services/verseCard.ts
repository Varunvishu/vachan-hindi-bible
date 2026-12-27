export interface VerseCardTemplate {
  id: string;
  name: string;
  from: string;
  mid?: string;
  to: string;
  textColor: string;
  subColor: string;
  accentColor: string;
  isLight?: boolean;
}

export const VERSE_CARD_TEMPLATES: VerseCardTemplate[] = [
  {
    id: 'terracotta',
    name: 'संध्या (Dawn)',
    from: '#7A241C',
    mid: '#B54534',
    to: '#DE7E4E',
    textColor: '#FFF9F2',
    subColor: 'rgba(255, 245, 230, 0.85)',
    accentColor: '#FFD89E',
  },
  {
    id: 'ocean',
    name: 'शांति (Ocean)',
    from: '#133A4A',
    mid: '#235F73',
    to: '#4A8D9A',
    textColor: '#F3FAFC',
    subColor: 'rgba(235, 248, 252, 0.84)',
    accentColor: '#A9E3EE',
  },
  {
    id: 'parchment',
    name: 'चर्मपत्र (Parchment)',
    from: '#F6EEDF',
    mid: '#EFE2CA',
    to: '#E5D3B3',
    textColor: '#2E2318',
    subColor: '#6E5A44',
    accentColor: '#A4462F',
    isLight: true,
  },
  {
    id: 'midnight',
    name: 'रात्रि (Midnight)',
    from: '#0E121D',
    mid: '#1C2438',
    to: '#2B324D',
    textColor: '#F4F1EA',
    subColor: 'rgba(235, 230, 220, 0.78)',
    accentColor: '#E8BC72',
  },
  {
    id: 'olive',
    name: 'जैतून (Olive)',
    from: '#233B2E',
    mid: '#385C47',
    to: '#5A7F60',
    textColor: '#F5F7F0',
    subColor: 'rgba(240, 244, 234, 0.84)',
    accentColor: '#D9D29A',
  },
  {
    id: 'plum',
    name: 'गरिमा (Sanctuary)',
    from: '#301F47',
    mid: '#523670',
    to: '#7D5482',
    textColor: '#FAF5FF',
    subColor: 'rgba(245, 236, 255, 0.84)',
    accentColor: '#F4C995',
  },
  {
    id: 'golden',
    name: 'प्रभात (Golden)',
    from: '#8F5B1F',
    mid: '#C48A34',
    to: '#E3B86A',
    textColor: '#FFFDF8',
    subColor: 'rgba(255, 250, 238, 0.88)',
    accentColor: '#FFF1C2',
  },
  {
    id: 'minimal',
    name: 'श्वेत (Minimal)',
    from: '#FFFFFF',
    mid: '#FAF8F5',
    to: '#F1EDE6',
    textColor: '#1E1B18',
    subColor: '#6B645C',
    accentColor: '#B54534',
    isLight: true,
  },
];

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = '';

  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export interface RenderCardOptions {
  text: string;
  reference: string;
  translationLabel: string;
  template: VerseCardTemplate;
  ratio: '1:1' | '9:16';
  align: 'center' | 'left';
  scale: number; // 0.85 - 1.2
}

export async function renderVerseCardToCanvas(
  canvas: HTMLCanvasElement,
  opts: RenderCardOptions
): Promise<void> {
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }

  const width = 1080;
  const height = opts.ratio === '9:16' ? 1920 : 1080;
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Gradient background
  const grad = ctx.createLinearGradient(0, 0, width, height);
  grad.addColorStop(0, opts.template.from);
  if (opts.template.mid) grad.addColorStop(0.55, opts.template.mid);
  grad.addColorStop(1, opts.template.to);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Subtle decorative glow orbs
  const orb1 = ctx.createRadialGradient(width * 0.82, height * 0.16, 20, width * 0.82, height * 0.16, width * 0.58);
  orb1.addColorStop(0, opts.template.isLight ? 'rgba(181,69,52,0.08)' : 'rgba(255,255,255,0.14)');
  orb1.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = orb1;
  ctx.fillRect(0, 0, width, height);

  const orb2 = ctx.createRadialGradient(width * 0.14, height * 0.86, 20, width * 0.14, height * 0.86, width * 0.55);
  orb2.addColorStop(0, opts.template.isLight ? 'rgba(200,146,58,0.12)' : 'rgba(0,0,0,0.22)');
  orb2.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = orb2;
  ctx.fillRect(0, 0, width, height);

  // Delicate inner frame border
  const inset = 54;
  ctx.strokeStyle = opts.template.isLight ? 'rgba(46,35,24,0.14)' : 'rgba(255,255,255,0.2)';
  ctx.lineWidth = 2;
  ctx.strokeRect(inset, inset, width - inset * 2, height - inset * 2);

  // Top decorative mark (cross + hairline)
  const centerX = width / 2;
  ctx.fillStyle = opts.template.accentColor;
  ctx.font = '600 56px "Noto Serif Devanagari", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('“', centerX, opts.ratio === '9:16' ? 300 : 175);

  // Verse text auto-sizing
  const paddingX = 128;
  const maxWidth = width - paddingX * 2;
  const maxTextHeight = opts.ratio === '9:16' ? 1020 : 540;
  let fontSize = Math.round((opts.text.length > 180 ? 38 : opts.text.length > 110 ? 44 : 52) * opts.scale);
  let lines: string[] = [];
  let lineHeight = fontSize * 1.65;

  while (fontSize >= 26) {
    ctx.font = `500 ${fontSize}px "Noto Serif Devanagari", "Lora", Georgia, serif`;
    lines = wrapText(ctx, opts.text, maxWidth);
    lineHeight = fontSize * 1.65;
    if (lines.length * lineHeight <= maxTextHeight) break;
    fontSize -= 2;
  }

  const blockHeight = lines.length * lineHeight;
  const startY = (height - blockHeight) / 2 - (opts.ratio === '9:16' ? 40 : 16);

  ctx.fillStyle = opts.template.textColor;
  ctx.textAlign = opts.align;
  ctx.textBaseline = 'middle';
  const textX = opts.align === 'center' ? centerX : paddingX;

  lines.forEach((line, i) => {
    ctx.fillText(line, textX, startY + i * lineHeight + lineHeight / 2);
  });

  // Reference divider line
  const refY = startY + blockHeight + (opts.ratio === '9:16' ? 96 : 64);
  ctx.strokeStyle = opts.template.accentColor;
  ctx.lineWidth = 3;
  ctx.beginPath();
  if (opts.align === 'center') {
    ctx.moveTo(centerX - 48, refY - 34);
    ctx.lineTo(centerX + 48, refY - 34);
  } else {
    ctx.moveTo(paddingX, refY - 34);
    ctx.lineTo(paddingX + 96, refY - 34);
  }
  ctx.stroke();

  // Reference text
  ctx.fillStyle = opts.template.accentColor;
  ctx.font = '700 32px "Noto Sans Devanagari", "Inter", sans-serif';
  ctx.fillText(opts.reference, textX, refY + 8);

  // Translation label
  ctx.fillStyle = opts.template.subColor;
  ctx.font = '500 22px "Noto Sans Devanagari", "Inter", sans-serif';
  ctx.fillText(opts.translationLabel, textX, refY + 52);

  // Bottom subtle brand watermark
  ctx.fillStyle = opts.template.subColor;
  ctx.textAlign = 'center';
  ctx.font = '600 21px "Noto Sans Devanagari", "Inter", sans-serif';
  ctx.fillText('वचन  •  हिन्दी पवित्र बाइबल', centerX, height - (opts.ratio === '9:16' ? 120 : 94));
}
