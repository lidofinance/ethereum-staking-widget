import { describe, it, expect } from 'vitest';
import type { OnTradeParamsPayload } from '@cowprotocol/events';

import { MAINNET_TX_CONFIG } from '../../guards/tx/__tests__/fixtures';
import { resolveTradeParamsChange } from '../resolve-trade-params-change';

const MAINNET = 1;
const BASE = 8453;
const BNB = 56;
const STETH = '0xae7ab96520de3a18e5e111b5eaab095312d7fe84';
const USDC = '0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48';
// Base USDC: not on the mainnet allow-list
const BASE_USDC = '0x833589fcd6edb6e08f4c7c32d4f71b54bda02913';

type Token = { address: string; chainId: number };

const payload = (chainId: number, sellToken?: Token, buyToken?: Token) =>
  ({ chainId, sellToken, buyToken }) as unknown as OnTradeParamsPayload;

const ARGS = {
  widgetChainId: MAINNET,
  switchableChainIds: [MAINNET, BASE],
  hasProvider: false,
  sellTokens: MAINNET_TX_CONFIG.sellTokens,
};

describe('resolveTradeParamsChange', () => {
  it('accepts an allowed pair on the widget network', () => {
    const pair = payload(
      MAINNET,
      { address: STETH, chainId: MAINNET },
      { address: USDC, chainId: MAINNET },
    );
    expect(resolveTradeParamsChange(pair, ARGS)).toBe('accept');
  });

  it('follows an offered network without a provider, whatever its tokens', () => {
    const pair = payload(
      BASE,
      { address: BASE_USDC, chainId: BASE },
      { address: STETH, chainId: BASE },
    );
    expect(resolveTradeParamsChange(pair, ARGS)).toBe('follow');
  });

  it('brings back a network the app does not offer', () => {
    const pair = payload(BNB, { address: USDC, chainId: BNB });
    expect(resolveTradeParamsChange(pair, ARGS)).toBe('refresh');
    expect(resolveTradeParamsChange(pair, { ...ARGS, hasProvider: true })).toBe(
      'refresh',
    );
  });

  it('keeps the widget on the provider network: a wallet switch remounts it', () => {
    const pair = payload(BASE, { address: BASE_USDC, chainId: BASE });
    expect(resolveTradeParamsChange(pair, { ...ARGS, hasProvider: true })).toBe(
      'refresh',
    );
  });

  it('brings back a buy token on another network', () => {
    const pair = payload(
      MAINNET,
      { address: STETH, chainId: MAINNET },
      { address: USDC, chainId: BASE },
    );
    expect(resolveTradeParamsChange(pair, ARGS)).toBe('refresh');
  });

  it('brings back a sell token outside the allow-list', () => {
    const pair = payload(MAINNET, { address: BASE_USDC, chainId: MAINNET });
    expect(resolveTradeParamsChange(pair, ARGS)).toBe('refresh');
  });

  it('accepts params without tokens yet', () => {
    expect(resolveTradeParamsChange(payload(MAINNET), ARGS)).toBe('accept');
  });
});
