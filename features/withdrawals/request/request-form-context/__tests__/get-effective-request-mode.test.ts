import { getEffectiveRequestMode } from '../get-effective-request-mode';

describe('getEffectiveRequestMode', () => {
  it('keeps dex when dex is enabled', () => {
    expect(getEffectiveRequestMode('dex', true)).toBe('dex');
  });

  it('keeps lido when dex is enabled', () => {
    expect(getEffectiveRequestMode('lido', true)).toBe('lido');
  });

  it('falls back to lido from dex when dex is disabled', () => {
    expect(getEffectiveRequestMode('dex', false)).toBe('lido');
  });

  it('keeps lido when dex is disabled', () => {
    expect(getEffectiveRequestMode('lido', false)).toBe('lido');
  });
});
