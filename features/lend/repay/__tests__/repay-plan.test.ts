import { decodeFunctionData, maxUint256 } from 'viem';

import {
  LEND_BUNDLER_ABI,
  LEND_CORE_ABI,
  LEND_DEPLOYMENTS,
  LEND_GENERAL_ADAPTER_ABI,
} from 'modules/lend';

import { buildLendRepayPlan } from '../repay-plan';

const ACCOUNT = '0x1111111111111111111111111111111111111111';
const ETHER = 10n ** 18n;

const deployment = LEND_DEPLOYMENTS['hoodi-testnet'];
const market = deployment.markets.find(({ id }) => id === 'eth');
if (!market || !deployment.bundler) throw new Error('needs the ETH market');
const base = {
  core: deployment.core,
  market,
  bundler: deployment.bundler,
  account: ACCOUNT,
} as const;

describe('buildLendRepayPlan', () => {
  it('repays a part in the loan token straight to the core', () => {
    const plan = buildLendRepayPlan({
      ...base,
      isNative: false,
      repay: {
        amount: { kind: 'assets', assets: 3n * ETHER },
        budget: 3n * ETHER,
      },
    });
    const { functionName, args } = decodeFunctionData({
      abi: LEND_CORE_ABI,
      data: plan.call.data,
    });

    expect(plan.call.to).toBe(deployment.core);
    expect(plan.call.value).toBe(0n);
    expect(functionName).toBe('repay');
    // assets, shares, on behalf of the account
    expect(args?.slice(1, 4)).toEqual([3n * ETHER, 0n, ACCOUNT]);
    expect(plan.approvals).toEqual([
      { token: market.loanToken, spender: deployment.core, amount: 3n * ETHER },
    ]);
    expect(plan.authorization).toBeUndefined();
  });

  it('repays the whole debt by shares, with the budget as the allowance', () => {
    const plan = buildLendRepayPlan({
      ...base,
      isNative: false,
      repay: { amount: { kind: 'all', shares: 7n }, budget: 11n * ETHER },
    });
    const { args } = decodeFunctionData({
      abi: LEND_CORE_ABI,
      data: plan.call.data,
    });

    expect(args?.slice(1, 4)).toEqual([0n, 7n, ACCOUNT]);
    expect(plan.approvals[0].amount).toBe(11n * ETHER);
  });

  // the repay call inside the bundle: assets and shares of the adapter call
  const decodeBundledRepay = (data: `0x${string}`) => {
    const { args } = decodeFunctionData({ abi: LEND_BUNDLER_ABI, data });
    const calls = args?.[0] ?? [];
    for (const call of calls) {
      // the transfer that funds the adapter carries no call
      if (call.data === '0x') continue;
      const decoded = decodeFunctionData({
        abi: LEND_GENERAL_ADAPTER_ABI,
        data: call.data,
      });
      if (decoded.functionName === 'morphoRepay')
        return {
          assets: decoded.args[1],
          shares: decoded.args[2],
          onBehalf: decoded.args[4],
        };
    }
    throw new Error('no repay in the bundle');
  };

  it('sends native ETH through the bundler, with the budget as the value', () => {
    const plan = buildLendRepayPlan({
      ...base,
      isNative: true,
      repay: { amount: { kind: 'all', shares: 7n }, budget: 11n * ETHER },
    });

    expect(plan.call.to).toBe(deployment.bundler?.bundler3);
    expect(plan.call.value).toBe(11n * ETHER);
    // the whole debt: no assets, every share the position has at the block
    expect(decodeBundledRepay(plan.call.data)).toEqual({
      assets: 0n,
      shares: maxUint256,
      onBehalf: ACCOUNT,
    });
    // no token leaves the wallet, and a repay needs no permission
    expect(plan.approvals).toEqual([]);
    expect(plan.authorization).toBeUndefined();
  });

  it('sends a part in native ETH by its amount', () => {
    const plan = buildLendRepayPlan({
      ...base,
      isNative: true,
      repay: {
        amount: { kind: 'assets', assets: 3n * ETHER },
        budget: 3n * ETHER,
      },
    });

    expect(plan.call.value).toBe(3n * ETHER);
    expect(decodeBundledRepay(plan.call.data)).toEqual({
      assets: 3n * ETHER,
      shares: 0n,
      onBehalf: ACCOUNT,
    });
  });

  it('needs the bundler for native ETH', () => {
    expect(() =>
      buildLendRepayPlan({
        ...base,
        bundler: undefined,
        isNative: true,
        repay: { amount: { kind: 'assets', assets: ETHER }, budget: ETHER },
      }),
    ).toThrow();
  });
});
