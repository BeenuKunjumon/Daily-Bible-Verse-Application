import { createCanvas } from 'canvas';
import pkg from 'whatsapp-web.js';
const { MessageMedia } = pkg;
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const GIFEncoder = require('gif-encoder-2');

const WIDTH = 512;
const HEIGHT = 512;
const FPS = 8;               // 8fps — smooth enough, keeps file small
const DURATION_SEC = 4;      // 4 second loop
const TOTAL_FRAMES = FPS * DURATION_SEC; // 32 frames
const FRAME_DELAY = Math.round(1000 / FPS); // ms between frames

function wrapText(ctx: any, text: string, maxWidth: number, font: string): string[] {
    ctx.font = font;
    const words = text.split(' ');
    const lines: string[] = [];
    let line = '';
    for (const word of words) {
        const test = line + word + ' ';
        if (ctx.measureText(test).width > maxWidth && line) {
            lines.push(line.trim());
            line = word + ' ';
        } else {
            line = test;
        }
    }
    if (line.trim()) lines.push(line.trim());
    return lines;
}

function chooseVerseTextStyle(ctx: any, text: string, maxWidth: number, maxHeight: number) {
    const candidates = [
        { font: 'italic 18px Georgia, serif', lineHeight: 26 },
        { font: 'italic 16px Georgia, serif', lineHeight: 22 },
        { font: 'italic 14px Georgia, serif', lineHeight: 20 },
        { font: 'italic 12px Georgia, serif', lineHeight: 18 },
    ];

    for (const candidate of candidates) {
        const lines = wrapText(ctx, text, maxWidth, candidate.font);
        if (lines.length * candidate.lineHeight <= maxHeight) {
            return { ...candidate, lines };
        }
    }

    const last = candidates[candidates.length - 1];
    return { ...last, lines: wrapText(ctx, text, maxWidth, last.font) };
}

// Stable pseudo-random from seed (no Math.random — deterministic per star)
function seeded(s: number) {
    const x = Math.sin(s + 1) * 43758.5453;
    return x - Math.floor(x);
}

function roundRect(ctx: any, x: number, y: number, width: number, height: number, radius: number) {
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + width - radius, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
    ctx.lineTo(x + width, y + height - radius);
    ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
    ctx.lineTo(x + radius, y + height);
    ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
}

type VerseChunk = {
    text: string;
    reference: string;
    label?: string;
};

function drawVersePanel(ctx: any, verse: VerseChunk, x: number, y: number, width: number, height: number, t: number) {
    const maxW = width - 40;
    const maxTextHeight = height - 112;
    const { font: verseFont, lineHeight, lines } = chooseVerseTextStyle(ctx, verse.text, maxW, maxTextHeight);
    const titleY = y + 26;
    const contentY = titleY + 28;

    ctx.save();
    const panelGradient = ctx.createLinearGradient(x, y, x + width, y + height);
    panelGradient.addColorStop(0, 'rgba(3,11,37,0.78)');
    panelGradient.addColorStop(1, 'rgba(19,31,61,0.7)');
    ctx.fillStyle = panelGradient;
    roundRect(ctx, x, y, width, height, 20);
    ctx.fill();
    ctx.strokeStyle = 'rgba(212,175,55,0.18)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.textAlign = 'left';
    ctx.font = '600 14px Inter, sans-serif';
    ctx.fillStyle = 'rgba(229, 214, 178, 0.95)';
    ctx.fillText(verse.label || 'Verse', x + 28, titleY);
    ctx.restore();

    ctx.save();
    ctx.font = '42px Georgia, serif';
    ctx.fillStyle = 'rgba(212,175,55,0.18)';
    ctx.fillText('“', x + 28, contentY + 8);
    ctx.restore();

    ctx.save();
    ctx.font = verseFont;
    ctx.fillStyle = '#eef2ff';
    ctx.shadowColor = 'rgba(0,0,0,0.9)';
    ctx.shadowBlur = 8;
    lines.forEach((line, i) => {
        ctx.fillText(line, x + 28, contentY + 28 + i * lineHeight);
    });
    ctx.restore();

    const dividerY = contentY + 28 + lines.length * lineHeight + 8;
    ctx.save();
    ctx.strokeStyle = 'rgba(212,175,55,0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x + 24, dividerY);
    ctx.lineTo(x + width - 24, dividerY);
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.font = 'bold 14px Georgia, serif';
    ctx.fillStyle = '#ffd868';
    ctx.shadowColor = 'rgba(0,0,0,0.5)';
    ctx.shadowBlur = 4;
    ctx.fillText(`— ${verse.reference}`, x + 28, dividerY + 22);
    ctx.restore();
}

