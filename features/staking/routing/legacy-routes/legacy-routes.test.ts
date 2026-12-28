import { describe, expect, it } from 'vitest';

import { LEGACY_STAKE_REDIRECTS } from 'scripts/legacy-stake-routes.mjs';

import { MODAL_PARAM } from '../modal-param';
import {
  LEGACY_PATHS,
  getLegacyRedirectUrl,
  resolveLegacyRoute,
} from './legacy-routes';

describe('resolveLegacyRoute', () => {
  it('sends every old page to its staking page', () => {
    expect(resolveLegacyRoute('/stake')?.path).toBe('/');
    expect(resolveLegacyRoute('/wrap')?.path).toBe('/stake/wrap');
    expect(resolveLegacyRoute('/withdrawals')?.path).toBe('/stake/withdraw');
    expect(resolveLegacyRoute('/withdrawals/request')?.path).toBe(
      '/stake/withdraw',
    );
    expect(resolveLegacyRoute('/withdrawals/claim')?.path).toBe(
      '/stake/withdraw',
    );
    expect(resolveLegacyRoute('/rewards')?.path).toBe('/stake/rewards');
  });

  it('keeps the query and adds what the new page needs', () => {
    expect(
      resolveLegacyRoute('/wrap/unwrap', {
        ref: '0xabc',
        amount: '1',
        embed: 'ledger',
        empty: undefined,
      }),
    ).toEqual({
      path: '/stake/wrap',
      query: { ref: '0xabc', amount: '1', embed: 'ledger', tokenIn: 'wsteth' },
    });
    expect(resolveLegacyRoute('/rewards', { address: '0x1' })?.query).toEqual({
      address: '0x1',
    });
  });

  it('opens the requests modal for the old claim page', () => {
    expect(resolveLegacyRoute('/withdrawals/claim', { ref: 'r' })).toEqual({
      path: '/stake/withdraw',
      query: { ref: 'r', [MODAL_PARAM.claim]: '' },
    });
  });

  it('redirects on the server to the same pages the app does', () => {
    for (const { source, destination } of LEGACY_STAKE_REDIRECTS) {
      const target = resolveLegacyRoute(source);
      const url = new URL(destination, 'https://stake.lido.fi');
      expect(url.pathname).toBe(target?.path);
      expect(Object.fromEntries(url.searchParams)).toEqual(target?.query);
    }
  });

  it('takes the trailing slash of IPFS paths', () => {
    expect(resolveLegacyRoute('/withdrawals/claim/')?.path).toBe(
      '/stake/withdraw',
    );
  });

  it('is null for anything else', () => {
    expect(resolveLegacyRoute('/')).toBeNull();
    expect(resolveLegacyRoute('/stake/wrap')).toBeNull();
    expect(resolveLegacyRoute('/earn')).toBeNull();
    expect(resolveLegacyRoute('/constructor')).toBeNull();
  });

  it('lists every old page', () => {
    expect(LEGACY_PATHS).toContain('/withdrawals/claim');
    expect(LEGACY_PATHS).toContain('/stake');
  });
});

describe('getLegacyRedirectUrl', () => {
  it('keeps the query, repeated keys included', () => {
    expect(
      getLegacyRedirectUrl(
        '/wrap',
        new URLSearchParams('ref=a&ref=b&amount=1'),
      ),
    ).toBe('/stake/wrap?ref=a&ref=b&amount=1');
  });

  it('adds what the target page needs', () => {
    expect(getLegacyRedirectUrl('/wrap/unwrap', new URLSearchParams())).toBe(
      '/stake/wrap?tokenIn=wsteth',
    );
  });

  it('is the bare path without a query', () => {
    expect(getLegacyRedirectUrl('/stake', new URLSearchParams())).toBe('/');
  });

  it('is null for anything else', () => {
    expect(getLegacyRedirectUrl('/earn', new URLSearchParams())).toBeNull();
  });
});
