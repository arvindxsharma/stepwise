import { describe, expect, it } from 'vitest';
import { checkInstruction, suggestSplit } from './plainLanguage';

describe('checkInstruction', () => {
  it('accepts short, plain instructions', () => {
    const r = checkInstruction('Open the bread bag. Take out one slice.');
    expect(r.ok).toBe(true);
    expect(r.wordCount).toBe(8);
  });
  it('warns over 15 words and suggests a split at sentence ends', () => {
    const r = checkInstruction('Open the bread bag carefully with both hands. Then take out exactly one slice and close the bag again.');
    expect(r.tooLong).toBe(true);
    expect(r.suggestion).toEqual(['Open the bread bag carefully with both hands.', 'Then take out exactly one slice and close the bag again.']);
  });
  it('flags long words', () => {
    expect(checkInstruction('Immediately unplug it.').longWords).toEqual(['Immediately']);
  });
});

describe('suggestSplit', () => {
  it('splits a single long sentence at "and then"', () => {
    expect(suggestSplit('put on your shoes and then zip up your warm winter jacket')).toEqual(['Put on your shoes.', 'Zip up your warm winter jacket.']);
  });
});
