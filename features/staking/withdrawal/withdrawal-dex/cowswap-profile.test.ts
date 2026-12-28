import { describe, it, expect } from 'vitest';
import { type Address, ethAddress } from 'viem';
import { arbitrum, base, linea, mainnet, sepolia } from 'viem/chains';

import { MATOMO_TX_EVENTS_TYPES } from 'consts/matomo';
import mainnetNetwork from 'networks/mainnet.json';
import baseNetwork from 'networks/l2/base.json';
import sellTokenList from '../../../../public/token-lists/withdrawals-dex-sell-tokenlist.json';
import buyTokenList from '../../../../public/token-lists/withdrawals-dex-buy-tokenlist-v2.json';

import { TEST_PROFILE } from 'modules/dexes/cowswap/guards/tx/__tests__/fixtures';

import { WITHDRAWALS_COWSWAP_PROFILE as profile } from './cowswap-profile';

const c = mainnetNetwork.contracts;
const lower = (address: string) => address.toLowerCase() as Address;

describe('WITHDRAWALS_COWSWAP_PROFILE', () => {
  it('uses Lido dApp Staking appCode', () => {
    expect(profile.appCode).toBe('Lido dApp Staking');
  });

  it('sells stETH/wstETH and buys the swap tab tokens on mainnet', () => {
    const config = profile.getNetworkTxConfig(mainnet.id);
    if (!config) throw new Error('no mainnet config');
    expect(config.cowSettlement).toBe(lower(c.cowSettlement));
    expect(config.cowVaultRelayer).toBe(lower(c.cowVaultRelayer));
    expect(config.feeRecipient).toBe(lower(c.daoAgent));
    expect(config.sellTokens).toEqual(
      new Set([lower(c.lido), lower(c.wsteth)]),
    );
    expect(config.buyTokens).toEqual(
      new Set([
        ethAddress,
        ...(
          [
            'ldo',
            'weth',
            'usdc',
            'usdt',
            'usde',
            'dai',
            'usds',
            'pyusd',
            'wbtc',
            'cbbtc',
            'rlusd',
            'usdg',
            'link',
            'uni',
            'aave',
            'eurc',
            'gho',
            'paxg',
            'tbtc',
            'lbtc',
            'cbeth',
            'susde',
            'reth',
            'weeth',
            'meth',
          ] as const
        ).map((key) => lower(c[key])),
      ]),
    );
  });

  it('is enabled on every network with a partner fee recipient', () => {
    expect([...profile.chainIds].sort()).toEqual(
      [mainnet.id, base.id, arbitrum.id].sort(),
    );
    expect(profile.getNetworkTxConfig(linea.id)).toBeUndefined();
    expect(profile.getNetworkTxConfig(sepolia.id)).toBeUndefined();
    expect(profile.getNetworkTxConfig(137)).toBeUndefined();
  });

  it('sells the bridged wstETH on an L2, by default for ETH', () => {
    const b = baseNetwork.contracts;
    const config = profile.getNetworkTxConfig(base.id);
    if (!config) throw new Error('no base config');
    expect(config.sellTokens).toEqual(new Set([lower(b.L2wstETH)]));
    expect(profile.getDefaultPair(base.id)).toEqual({
      sell: lower(b.L2wstETH),
      buy: 'ETH',
    });
  });

  it('has decimals for every token by mainnet address', () => {
    expect(profile.tokenDecimals).toMatchObject({
      [lower(c.lido)]: 18,
      [lower(c.wsteth)]: 18,
      [ethAddress]: 18,
      [lower(c.weth)]: 18,
      [lower(c.usdc)]: 6,
      [lower(c.usdt)]: 6,
      [lower(c.usds)]: 18,
      [lower(c.wbtc)]: 8,
    });
  });

  it('has oracle feed for every token by mainnet address', () => {
    expect(profile.oracleFeeds).toMatchObject({
      sell: {
        [lower(c.lido)]: 'STETH_USD',
        [lower(c.wsteth)]: 'WSTETH_USD',
      },
      buy: {
        [ethAddress]: 'ETH_USD',
        [lower(c.weth)]: 'ETH_USD',
        [lower(c.usdc)]: 'USDC_USD',
        [lower(c.usdt)]: 'USDT_USD',
        [lower(c.usds)]: 'DAI_USD',
        [lower(c.wbtc)]: 'BTC_USD',
      },
    });
  });

  it('matches shared test fixture profile on mainnet', () => {
    // the fixture is mainnet's: L2 addresses are not in it
    const mainnetAddresses = new Set<string>([
      ethAddress,
      ...Object.values(c).map(lower),
    ]);
    const onMainnet = <T>(map: Record<string, T>) =>
      Object.entries(map).filter(([address]) => mainnetAddresses.has(address));

    for (const [address, decimals] of onMainnet(profile.tokenDecimals)) {
      expect(TEST_PROFILE.tokenDecimals[address]).toBe(decimals);
    }
    for (const side of ['sell', 'buy'] as const) {
      for (const [address, key] of onMainnet(profile.oracleFeeds[side])) {
        expect(TEST_PROFILE.oracleFeeds[side][address]).toBe(key);
      }
    }
    expect(profile.appCode).toBe(TEST_PROFILE.appCode);
  });

  it('defaults to stETH → ETH', () => {
    expect(profile.getDefaultPair(mainnet.id)).toEqual({
      sell: lower(c.lido),
      buy: 'ETH',
    });
  });

  it.each([
    ['sell', sellTokenList, 'sell'],
    ['buy', buyTokenList, 'buy'],
  ] as const)(
    '%s token list matches the profile on every network',
    (_, list, side) => {
      const listChainIds = [mainnet.id, base.id, arbitrum.id];
      expect(new Set(list.tokens.map((token) => token.chainId))).toEqual(
        new Set(listChainIds),
      );

      for (const chainId of listChainIds) {
        const config = profile.getNetworkTxConfig(chainId);
        if (!config) throw new Error(`no config for ${chainId}`);
        const listed = list.tokens.filter((token) => token.chainId === chainId);

        expect(new Set(listed.map((token) => lower(token.address)))).toEqual(
          side === 'sell' ? config.sellTokens : config.buyTokens,
        );
        for (const token of listed) {
          expect(token.decimals).toBe(
            profile.tokenDecimals[lower(token.address)],
          );
        }
      }
    },
  );

  it('has decimals and feeds for exactly the tokens it trades', () => {
    const sides = { sell: new Set<string>(), buy: new Set<string>() };
    for (const chainId of profile.chainIds) {
      const config = profile.getNetworkTxConfig(chainId);
      if (!config) throw new Error(`no config for ${chainId}`);
      config.sellTokens.forEach((token) => sides.sell.add(token));
      config.buyTokens.forEach((token) => sides.buy.add(token));
    }

    expect(new Set(Object.keys(profile.tokenDecimals))).toEqual(
      new Set([...sides.sell, ...sides.buy]),
    );
    expect(new Set(Object.keys(profile.oracleFeeds.sell))).toEqual(sides.sell);
    expect(new Set(Object.keys(profile.oracleFeeds.buy))).toEqual(sides.buy);
  });

  it('prioritizes tokens in display order, LDO on mainnet only', () => {
    expect(profile.prioritizedTokens[mainnet.id]).toEqual(
      [c.weth, c.usdc, c.usds, c.usdt, c.wbtc, c.ldo].map(lower),
    );
    for (const chainId of [base.id, arbitrum.id]) {
      const config = profile.getNetworkTxConfig(chainId);
      const tokens = profile.prioritizedTokens[chainId] ?? [];
      expect(tokens.length).toBeGreaterThan(0);
      for (const token of tokens) {
        expect(config?.buyTokens.has(token as Address)).toBe(true);
      }
    }
  });

  it('reads the published token lists, the self-hosted ones as fallback', () => {
    expect(profile.tokenLists.sell.url).toMatch(
      /^https:\/\/raw\.githubusercontent\.com\/lidofinance\/ethereum-staking-widget\/.+\/public\/token-lists\/withdrawals-dex-sell-tokenlist\.json$/,
    );
    expect(profile.tokenLists.buy.url).toMatch(
      /^https:\/\/raw\.githubusercontent\.com\/lidofinance\/ethereum-staking-widget\/.+\/public\/token-lists\/withdrawals-dex-buy-tokenlist-v2\.json$/,
    );
    expect(profile.tokenLists.sell.fallback).toBe(
      'token-lists/withdrawals-dex-sell-tokenlist.json',
    );
    expect(profile.tokenLists.buy.fallback).toBe(
      'token-lists/withdrawals-dex-buy-tokenlist-v2.json',
    );
  });

  it('tracks withdrawals DEX analytics events', () => {
    expect(profile.analytics).toEqual({
      quoteViewed: MATOMO_TX_EVENTS_TYPES.withdrawalDexQuoteViewed,
      quoteError: MATOMO_TX_EVENTS_TYPES.withdrawalDexQuoteError,
      swapStart: MATOMO_TX_EVENTS_TYPES.withdrawalDexSwapStart,
      swapPosted: MATOMO_TX_EVENTS_TYPES.withdrawalDexSwapPosted,
      swapFinish: MATOMO_TX_EVENTS_TYPES.withdrawalDexSwapFinish,
      swapCancel: MATOMO_TX_EVENTS_TYPES.withdrawalDexSwapCancel,
      signedOrderMismatch:
        MATOMO_TX_EVENTS_TYPES.withdrawalDexSignedOrderMismatch,
      signedOrderMismatchProceed:
        MATOMO_TX_EVENTS_TYPES.withdrawalDexSignedOrderMismatchProceed,
      signedOrderUnverified:
        MATOMO_TX_EVENTS_TYPES.withdrawalDexSignedOrderUnverified,
      signedOrderUnverifiedRetry:
        MATOMO_TX_EVENTS_TYPES.withdrawalDexSignedOrderUnverifiedRetry,
    });
  });
});
