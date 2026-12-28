import {
  isServicePage,
  isWinterThemeAllowed,
  isWinterThemeRequested,
} from '../constants';

describe('winter theme gating', () => {
  it('is requested only by the manifest flag', () => {
    expect(isWinterThemeRequested(true)).toBe(true);
    expect(isWinterThemeRequested(false)).toBe(false);
    expect(isWinterThemeRequested(undefined)).toBe(false);
  });

  it('is allowed on the site itself', () => {
    expect(
      isWinterThemeAllowed({
        requested: true,
        isIframe: false,
        appFlag: undefined,
      }),
    ).toBe(true);
  });

  it('is never allowed inside an iframe (Safe)', () => {
    expect(
      isWinterThemeAllowed({
        requested: true,
        isIframe: true,
        appFlag: undefined,
      }),
    ).toBe(false);
  });

  it('is never allowed inside Ledger Live', () => {
    expect(
      isWinterThemeAllowed({
        requested: true,
        isIframe: false,
        appFlag: 'ledger-live',
      }),
    ).toBe(false);
  });

  it('is off when not requested', () => {
    expect(
      isWinterThemeAllowed({
        requested: false,
        isIframe: false,
        appFlag: undefined,
      }),
    ).toBe(false);
  });

  it.each(['/404', '/500', '/_error'])('has no decor on %s', (pathname) => {
    expect(isServicePage(pathname)).toBe(true);
  });

  it.each(['/', '/wrap/[[...mode]]', '/earn/[vault]/[action]'])(
    'has decor on %s',
    (pathname) => {
      expect(isServicePage(pathname)).toBe(false);
    },
  );
});
