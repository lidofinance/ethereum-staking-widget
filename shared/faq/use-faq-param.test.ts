import { describe, expect, it } from 'vitest';

import { legacyFaqValue } from './use-faq-param';

const ANCHORS = { lidoEngagingRisks: 'lido-risks' };

describe('legacyFaqValue', () => {
  it('opens the FAQ without an entry for #faq', () => {
    expect(legacyFaqValue('#faq', ANCHORS)).toBe('');
  });

  it('maps a known anchor to its entry', () => {
    expect(legacyFaqValue('#lidoEngagingRisks', ANCHORS)).toBe('lido-risks');
  });

  it('ignores unknown, empty and prototype anchors', () => {
    expect(legacyFaqValue('#somewhere', ANCHORS)).toBeUndefined();
    expect(legacyFaqValue('', ANCHORS)).toBeUndefined();
    expect(legacyFaqValue('#constructor', ANCHORS)).toBeUndefined();
    expect(legacyFaqValue('#__proto__', ANCHORS)).toBeUndefined();
  });

  it('maps #faq-<id> to that item', () => {
    expect(legacyFaqValue('#faq-apy', ANCHORS)).toBe('apy');
    expect(legacyFaqValue('#faq-', ANCHORS)).toBeUndefined();
  });
});
