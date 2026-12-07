import { normalize } from './arabic.mjs';

/**
 * Column roles and the header words that identify them (English and Arabic).
 * Order matters: a column takes the first role it matches, so "Falcon Name"
 * is the falcon column and not the contestant column.
 */
const ROLES = [
  // Shown next to a result, never searched.
  ['falcon', ['falcon', 'bird', 'الصقر', 'صقر', 'الطير', 'طير']],
  ['ring', ['ring', 'الحلقة', 'حلقة']],
  // Shown in the season tables, never searched. "Ring No." is claimed by the ring role above.
  ['gap', ['gap', 'الفارق', 'فارق']],
  ['bib', ['bib', 'no.', 'الرقم', 'رقم']],
  ['rank', ['rank', 'place', 'position', 'المركز', 'الترتيب', 'ترتيب']],
  ['category', ['category', 'class', 'division', 'race', 'الفئة', 'فئة']],
  ['score', ['score', 'points', 'time', 'result', 'النتيجة', 'نتيجة', 'الدرجة', 'درجة', 'الوقت']],
  ['video', ['video', 'youtube', 'watch', 'الفيديو', 'فيديو']],
  ['photo', ['photo', 'portrait', 'الصورة', 'صورة']],
  ['contestant', ['contestant', 'participant', 'competitor', 'rider', 'handler', 'owner', 'name', 'المتسابق', 'متسابق', 'المشارك', 'مشارك', 'الاسم', 'اسم']],
];

/**
 * Parse tournament tables from markdown.
 *
 *   ## Falconry Championship 2025        <- heading = tournament name (year taken from it)
 *   Year: 2025                            <- optional when the heading has no year
 *   | Category | Rank | Contestant | Falcon | Score |
 *   | --- | --- | --- | --- | --- |
 *   | Open | 1 | Ahmed Ali | Shaheen | 98 |
 *
 * Nothing is guessed: a table that cannot be placed is reported in `warnings`.
 */
export function parseResults(markdown) {
  const tournaments = [];
  const warnings = [];
  let heading = null;
  let year = null;
  let columns = null; // null = expecting a header, [] = skipping this table
  let current = null;
  let source = null; // `Video: <YouTube id or URL>` under a heading: the recording that rows' start times point into
  let image = null; // `Image: /results-thumbs/x.jpg` under a heading: a frame from the recording

  const lines = String(markdown ?? '').split(/\r\n|\r|\n/);

  lines.forEach((raw, index) => {
    const lineNo = index + 1;
    const line = raw.trim();

    const h = line.match(/^#{1,6}\s+(.+)$/);
    if (h) {
      heading = h[1].trim();
      year = yearIn(heading);
      columns = null;
      current = null;
      image = null;
      source = null;
      return;
    }

    const vm = heading && line.match(/^(?:video|الفيديو)\s*[:：]\s*(\S+)/i);
    if (vm) {
      source = youtubeId(vm[1]);
      return;
    }

    const im = heading && line.match(/^(?:image|الصورة)\s*[:：]\s*(\S+)/i);
    if (im) {
      image = im[1];
      return;
    }

    const y = heading && line.match(/^(?:year|السنة|العام)\s*[:：]\s*((?:19|20)\d{2})/i);
    if (y) {
      year = Number(y[1]);
      return;
    }

    if (!line.startsWith('|')) {
      columns = null; // a table ends at the first non-table line
      return;
    }

    const cells = line.replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim());

    if (cells.every((c) => /^:?-{2,}:?$/.test(c))) return; // separator row

    if (columns === null) {
      columns = mapHeader(cells);
      if (columns.contestant === undefined) {
        warnings.push(`Line ${lineNo}: table skipped, no contestant/name column found.`);
        columns = [];
        return;
      }
      if (heading === null) {
        warnings.push(`Line ${lineNo}: table has no tournament heading above it.`);
        columns = [];
        return;
      }
      if (year === null) {
        warnings.push(`Line ${lineNo}: "${heading}" has no year, so its rows were skipped.`);
        columns = [];
        return;
      }
      current = tournaments.find((t) => t.name === heading && t.year === year);
      if (!current) {
        current = { name: heading, year, image, rows: [] };
        tournaments.push(current);
      }
      return;
    }

    if (!current) return;

    const row = toRow(cells, columns, lineNo, source);
    if (row) current.rows.push(row);
  });

  return { tournaments, warnings };
}

