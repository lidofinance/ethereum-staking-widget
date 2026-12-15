import { describe, it, expect } from 'vitest';
import { type Address, ethAddress } from 'viem';
import { mainnet, sepolia } from 'viem/chains';

import { MATOMO_TX_EVENTS_TYPES } from 'consts/matomo';
import mainnetNetwork from 'networks/mainnet.json';
import buyTokenList from '../../../../public/token-lists/withdrawals-dex-buy-tokenlist-v2.json';

import { TEST_PROFILE } from 'modules/dexes/cowswap/guards/tx/__tests__/fixtures';
import { SWAP_COWSWAP_PROFILE } from 'features/swap/cowswap/consts';

import { WITHDRAWALS_COWSWAP_PROFILE as profile } from '../consts';

const c = mainnetNetwork.contracts;
const lower = (address: string) => address.toLowerCase() as Address;

describe('WITHDRAWALS_COWSWAP_PROFILE', () => {
  it('uses Lido dApp Staking appCode', () => {
    expect(profile.appCode).toBe('Lido dApp Staking');
  });

  it('sells stETH/wstETH and buys the swap tokens except stETH/wstETH on mainnet', () => {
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
        lower(c.ldo),
        lower(c.weth),
        lower(c.usdc),
        lower(c.usdt),
        lower(c.usde),
        lower(c.dai),
        lower(c.usds),
        lower(c.pyusd),
        lower(c.wbtc),
        lower(c.cbbtc),
        lower(c.rlusd),
        lower(c.usdg),
        lower(c.link),
        lower(c.uni),
        lower(c.aave),
        lower(c.eurc),
        lower(c.gho),
        lower(c.paxg),
        lower(c.tbtc),
        lower(c.lbtc),
        lower(c.cbeth),
        lower(c.susde),
        lower(c.reth),
        lower(c.weeth),
        lower(c.meth),
      ]),
    );
  });

  it('is enabled on mainnet only', () => {
    expect(profile.chainIds).toEqual([mainnet.id]);
    expect(profile.getNetworkTxConfig(sepolia.id)).toBeUndefined();
    expect(profile.getNetworkTxConfig(137)).toBeUndefined();
  });

  it('has decimals for every token by mainnet address', () => {
    expect(profile.tokenDecimals).toEqual({
      [lower(c.lido)]: 18,
      [lower(c.wsteth)]: 18,
      [ethAddress]: 18,
      [lower(c.ldo)]: 18,
      [lower(c.weth)]: 18,
      [lower(c.usdc)]: 6,
      [lower(c.usdt)]: 6,
      [lower(c.usde)]: 18,
      [lower(c.dai)]: 18,
      [lower(c.usds)]: 18,
      [lower(c.pyusd)]: 6,
      [lower(c.wbtc)]: 8,
      [lower(c.cbbtc)]: 8,
      [lower(c.rlusd)]: 18,
      [lower(c.usdg)]: 6,
      [lower(c.link)]: 18,
      [lower(c.uni)]: 18,
      [lower(c.aave)]: 18,
      [lower(c.eurc)]: 6,
      [lower(c.gho)]: 18,
      [lower(c.paxg)]: 18,
      [lower(c.tbtc)]: 18,
      [lower(c.lbtc)]: 8,
      [lower(c.cbeth)]: 18,
      [lower(c.susde)]: 18,
      [lower(c.reth)]: 18,
      [lower(c.weeth)]: 18,
      [lower(c.meth)]: 18,
    });
  });

  it('has oracle feed for every token by mainnet address', () => {
    expect(profile.oracleFeeds).toEqual({
      sell: {
        [lower(c.lido)]: 'STETH_USD',
        [lower(c.wsteth)]: 'WSTETH_USD',
      },
      buy: {
        [ethAddress]: 'ETH_USD',
        [lower(c.ldo)]: 'LDO_USD',
        [lower(c.weth)]: 'ETH_USD',
        [lower(c.usdc)]: 'USDC_USD',
        [lower(c.usdt)]: 'USDT_USD',
        [lower(c.usde)]: 'USDE_USD',
        [lower(c.dai)]: 'DAI_USD',
        [lower(c.usds)]: 'DAI_USD',
        [lower(c.pyusd)]: 'PYUSD_USD',
        [lower(c.wbtc)]: 'BTC_USD',
        [lower(c.cbbtc)]: 'CBBTC_USD',
        [lower(c.rlusd)]: 'RLUSD_USD',
        [lower(c.usdg)]: 'USDG_USD',
        [lower(c.link)]: 'LINK_USD',
        [lower(c.uni)]: 'UNI_USD',
        [lower(c.aave)]: 'AAVE_USD',
        [lower(c.eurc)]: 'EURC_USD',
        [lower(c.gho)]: 'GHO_USD',
        [lower(c.paxg)]: 'PAXG_USD',
        [lower(c.tbtc)]: 'TBTC_USD',
        [lower(c.lbtc)]: 'LBTC_USD',
        [lower(c.cbeth)]: 'CBETH_USD',
        [lower(c.susde)]: 'SUSDE_USD',
        [lower(c.reth)]: 'RETH_USD',
        [lower(c.weeth)]: 'WEETH_USD',
        [lower(c.meth)]: 'METH_USD',
      },
    });
  });

  it('matches shared test fixture profile on mainnet', () => {
    for (const [address, decimals] of Object.entries(profile.tokenDecimals)) {
      expect(TEST_PROFILE.tokenDecimals[address]).toBe(decimals);
    }
    for (const side of ['sell', 'buy'] as const) {
      for (const [address, key] of Object.entries(profile.oracleFeeds[side])) {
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

  it('buy token list matches the profile buy tokens on mainnet', () => {
    const config = profile.getNetworkTxConfig(mainnet.id);
    if (!config) throw new Error('no mainnet config');
    const listed = buyTokenList.tokens.filter(
      (token) => token.chainId === mainnet.id,
    );

    expect(new Set(listed.map((token) => lower(token.address)))).toEqual(
      config.buyTokens,
    );
    expect(listed).toHaveLength(config.buyTokens.size);
    for (const token of listed) {
      expect(token.decimals).toBe(profile.tokenDecimals[lower(token.address)]);
    }
  });

  it('buys every swap tab token except stETH/wstETH on mainnet', () => {
    const config = profile.getNetworkTxConfig(mainnet.id);
    const swapConfig = SWAP_COWSWAP_PROFILE.getNetworkTxConfig(mainnet.id);
    if (!config || !swapConfig) throw new Error('no mainnet config');
    const swapBuyTokens = new Set(swapConfig.buyTokens);
    swapBuyTokens.delete(lower(c.lido));
    swapBuyTokens.delete(lower(c.wsteth));

    expect(config.buyTokens).toEqual(swapBuyTokens);
    for (const address of swapBuyTokens) {
      expect(profile.tokenDecimals[address]).toBe(
        SWAP_COWSWAP_PROFILE.tokenDecimals[address],
      );
    }
  });

  it('prioritizes tokens on mainnet in display order', () => {
    expect(profile.prioritizedTokens).toEqual({
      [mainnet.id]: [c.weth, c.usdc, c.usds, c.usdt, c.wbtc, c.ldo].map(lower),
    });
  });

  it('points to withdrawals DEX token lists', () => {
    expect(profile.tokenLists.sell.url).toMatch(
      /\/public\/token-lists\/withdrawals-dex-sell-tokenlist\.json$/,
    );
    expect(profile.tokenLists.buy.url).toMatch(
      /\/public\/token-lists\/withdrawals-dex-buy-tokenlist-v2\.json$/,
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
