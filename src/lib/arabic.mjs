/**
 * Normalises Arabic and Latin text so spelling variants match:
 * harakat and tatweel are removed, alef / ya / ta-marbuta forms are unified,
 * and case and extra spaces are folded.
 */
export function normalize(text) {
  return String(text ?? '')
    .replace(/[ً-ٰٟۖ-ۭـ]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/[ئ]/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ة/g, 'ه')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * A counted Arabic noun with the right grammatical number:
 * 1 -> singular "واحدة", 2 -> dual, 3-10 -> sound plural, 11+ -> singular after the number.
 * Self-contained (no outer references) because the page embeds it with Function.prototype.toString.
 *   words = { none, one, two, few, many }   e.g. participations:
 *   { none: 'لا توجد مشاركات', one: 'مشاركة واحدة', two: 'مشاركتان', few: 'مشاركات', many: 'مشاركة' }
 */
export function arCount(n, words) {
  if (n === 0) return words.none;
  if (n === 1) return words.one;
  if (n === 2) return words.two;
  return n + ' ' + (n <= 10 ? words.few : words.many);
}

/** The noun alone for a number shown separately (a stat label under "10"): 1 -> مشاركة, 2 -> مشاركتان, 3-10 -> مشاركات, 11+ -> مشاركة. */
export function arNoun(n, words) {
  return n === 2 ? words.two : n >= 3 && n <= 10 ? words.few : words.many;
}
