/**
 * Deterministic Uzbek Lotin <-> Kirill transliteration. This is a fixed
 * character-mapping (no ML/AI, no external API) per the standard Uzbek
 * Cyrillic/Latin correspondence, so no third-party contract is involved.
 */

function matchCase(sample: string, replacement: string): string {
  if (sample.length > 1 && sample === sample.toUpperCase() && sample !== sample.toLowerCase()) {
    return replacement.toUpperCase();
  }
  if (sample[0] === sample[0].toUpperCase() && sample[0] !== sample[0].toLowerCase()) {
    return replacement[0].toUpperCase() + replacement.slice(1);
  }
  return replacement;
}

// Ordered longest-match-first: apostrophe digraphs and "sh"/"ch"/"yo"/"yu"/"ya"
// must be consumed before their component single letters are converted.
const LATIN_TO_CYRILLIC_RULES: [RegExp, string][] = [
  [/o['ʻ‘’]/gi, 'ў'], // oʻ -> ў
  [/g['ʻ‘’]/gi, 'ғ'], // gʻ -> ғ
  [/sh/gi, 'ш'], // ш
  [/ch/gi, 'ч'], // ч
  [/yo/gi, 'ё'], // ё
  [/yu/gi, 'ю'], // ю
  [/ya/gi, 'я'], // я
  [/a/gi, 'а'],
  [/b/gi, 'б'],
  [/d/gi, 'д'],
  [/e/gi, 'е'],
  [/f/gi, 'ф'],
  [/g/gi, 'г'],
  [/h/gi, 'ҳ'], // ҳ
  [/i/gi, 'и'],
  [/j/gi, 'ж'],
  [/k/gi, 'к'],
  [/l/gi, 'л'],
  [/m/gi, 'м'],
  [/n/gi, 'н'],
  [/o/gi, 'о'],
  [/p/gi, 'п'],
  [/q/gi, 'қ'], // қ
  [/r/gi, 'р'],
  [/s/gi, 'с'],
  [/t/gi, 'т'],
  [/u/gi, 'у'],
  [/v/gi, 'в'],
  [/x/gi, 'х'],
  [/y/gi, 'й'],
  [/z/gi, 'з'],
  [/c/gi, 'ц'],
];

const CYRILLIC_TO_LATIN_MAP: Record<string, string> = {
  'а': 'a', 'б': 'b', 'в': 'v', 'г': 'g', 'д': 'd',
  'е': 'e', 'ё': 'yo', 'ж': 'j', 'з': 'z', 'и': 'i',
  'й': 'y', 'к': 'k', 'л': 'l', 'м': 'm', 'н': 'n',
  'о': 'o', 'п': 'p', 'р': 'r', 'с': 's', 'т': 't',
  'у': 'u', 'ф': 'f', 'х': 'x', 'ц': 'ts', 'ч': 'ch',
  'ш': 'sh', 'щ': 'shch', 'ъ': '\'', 'ы': 'i', 'ь': '',
  'э': 'e', 'ю': 'yu', 'я': 'ya', 'ҳ': 'h', 'қ': 'q',
  'ғ': 'g\'', 'ў': 'o\'',
};

export function latinToCyrillic(text: string): string {
  let result = text;
  for (const [pattern, cyr] of LATIN_TO_CYRILLIC_RULES) {
    result = result.replace(pattern, (match) => matchCase(match, cyr));
  }
  return result;
}

export function cyrillicToLatin(text: string): string {
  let result = '';
  for (const char of text) {
    const lower = char.toLowerCase();
    const latin = CYRILLIC_TO_LATIN_MAP[lower];
    if (latin === undefined) {
      result += char;
      continue;
    }
    result += char === lower ? latin : matchCase(char, latin);
  }
  return result;
}

export function transliterate(text: string, targetScript: 'latn' | 'cyrl'): string {
  return targetScript === 'cyrl' ? latinToCyrillic(text) : cyrillicToLatin(text);
}

const CYRILLIC_LETTER_RE = /[а-яёўқғҳ]/gi;
const LATIN_LETTER_RE = /[a-z]/gi;

/**
 * Best-effort guess at which script a chunk of text is currently written
 * in, based on its letter mix — lets the "Lotin / Kirill" conversion pick
 * its own direction from the *document's actual content* instead of the
 * site UI's separate Lotin/Kirill display toggle (`useScript()`), which
 * tracks the chrome's language and has no necessary relationship to what
 * script a given template's own text happens to be authored in.
 */
export function detectDominantScript(text: string): 'latn' | 'cyrl' {
  const cyrillicCount = (text.match(CYRILLIC_LETTER_RE) || []).length;
  const latinCount = (text.match(LATIN_LETTER_RE) || []).length;
  const total = cyrillicCount + latinCount;
  if (total === 0) return 'latn';
  const cyrillicRatio = cyrillicCount / total;
  if (cyrillicRatio >= 0.8) return 'cyrl';
  if (cyrillicRatio <= 0.2) return 'latn';
  // No clear 80%+ majority either way (genuinely mixed content) — fall back
  // to whichever script is more common rather than refusing to guess.
  return cyrillicCount >= latinCount ? 'cyrl' : 'latn';
}