function mapHeader(cells) {
  const map = {};
  const used = new Set();
  cells.forEach((cell, index) => {
    const text = normalize(cell);
    for (const [role, words] of ROLES) {
      if (map[role] !== undefined || used.has(index)) continue;
      if (words.some((w) => text.includes(normalize(w)))) {
        map[role] = index;
        used.add(index);
        break;
      }
    }
  });
  return map;
}

function toRow(cells, columns, lineNo, source) {
  const get = (role) => (columns[role] === undefined ? '' : clean(cells[columns[role]] ?? ''));
  const getUrl = (role) => (columns[role] === undefined ? '' : cleanUrl(cells[columns[role]] ?? ''));
  const contestant = get('contestant');
  if (!contestant || contestant === '-') return null;
  return {
    contestant_name: contestant,
    falcon_name: get('falcon') || null,
    ring: get('ring') || null,
    bib: get('bib') || null,
    gap: get('gap') || null,
    rank: get('rank') || null,
    category: get('category') || null,
    score: get('score') || null,
    video: getUrl('video') || watchUrl(source, get('video')) || null,
    photo: getUrl('photo') || null,
    source_line: lineNo,
  };
}

function cleanUrl(text) {
  const raw = String(text ?? '').trim();
  if (!raw || raw === '-') return '';
  const mdLink = raw.match(/^\[[^\]]*\]\(([^)]+)\)$/);
  const url = (mdLink ? mdLink[1] : raw).replace(/`/g, '').trim();
  return /^(?:https?:\/\/\S+|\/[\w./-]+)$/i.test(url) ? url : '';
}

function clean(text) {
  return text
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\*\*|__|`/g, '')
    .trim();
}

function yearIn(text) {
  const m = text.match(/\b((?:19|20)\d{2})\b/);
  return m ? Number(m[1]) : null;
}

/** Add the normalised search keys used by the search page. */
export function withSearchKeys(row) {
  return {
    ...row,
    contestant_search: normalize(row.contestant_name),
    falcon_search: normalize(row.falcon_name ?? ''),
    ring_search: ringKey(row.ring),
  };
}

/** "SA-10746", "sa 10746" and "SA10746" are the same ring. */
export function ringKey(text) {
  return String(text ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');
}

/**
 * Search rows by contestant name (English or Arabic, any spelling
 * variant). An empty query returns nothing.
 */
export function searchRows(tournaments, query) {
  const raw = String(query ?? '').slice(0, 80);
  const term = normalize(raw);
  const ring = ringKey(raw);
  if (!term) return [];
  const hits = [];
  let order = 0;
  for (const t of tournaments) {
    for (const r of t.rows) {
      const key = withSearchKeys(r);
      order += 1;
      if (key.contestant_search.includes(term) || (key.falcon_search && key.falcon_search.includes(term)) || (ring.length >= 3 && key.ring_search.includes(ring))) {
        hits.push({ tournament: t.name, year: t.year, order, ...r });
      }
    }
  }
  // newest year first, and within a year the latest round first
  return hits.sort((a, b) => b.year - a.year || b.order - a.order);
}
/** A YouTube id from a bare id or any youtube.com / youtu.be link. */
function youtubeId(text) {
  const m = String(text).match(/(?:v=|youtu\.be\/|\/live\/|\/embed\/)([\w-]{11})|^([\w-]{11})$/);
  return m ? m[1] || m[2] : null;
}

/** `2112s` or `35:12` (or `1:02:03`) in a Video cell, with a section `Video:` id, becomes a watch link. */
function watchUrl(id, cell) {
  if (!id) return '';
  const t = String(cell).trim().replace(/`/g, '');
  let sec = null;
  if (/^\d+s$/i.test(t)) sec = parseInt(t, 10);
  else if (/^\d{1,2}(:\d{2}){1,2}$/.test(t)) sec = t.split(':').reduce((a, n) => a * 60 + Number(n), 0);
  return sec === null ? '' : `https://www.youtube.com/watch?v=${id}&t=${sec}s`;
}
