import { readFile } from 'fs/promises';
import path from 'path';
import { storage } from './storage';

function normalizeReference(ref: string) {
  // Fix common malformed references like 'Matthew:23:11' -> 'Matthew 23:11'
  return ref.replace(/([A-Za-z]+):(?=\d+:\d+)/g, '$1 ').replace(/\s+/g, ' ').trim();
}

const bibleBookNames = 'Genesis|Exodus|Leviticus|Numbers|Deuteronomy|Joshua|Judges|Ruth|Samuel|Kings|Chronicles|Ezra|Nehemiah|Esther|Job|Psalm|Psalms|Proverbs|Ecclesiastes|Song of Solomon|Isaiah|Jeremiah|Lamentations|Ezekiel|Daniel|Hosea|Joel|Amos|Obadiah|Jonah|Micah|Nahum|Habakkuk|Zephaniah|Haggai|Zechariah|Malachi|Matthew|Mark|Luke|John|Acts|Romans|Corinthians|Galatians|Ephesians|Philippians|Colossians|Thessalonians|Timothy|Titus|Philemon|Hebrews|James|Peter|Jude|Revelation|Tobit|Judith|Sirach|Baruch|Maccabees|Ecclesiasticus|Wisdom\\s+of\\s+Solomon';
const bibleBookNamePattern = new RegExp('^(?:[1-3]\\s+)?(?:' + bibleBookNames + ')\\b', 'i');
const trailingReferencePattern = new RegExp('(.+?)\\s+([1-3]?\\s?(?:' + bibleBookNames + ')\\s+\\d+:\\d+(?:[-–]\\d+)?(?:,\\s*\\d+:\\d+)?)\\s*$', 'i');

function isReferenceStart(text: string) {
  return bibleBookNamePattern.test(text.trim());
}

function looksLikeSectionHeading(text: string) {
  return /^[\-\s]*[A-Z0-9][A-Z0-9'’\-\&\/\s]+?(?:\s{2,}|\s+\d+\.)/.test(text);
}

function findMarkers(raw: string) {
  const re = /\d+(?:\.\s+|\s+)/g;
  const markers: number[] = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(raw))) {
    const idx = m.index;
    const before = idx > 0 ? raw[idx - 1] : '\n';
    if (before === ':' || (before >= '0' && before <= '9')) {
      continue;
    }

    const token = m[0];
    if (token.includes('.')) {
      markers.push(idx);
      continue;
    }

    const after = raw.slice(idx + token.length);
    const following = after.trimStart();
    if (/^\d+\.(\s|$)/.test(following) || /^\d+\s+\d/.test(following)) {
      continue;
    }
    if (!isReferenceStart(following) && !looksLikeSectionHeading(following)) {
      markers.push(idx);
    }
  }
  return markers;
}

function splitPiece(piece: string) {
  // Remove leading number if present
  piece = piece.replace(/^\d+\s*(?:\.\s*|\s+)/, '').trim();
  // attempt a clean split by double-spaces
  const parts = piece.split(/\s{2,}(?=[A-Za-z\"\'\(])/);
  if (parts.length >= 2) {
    const referenceCandidate = parts[parts.length - 1].trim();
    const refMatch = referenceCandidate.match(trailingReferencePattern);
    if (refMatch) {
      const text = [...parts.slice(0, parts.length - 1), refMatch[1]]
        .join(' ')
        .replace(/\s+/g, ' ')
        .trim();
      const reference = normalizeReference(refMatch[2]);
      return { text, reference };
    }

    const reference = normalizeReference(referenceCandidate);
    const text = parts.slice(0, parts.length - 1).join(' ').replace(/\s+/g, ' ').trim();
    return { text, reference };
  }

  // fallback: try to extract trailing reference like '... 1 John 1:9' or '... John 3:16'
  const trailing = piece.match(trailingReferencePattern);
  if (trailing) {
    const text = trailing[1].replace(/\s+/g, ' ').trim();
    const reference = normalizeReference(trailing[2]);
    return { text, reference };
  }

  throw new Error('Failed to split verse piece: ' + piece.slice(0, 200));
}

async function parseFile(filePath: string) {
  const raw = await readFile(filePath, 'utf8');
  // pre-normalize obvious malformed book:chapter forms
  const pre = raw.replace(/([A-Za-z]+):(?=\d+:\d+)/g, '$1 ');
  const markers = findMarkers(pre);
  const pieces: string[] = [];
  for (let i = 0; i < markers.length; i++) {
    const start = markers[i];
    const end = i + 1 < markers.length ? markers[i + 1] : pre.length;
    pieces.push(pre.slice(start, end).trim());
  }

  const out: Array<{ text: string; reference: string }> = [];
  for (const p of pieces) {
    try {
      const parsed = splitPiece(p);
      out.push(parsed);
    } catch (err) {
      // try a relaxed split by last space before a chapter:verse
      const m = p.match(trailingReferencePattern);
      if (m) {
        out.push({ text: m[1].replace(/\s+/g, ' ').trim(), reference: normalizeReference(m[2].trim()) });
      } else {
        console.error('Skipping unparseable piece (first 200 chars):', p.slice(0, 200));
      }
    }
  }
  return out;
}

async function main() {
  try {
    const args = process.argv.slice(2);
    const juniorPath = args[0] ?? '/Users/beenukunjumon/Downloads/Juniors_ Thankavaakyom- English_NRSV_V1.2.txt';
    const seniorPath = args[1] ?? '/Users/beenukunjumon/Downloads/Senior_Thankavaakyom_NRSV_V1.1.txt';

    console.log('Parsing junior file', juniorPath);
    const juniors = await parseFile(juniorPath);
    console.log('Parsing senior file', seniorPath);
    const seniors = await parseFile(seniorPath);

    console.log(`Parsed ${juniors.length} juniors and ${seniors.length} seniors`);

    // Build interleaved list: junior[i], senior[i]
    const combined: Array<{ reference: string; text: string }> = [];
    const max = Math.max(juniors.length, seniors.length);
    for (let i = 0; i < max; i++) {
      if (juniors[i]) combined.push({ reference: juniors[i].reference, text: juniors[i].text });
      if (seniors[i]) combined.push({ reference: seniors[i].reference, text: seniors[i].text });
    }

    console.log('Replacing verses in DB — deleting existing verses...');
    const existing = await storage.getVerses();
    for (const v of existing) {
      await storage.deleteVerse(v.id);
    }
    console.log('Inserting parsed verses...');
    for (const v of combined) {
      await storage.createVerse({ reference: v.reference, text: v.text });
    }

    console.log(`Imported ${combined.length} verses (interleaved junior/senior).`);
    process.exit(0);
  } catch (err) {
    console.error('Import failed:', err);
    process.exit(2);
  }
}

import { fileURLToPath } from 'url';
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main();
}
