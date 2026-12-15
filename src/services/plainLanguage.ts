/**
 * Plain-language helper for support workers. Short sentences and short words are the
 * most reliable predictors of comprehension for people with memory or reading challenges.
 */
export const MAX_WORDS = 15;
export const LONG_WORD = 10;

export interface PlainLanguageReport {
  wordCount: number;
  sentenceCount: number;
  tooLong: boolean;
  longWords: string[];
  /** Suggested split into shorter steps, when the instruction is too long. */
  suggestion: string[] | null;
  ok: boolean;
}

const words = (text: string) => text.match(/[A-Za-zÀ-ɏ'’-]+/g) ?? [];

export function checkInstruction(text: string): PlainLanguageReport {
  const trimmed = text.trim();
  const all = words(trimmed);
  const sentences = trimmed.split(/(?<=[.!?])\s+/).filter(Boolean);
  const longWords = [...new Set(all.filter((w) => w.replace(/['’-]/g, '').length >= LONG_WORD))];
  const tooLong = all.length > MAX_WORDS;
  return {
    wordCount: all.length,
    sentenceCount: sentences.length,
    tooLong,
    longWords,
    suggestion: tooLong ? suggestSplit(trimmed) : null,
    ok: !tooLong && longWords.length === 0,
  };
}

/** Split at sentence ends first, then at " and " / " then ", so each part reads as one action. */
export function suggestSplit(text: string): string[] {
  const sentences = text.split(/(?<=[.!?])\s+/).filter(Boolean);
  const parts = sentences.length > 1 ? sentences : text.split(/,?\s+(?:and then|then|and)\s+/i);
  return parts
    .map((p) => p.trim().replace(/[.!?]*$/, ''))
    .filter(Boolean)
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1) + '.');
}
