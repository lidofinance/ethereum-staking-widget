import { maxUint256, zeroAddress } from 'viem';
import { describe, expect, it } from 'vitest';

import { resolveLendDeployment } from '../deployments';
import { buildLendIntent, validateLendIntent } from '../intent';

const deployment = 'hoodi-testnet';
const chainId = 560048;
const config = resolveLendDeployment(chainId, deployment);
if (!config) throw new Error('Missing fixture');
const { core, markets, bundler } = config;
const [market, treasury] = markets;
const account = '0x1111111111111111111111111111111111111111';
const verified = { chainId, deployment, market, blockNumber: 1n };
const loan = {
  route: 'native',
  token: bundler.weth,
  receiver: account,
  assets: 1n,
  shares: 0n,
} as const;
const intent = { core, account, legs: [loan] } as const;

describe('Lend intent', () => {
  it('binds the plan to the market, account and verified adapter assets', () => {
    const collateral = {
      ...loan,
      route: 'stETH',
      token: bundler.stEth,
    } as const;
    const plan = buildLendIntent(verified, {
      ...intent,
      legs: [loan, collateral],
    });
    expect(plan.marketId).toBe(market.marketId);
    expect(plan.legs).toEqual([loan, collateral]);
    expect(
      buildLendIntent(verified, {
        ...intent,
        legs: [{ ...loan, assets: 0n, shares: 1n }],
      }).legs[0].shares,
    ).toBe(1n);
  });

  it.each([
    [verified, { ...intent, core: '0x1' }, 'market'],
    [verified, { ...intent, legs: [{ ...loan, receiver: '0x1' }] }, 'receiver'],
    [verified, { ...intent, legs: [{ ...loan, token: '0x1' }] }, 'asset'],
    [verified, { ...intent, legs: [] }, 'empty'],
    [verified, { ...intent, core: bundler.generalAdapter }, 'market'],
    [{ ...verified, deployment: 'hoodi-pilot-2' }, intent, 'market'],
    [{ ...verified, market: treasury }, intent, 'asset'],
    [verified, { ...intent, account: zeroAddress }, 'account'],
    [
      verified,
      { ...intent, legs: [loan, { ...loan, receiver: core }] },
      'receiver',
    ],
    [
      verified,
      { ...intent, legs: [{ ...loan, token: treasury.loanToken }] },
      'asset',
    ],
    [verified, { ...intent, legs: [{ ...loan, route: 'stETH' }] }, 'asset'],
    [verified, { ...intent, legs: [{ ...loan, shares: 1n }] }, 'amount'],
    [verified, { ...intent, legs: [{ ...loan, assets: 0n }] }, 'amount'],
    [verified, { ...intent, legs: [{ ...loan, assets: -1n }] }, 'amount'],
    [
      verified,
      { ...intent, legs: [{ ...loan, assets: maxUint256 + 1n }] },
      'amount',
    ],
  ] as const)(
    'rejects invalid input in the guard and builder %#',
    (context, input, reason) => {
      expect(validateLendIntent(context, input)).toBe(reason);
      expect(() => buildLendIntent(context, input)).toThrow(reason);
    },
  );
});