function drawFrame(ctx: any, verses: VerseChunk[], t: number) {
    // ── Deep-space background ──────────────────────────────────────────────
    ctx.fillStyle = '#050912';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Nebula clouds — two slow-drifting radial blobs
    const nebula1 = ctx.createRadialGradient(
        WIDTH * (0.3 + 0.06 * Math.sin(t * Math.PI * 2 * 0.4)), HEIGHT * 0.25, 0,
        WIDTH * 0.3, HEIGHT * 0.25, WIDTH * 0.55
    );
    nebula1.addColorStop(0, 'rgba(60,20,100,0.55)');
    nebula1.addColorStop(0.5, 'rgba(20,10,60,0.3)');
    nebula1.addColorStop(1, 'transparent');
    ctx.fillStyle = nebula1;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    const nebula2 = ctx.createRadialGradient(
        WIDTH * (0.72 + 0.05 * Math.cos(t * Math.PI * 2 * 0.35)), HEIGHT * 0.75, 0,
        WIDTH * 0.72, HEIGHT * 0.75, WIDTH * 0.5
    );
    nebula2.addColorStop(0, 'rgba(20,50,100,0.50)');
    nebula2.addColorStop(0.5, 'rgba(10,30,70,0.25)');
    nebula2.addColorStop(1, 'transparent');
    ctx.fillStyle = nebula2;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // ── Gold aurora band ───────────────────────────────────────────────────
    const auroraAlpha = 0.07 + 0.04 * Math.sin(t * Math.PI * 2 * 0.5);
    const ag = ctx.createLinearGradient(0, 0, WIDTH, 0);
    ag.addColorStop(0, 'transparent');
    ag.addColorStop(0.35, `rgba(200,160,40,${auroraAlpha})`);
    ag.addColorStop(0.65, `rgba(100,180,220,${auroraAlpha * 0.8})`);
    ag.addColorStop(1, 'transparent');
    ctx.save();
    ctx.fillStyle = ag;
    ctx.fillRect(0, 0, WIDTH, HEIGHT * 0.35);
    ctx.restore();

    // ── Stars ──────────────────────────────────────────────────────────────
    for (let i = 0; i < 80; i++) {
        const sx = seeded(i * 7.31) * WIDTH;
        const sy = seeded(i * 3.17 + 50) * HEIGHT;
        const sz = 0.6 + seeded(i * 11.4) * 1.4;
        const speed = 0.5 + seeded(i * 5.2) * 1.5;
        const twinkle = 0.2 + 0.8 * Math.abs(Math.sin(t * Math.PI * 2 * speed + i));
        const gold = seeded(i * 13.8) > 0.78;
        ctx.save();
        ctx.globalAlpha = twinkle * 0.75;
        ctx.fillStyle = gold ? '#ffe88a' : '#daeeff';
        ctx.beginPath();
        ctx.arc(sx, sy, sz, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    // ── Animated gold border ───────────────────────────────────────────────
    const pad = 22;
    const r = 14;
    const bAlpha = 0.55 + 0.25 * Math.sin(t * Math.PI * 2);
    ctx.save();
    ctx.strokeStyle = `rgba(212,175,55,${bAlpha})`;
    ctx.lineWidth = 2;
    ctx.shadowColor = `rgba(212,175,55,${bAlpha * 0.8})`;
    ctx.shadowBlur = 10 + 5 * Math.sin(t * Math.PI * 2);
    ctx.beginPath();
    ctx.moveTo(pad + r, pad); ctx.lineTo(WIDTH - pad - r, pad);
    ctx.quadraticCurveTo(WIDTH - pad, pad, WIDTH - pad, pad + r);
    ctx.lineTo(WIDTH - pad, HEIGHT - pad - r);
    ctx.quadraticCurveTo(WIDTH - pad, HEIGHT - pad, WIDTH - pad - r, HEIGHT - pad);
    ctx.lineTo(pad + r, HEIGHT - pad);
    ctx.quadraticCurveTo(pad, HEIGHT - pad, pad, HEIGHT - pad - r);
    ctx.lineTo(pad, pad + r);
    ctx.quadraticCurveTo(pad, pad, pad + r, pad);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();

    // ── Corner diamonds ────────────────────────────────────────────────────
    [[pad, pad], [WIDTH - pad, pad], [pad, HEIGHT - pad], [WIDTH - pad, HEIGHT - pad]].forEach(([cx, cy], ci) => {
        const p = 0.5 + 0.5 * Math.sin(t * Math.PI * 2 + ci * 0.9);
        ctx.save();
        ctx.strokeStyle = `rgba(212,175,55,${p * 0.8})`;
        ctx.lineWidth = 1.5;
        ctx.shadowColor = '#D4AF37';
        ctx.shadowBlur = 5 * p;
        ctx.beginPath();
        ctx.moveTo(cx, cy - 5); ctx.lineTo(cx + 5, cy);
        ctx.lineTo(cx, cy + 5); ctx.lineTo(cx - 5, cy); ctx.closePath();
        ctx.stroke();
        ctx.restore();
    });

    // ── Cross ornament (top) ───────────────────────────────────────────────
    const iy = 56;
    const ip = 0.5 + 0.4 * Math.sin(t * Math.PI * 2 * 0.8);
    ctx.save();
    ctx.strokeStyle = `rgba(255,210,60,${ip})`;
    ctx.lineWidth = 2;
    ctx.shadowColor = '#ffd700'; ctx.shadowBlur = 8 * ip;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(WIDTH / 2 - 14, iy); ctx.lineTo(WIDTH / 2 + 14, iy); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(WIDTH / 2, iy - 14); ctx.lineTo(WIDTH / 2, iy + 18); ctx.stroke();
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(WIDTH / 2 - 8, iy + 6); ctx.lineTo(WIDTH / 2 + 8, iy + 6); ctx.stroke();
    ctx.restore();

    // Layout panels so they don't overlap the top cross ornament or footer
    // Position the top panels closer to the cross (but still below it)
    // cross bottom is around iy + 18, so leave a small gap (≈18-24px)
    const topOffset = iy + 34;
    const footerReserve = 50;
    const gap = 14;
    if (verses.length === 1) {
        // center single panel vertically between topOffset and footerReserve
        const available = HEIGHT - topOffset - footerReserve;
        const panelH = Math.min(300, Math.max(160, Math.floor(available * 0.7)));
        const y = topOffset + Math.floor((available - panelH) / 2);
        drawVersePanel(ctx, verses[0], 48, y, WIDTH - 96, panelH, t);
    } else {
        const available = HEIGHT - topOffset - footerReserve;
        const panelHeight = Math.min(190, Math.max(120, Math.floor((available - gap) / 2)));
        const firstY = topOffset;
        const secondY = firstY + panelHeight + gap;
        drawVersePanel(ctx, verses[0], 48, firstY, WIDTH - 96, panelHeight, t);
        drawVersePanel(ctx, verses[1], 48, secondY, WIDTH - 96, panelHeight, t);
    }

    // Watermark
    ctx.save();
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(148,163,184,0.55)';
    ctx.shadowBlur = 0;
    ctx.fillText('Word for Today', WIDTH / 2, HEIGHT - 34);
    ctx.restore();
}

export async function generateVerseGif(verses: VerseChunk[]): Promise<any> {
    const encoder = new GIFEncoder(WIDTH, HEIGHT, 'neuquant', true, TOTAL_FRAMES);
    encoder.setDelay(FRAME_DELAY);
    encoder.setRepeat(0);   // 0 = loop forever
    encoder.setQuality(12); // 1-20: lower = better quality, larger file; 12 is a good balance
    encoder.start();

    const canvas = createCanvas(WIDTH, HEIGHT);
    const ctx = canvas.getContext('2d');

    for (let frame = 0; frame < TOTAL_FRAMES; frame++) {
        const t = frame / TOTAL_FRAMES;
        drawFrame(ctx, verses, t);
        encoder.addFrame(ctx);
    }

    encoder.finish();
    const buffer: Buffer = encoder.out.getData();
    return new MessageMedia('image/gif', buffer.toString('base64'), 'verse.gif');
}

// Static single-frame PNG for dashboard preview (fast — no GIF encoding)
export async function generatePreviewPng(verses: VerseChunk[]): Promise<string> {
    const canvas = createCanvas(WIDTH, HEIGHT);
    const ctx = canvas.getContext('2d');
    drawFrame(ctx, verses, 0.25);
    const buffer = canvas.toBuffer('image/png');
    return `data:image/png;base64,${buffer.toString('base64')}`;
}

// Alias used by cron and routes
export async function generateVerseImage(verses: VerseChunk[]): Promise<any> {
    return generateVerseGif(verses);
}
