// Genera www/js/changelog-data.js a partir de CHANGELOG.md.
// Uso: node tools/build-meta.mjs         (escribe el fichero)
//      node tools/build-meta.mjs --check (falla si está desactualizado)

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const CHANGELOG = join(ROOT, 'CHANGELOG.md');
const OUTPUT = join(ROOT, 'www', 'js', 'changelog-data.js');

/** Convierte el Markdown de CHANGELOG.md en entradas ordenadas de más reciente a más antigua. */
export function parseChangelog(markdown) {
  const entries = [];
  let entry = null;
  let group = null;
  let paragraph = [];
  let inFence = false;

  const flushParagraph = () => {
    if (paragraph.length === 0) return;
    const text = paragraph.join(' ').replace(/\s+/g, ' ').trim();
    if (text) {
      if (group) group.paragraphs.push(text);
      else if (entry) entry.paragraphs.push(text);
    }
    paragraph = [];
  };

  for (const rawLine of markdown.split(/\r?\n/)) {
    const line = rawLine.trimEnd();
    const trimmed = line.trim();

    if (/^(```|~~~)/.test(trimmed)) {
      flushParagraph();
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;

    const entryMatch = /^##\s+\[([^\]]+)\]\s*(?:[—–-]\s*(.+))?$/.exec(line);
    if (entryMatch) {
      flushParagraph();
      entry = {
        date: entryMatch[1].trim(),
        title: (entryMatch[2] || '').trim(),
        version: null,
        rows: [],
        items: [],
        paragraphs: [],
        groups: [],
      };
      entries.push(entry);
      group = null;
      continue;
    }
    if (!entry) continue;

    if (/^#{1,6}\s/.test(line)) {
      flushParagraph();
      const groupMatch = /^###\s+(.+)$/.exec(line);
      if (groupMatch) {
        group = { title: groupMatch[1].trim(), items: [], paragraphs: [], rows: [] };
        entry.groups.push(group);
      } else {
        group = null;
      }
      continue;
    }

    if (trimmed.startsWith('|') && trimmed.endsWith('|')) {
      flushParagraph();
      const cells = trimmed.slice(1, -1).split('|').map((cell) => cell.trim());
      if (cells.length > 0 && cells.every((cell) => /^:?-{3,}:?$/.test(cell))) continue;
      if (group) group.rows.push(cells);
      else entry.rows.push(cells);
      continue;
    }

    const itemMatch = /^[-*]\s+(.+)$/.exec(line);
    if (itemMatch) {
      flushParagraph();
      const item = itemMatch[1].trim();
      const versionMatch = /^Versión\s+\*\*([0-9]+\.[0-9]+\.[0-9]+)\*\*\.?$/.exec(item);
      if (versionMatch) entry.version = versionMatch[1];
      else if (group) group.items.push(item);
      else entry.items.push(item);
      continue;
    }

    if (trimmed === '') {
      flushParagraph();
      continue;
    }

    if (group) paragraph.push(trimmed);
    else if (entry) paragraph.push(trimmed);
  }
  flushParagraph();

  for (const item of entries) {
    item.groups = item.groups.filter(
      (section) => section.items.length > 0 || section.paragraphs.length > 0 || section.rows.length > 0,
    );
  }

  return entries.sort((a, b) => {
    const byDate = b.date.localeCompare(a.date);
    if (byDate !== 0) return byDate;
    return compareVersions(b.version, a.version);
  });
}

function compareVersions(a, b) {
  if (!a || !b) return a ? 1 : b ? -1 : 0;
  const pa = a.split('.').map(Number);
  const pb = b.split('.').map(Number);
  for (let i = 0; i < Math.max(pa.length, pb.length); i += 1) {
    const diff = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

function generate() {
  const entries = parseChangelog(readFileSync(CHANGELOG, 'utf8'));
  return (
    '// Fichero generado por tools/build-meta.mjs a partir de CHANGELOG.md. No editar a mano.\n' +
    `export const CHANGELOG_ENTRIES = ${JSON.stringify(entries, null, 2)};\n`
  );
}

if (resolve(process.argv[1] || '') === fileURLToPath(import.meta.url)) {
  const content = generate();
  if (process.argv.includes('--check')) {
    const current = existsSync(OUTPUT) ? readFileSync(OUTPUT, 'utf8') : '';
    if (current !== content) {
      console.error('FALLO www/js/changelog-data.js está desactualizado; ejecuta npm run meta.');
      process.exit(1);
    }
    console.log('OK www/js/changelog-data.js está al día con CHANGELOG.md');
  } else {
    writeFileSync(OUTPUT, content);
    console.log('Generado www/js/changelog-data.js');
  }
}
