import { describe, expect, it } from 'vitest';

import { formatBlockchainTimestamp } from './format-blockchain-timestamp';

// noon UTC: the same day in every time zone the tests may run in
const at = (iso: string) => Date.parse(`${iso}T12:00:00Z`) / 1000;

describe('formatBlockchainTimestamp', () => {
  it('is <day> <short month> <year>, the day without a leading zero', () => {
    expect(formatBlockchainTimestamp(at('2026-09-08'))).toBe('8 Sep 2026');
    expect(formatBlockchainTimestamp(at('2026-12-21'))).toBe('21 Dec 2026');
  });

  it('takes a bigint block time', () => {
    expect(formatBlockchainTimestamp(BigInt(at('2026-01-02')))).toBe(
      '2 Jan 2026',
    );
  });
});
