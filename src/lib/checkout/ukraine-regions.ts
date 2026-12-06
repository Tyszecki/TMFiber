/**
 * Ukrainian regions that require manual verification (occupied or front-line):
 * Crimea, Sevastopol, Donetsk, Luhansk, Zaporizhzhia and Kherson oblasts.
 * Matched against free-text region/city fields in several spellings (uk, ru, en, pl, de).
 * A match only raises a flag for manual review – it never blocks the order by itself.
 */
const PATTERNS: RegExp[] = [
  /krym|crim|krim|крим|крым/i,
  /sevastop|sewastop|севастоп/i,
  /donet|doniec|donezk|донец|донецьк/i,
  /luhan|lugan|ługań|lugansk|luhansk|луган|луганськ/i,
  /zaporiz|zaporoż|zaporozh|saporischsch|запор[іо][жз]/i,
  /kherson|cherso|chersoń|cherson|херсон/i,
  // larger cities in these regions, in case only the city is given
  /mariupol|mariupol|маріупол|мариупол|melitopol|мелітопол|berdiansk|berdyansk|бердянськ|enerhodar|енергодар/i,
  /simferopol|сімферопол|симферопол|kerch|керч|yalta|jalta|ялта|kakhovka|kachowka|каховк|henichesk|генічеськ/i,
];

export function isRestrictedUkrainianRegion(...fields: (string | null | undefined)[]): boolean {
  const text = fields.filter(Boolean).join(" ").normalize("NFC");
  return PATTERNS.some((p) => p.test(text));
}
