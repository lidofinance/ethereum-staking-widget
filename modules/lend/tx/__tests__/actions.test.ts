import { decodeFunctionData, maxUint256, zeroHash } from 'viem';

import { LEND_BUNDLER_ABI } from '../../abi/bundler';
import { LEND_CORE_ABI } from '../../abi/core';
import { LEND_GENERAL_ADAPTER_ABI } from '../../abi/general-adapter';
import { LEND_VAULT_ABI } from '../../abi/vault';
import { LEND_VAULT_ADAPTER_ABI } from '../../abi/vault-adapter';
import {
  LEND_DEPLOYMENTS,
  type LendBundler,
  type LendMarket,
} from '../../deployments';
import { LEND_FALLBACK_EXIT_MAX_ITERATIONS } from '../../fallback-exit-iterations';
import {
  buildLendBorrow,
  buildLendBorrowNative,
  buildLendDeposit,
  buildLendDepositNative,
  buildLendFallbackExit,
  buildLendRedeem,
  buildLendRepay,
  buildLendRepayWithdrawBundle,
  buildLendSupplyCollateral,
  buildLendSupplyCollateralStEth,
  buildLendWithdraw,
  buildLendWithdrawCollateral,
  buildLendWithdrawCollateralStEth,
  buildLendWithdrawNative,
  type LendTxPlan,
} from '../actions';

import type { Address } from 'viem';

const { core, markets } = LEND_DEPLOYMENTS.mainnet;
const bundler = LEND_DEPLOYMENTS.mainnet.bundler as LendBundler;
const market = markets[0];
// a market of the same bundler with other tokens, as the USDC markets of hoodi
const usdcMarket: LendMarket = {
  ...market,
  loanToken: '0x5555555555555555555555555555555555555555',
  collateralToken: '0x6666666666666666666666666666666666666666',
};
const { generalAdapter: adapter, vaultAdapter } = bundler;
const account: Address = '0x4444444444444444444444444444444444444444';
const marketParams = {
  loanToken: market.loanToken,
  collateralToken: market.collateralToken,
  oracle: market.oracle,
  irm: market.irm,
  lltv: market.lltv,
};
const base = { core, market, bundler, account };

// every call of a bundle, decoded by the ABI of the adapter it goes to
const decodeBundle = ({ call }: LendTxPlan) => {
  const { functionName, args } = decodeFunctionData({
    abi: LEND_BUNDLER_ABI,
    data: call.data,
  });
  expect(functionName).toBe('multicall');
  const [bundledCalls] = args ?? [];
  if (!bundledCalls) throw new Error('The multicall has no calls');
  return bundledCalls.map(({ to, data, value, skipRevert, callbackHash }) => {
    const decoded =
      data === '0x'
        ? { functionName: 'fund', args: [] }
        : to === vaultAdapter
          ? decodeFunctionData({ abi: LEND_VAULT_ADAPTER_ABI, data })
          : decodeFunctionData({ abi: LEND_GENERAL_ADAPTER_ABI, data });
    return {
      to,
      name: decoded.functionName,
      args: decoded.args as readonly unknown[],
      value,
      skipRevert,
      callbackHash,
    };
  });
};

const decodeVaultCall = (plan: LendTxPlan) =>
  decodeFunctionData({ abi: LEND_VAULT_ABI, data: plan.call.data });
const decodeCoreCall = (plan: LendTxPlan) =>
  decodeFunctionData({ abi: LEND_CORE_ABI, data: plan.call.data });

describe('vault calls', () => {
  it('deposits with an exact allowance to the vault', () => {
    const plan = buildLendDeposit({ market, account, assets: 5n });

    expect(plan.approvals).toEqual([
      { token: market.loanToken, spender: market.vault, amount: 5n },
    ]);
    expect(plan.authorization).toBeUndefined();
    expect(plan.call.to).toBe(market.vault);
    expect(plan.call.value).toBe(0n);
    expect(decodeVaultCall(plan)).toEqual({
      functionName: 'deposit',
      args: [5n, account],
    });
  });

  it('withdraws and redeems to the account with no allowance', () => {
    const withdrawal = buildLendWithdraw({ market, account, assets: 6n });
    const redemption = buildLendRedeem({ market, account, shares: 7n });

    expect(withdrawal.approvals).toEqual([]);
    expect(decodeVaultCall(withdrawal)).toEqual({
      functionName: 'withdraw',
      args: [6n, account, account],
    });
    expect(decodeVaultCall(redemption)).toEqual({
      functionName: 'redeem',
      args: [7n, account, account],
    });
  });
});

describe('core calls', () => {
  it('borrows by assets for the account and to the account', () => {
    const plan = buildLendBorrow({ core, market, account, assets: 9n });

    expect(plan.call.to).toBe(core);
    expect(plan.approvals).toEqual([]);
    expect(plan.authorization).toBeUndefined();
    expect(decodeCoreCall(plan)).toEqual({
      functionName: 'borrow',
      args: [marketParams, 9n, 0n, account, account],
    });
  });

  it('repays a part by assets and the whole debt by shares', () => {
    const partial = buildLendRepay({
      core,
      market,
      account,
      amount: { kind: 'assets', assets: 10n },
      approveAmount: 10n,
    });
    const whole = buildLendRepay({
      core,
      market,
      account,
      amount: { kind: 'shares', shares: 11n },
      approveAmount: 13n,
    });

    expect(decodeCoreCall(partial).args).toEqual([
      marketParams,
      10n,
      0n,
      account,
      '0x',
    ]);
    // the allowance is the one it is given, not the amount
    expect(whole.approvals).toEqual([
      { token: market.loanToken, spender: core, amount: 13n },
    ]);
    expect(decodeCoreCall(whole)).toEqual({
      functionName: 'repay',
      args: [marketParams, 0n, 11n, account, '0x'],
    });
  });

  it('supplies collateral with an exact allowance and withdraws it to the account', () => {
    const supply = buildLendSupplyCollateral({ ...base, assets: 13n });
    const withdrawal = buildLendWithdrawCollateral({ ...base, assets: 14n });

    expect(supply.approvals).toEqual([
      { token: market.collateralToken, spender: core, amount: 13n },
    ]);
    expect(decodeCoreCall(supply)).toEqual({
      functionName: 'supplyCollateral',
      args: [marketParams, 13n, account, '0x'],
    });
    expect(withdrawal.approvals).toEqual([]);
    expect(decodeCoreCall(withdrawal)).toEqual({
      functionName: 'withdrawCollateral',
      args: [marketParams, 14n, account, account],
    });
  });
});

describe('native ETH through the bundler', () => {
  it('deposits the whole value it sends and leaves nothing on the adapter', () => {
    const plan = buildLendDepositNative({ ...base, assets: 15n });

    expect(plan.call.to).toBe(bundler.bundler3);
    expect(plan.call.value).toBe(15n);
    expect(plan.approvals).toEqual([]);
    expect(decodeBundle(plan)).toMatchObject([
      { to: adapter, name: 'fund', value: 15n, skipRevert: false },
      { name: 'wrapNative', args: [maxUint256, adapter], value: 0n },
      {
        name: 'erc4626Deposit',
        args: [market.vault, maxUint256, maxUint256, account],
        value: 0n,
      },
    ]);
  });

  it('withdraws by shares or by assets and unwraps to the account', () => {
    const redemption = buildLendWithdrawNative({
      ...base,
      exit: { mode: 'redeem', shares: 16n },
      allowance: 16n,
    });
    const withdrawal = buildLendWithdrawNative({
      ...base,
      exit: { mode: 'withdraw', assets: 17n },
      allowance: 20n,
    });

    expect(redemption.approvals).toEqual([
      { token: market.vault, spender: adapter, amount: 16n },
    ]);
    expect(redemption.call.value).toBe(0n);
    expect(decodeBundle(redemption)).toMatchObject([
      {
        name: 'erc4626Redeem',
        args: [market.vault, 16n, 0n, adapter, account],
      },
      { name: 'unwrapNative', args: [maxUint256, account], skipRevert: false },
    ]);
    expect(withdrawal.approvals[0].amount).toBe(20n);
    expect(decodeBundle(withdrawal)).toMatchObject([
      {
        name: 'erc4626Withdraw',
        args: [market.vault, 17n, 0n, adapter, account],
      },
      { name: 'unwrapNative', args: [maxUint256, account], skipRevert: false },
    ]);
  });

  it('borrows to the adapter with the core authorization and unwraps to the account', () => {
    const plan = buildLendBorrowNative({ ...base, assets: 18n });

    expect(plan.authorization).toEqual({ core, operator: adapter });
    expect(plan.approvals).toEqual([]);
    expect(plan.call.value).toBe(0n);
    expect(decodeBundle(plan)).toMatchObject([
      { name: 'morphoBorrow', args: [marketParams, 18n, 0n, 0n, adapter] },
      { name: 'unwrapNative', args: [maxUint256, account], skipRevert: false },
    ]);
  });

  it('passes the limits of a fallback exit and sends both parts to the account', () => {
    const plan = buildLendFallbackExit({
      ...base,
      isNative: true,
      shares: 19n,
      minExitAssets: 17n,
      minSharesBurned: 18n,
    });

    // the shares go to the vault adapter, not to the general one
    expect(plan.approvals).toEqual([
      { token: market.vault, spender: vaultAdapter, amount: 19n },
    ]);
    expect(decodeBundle(plan)).toMatchObject([
      {
        to: vaultAdapter,
        name: 'fallbackExit',
        args: [
          market.vault,
          19n,
          LEND_FALLBACK_EXIT_MAX_ITERATIONS,
          adapter,
          17n,
          18n,
        ],
      },
      { name: 'unwrapNative', args: [maxUint256, account], skipRevert: true },
      {
        name: 'erc20Transfer',
        args: [market.loanToken, account, maxUint256],
        skipRevert: false,
      },
      {
        name: 'erc20Transfer',
        args: [market.collateralToken, account, maxUint256],
        skipRevert: false,
      },
    ]);
  });

  it('sends both parts of a fallback exit in tokens straight to the account', () => {
    const plan = buildLendFallbackExit({
      ...base,
      isNative: false,
      shares: 19n,
      minExitAssets: 17n,
      minSharesBurned: 18n,
    });

    expect(plan.approvals).toEqual([
      { token: market.vault, spender: vaultAdapter, amount: 19n },
    ]);
    expect(plan.authorization).toBeUndefined();
    expect(plan.call.value).toBe(0n);
    // nothing passes through the general adapter, so nothing is swept
    expect(decodeBundle(plan)).toHaveLength(1);
    expect(decodeBundle(plan)).toMatchObject([
      {
        to: vaultAdapter,
        name: 'fallbackExit',
        args: [
          market.vault,
          19n,
          LEND_FALLBACK_EXIT_MAX_ITERATIONS,
          account,
          17n,
          18n,
        ],
      },
    ]);
  });

  it.each([
    ['minExitAssets', { minExitAssets: 0n, minSharesBurned: 1n }],
    ['minSharesBurned', { minExitAssets: 1n, minSharesBurned: 0n }],
  ])('does not build a fallback exit without %s', (name, minimums) => {
    expect(() =>
      buildLendFallbackExit({
        ...base,
        isNative: false,
        shares: 19n,
        ...minimums,
      }),
    ).toThrow(name);
  });
});

describe('stETH collateral through the bundler', () => {
  it('pulls the exact stETH amount, wraps it and supplies for the account', () => {
    const plan = buildLendSupplyCollateralStEth({ ...base, stEthAmount: 21n });

    expect(plan.approvals).toEqual([
      { token: bundler.stEth, spender: adapter, amount: 21n },
    ]);
    expect(plan.authorization).toBeUndefined();
    expect(decodeBundle(plan)).toMatchObject([
      { name: 'erc20TransferFrom', args: [bundler.stEth, adapter, 21n] },
      { name: 'wrapStEth', args: [maxUint256, adapter] },
      {
        name: 'morphoSupplyCollateral',
        args: [marketParams, maxUint256, account, '0x'],
      },
    ]);
  });

  it('withdraws the exact wstETH amount and unwraps it to the account', () => {
    const plan = buildLendWithdrawCollateralStEth({
      ...base,
      wstEthAmount: 22n,
    });

    expect(plan.authorization).toEqual({ core, operator: adapter });
    expect(decodeBundle(plan)).toMatchObject([
      { name: 'morphoWithdrawCollateral', args: [marketParams, 22n, adapter] },
      { name: 'unwrapStEth', args: [maxUint256, account] },
    ]);
  });
});

describe('buildLendRepayWithdrawBundle', () => {
  it('repays from an allowance and sweeps the remainder of the loan token', () => {
    const plan = buildLendRepayWithdrawBundle({
      ...base,
      repay: {
        amount: { kind: 'assets', assets: 23n },
        budget: 25n,
        isNative: false,
      },
    });

    expect(plan.approvals).toEqual([
      { token: market.loanToken, spender: adapter, amount: 25n },
    ]);
    expect(plan.authorization).toBeUndefined();
    expect(plan.call.value).toBe(0n);
    expect(decodeBundle(plan)).toMatchObject([
      { name: 'erc20TransferFrom', args: [market.loanToken, adapter, 25n] },
      {
        name: 'morphoRepay',
        args: [marketParams, 23n, 0n, maxUint256, account, '0x'],
      },
      { name: 'erc20Transfer', args: [market.loanToken, account, maxUint256] },
    ]);
  });

  it('repays the whole debt by the shares at the block, in native ETH', () => {
    const plan = buildLendRepayWithdrawBundle({
      ...base,
      repay: { amount: { kind: 'all' }, budget: 30n, isNative: true },
    });

    expect(plan.approvals).toEqual([]);
    expect(plan.authorization).toBeUndefined();
    expect(plan.call.value).toBe(30n);
    expect(decodeBundle(plan)).toMatchObject([
      { name: 'fund', value: 30n },
      { name: 'wrapNative', args: [maxUint256, adapter] },
      {
        name: 'morphoRepay',
        args: [marketParams, 0n, maxUint256, maxUint256, account, '0x'],
      },
      { name: 'unwrapNative', args: [maxUint256, account], skipRevert: true },
      { name: 'erc20Transfer', args: [market.loanToken, account, maxUint256] },
    ]);
  });

  it('withdraws collateral after the repay and sweeps last', () => {
    const plan = buildLendRepayWithdrawBundle({
      ...base,
      repay: { amount: { kind: 'all' }, budget: 31n, isNative: true },
      withdrawCollateral: 28n,
      isCollateralPaidInStEth: true,
    });

    expect(plan.authorization).toEqual({ core, operator: adapter });
    expect(decodeBundle(plan)).toMatchObject([
      { name: 'fund', value: 31n },
      { name: 'wrapNative', args: [maxUint256, adapter] },
      {
        name: 'morphoRepay',
        args: [marketParams, 0n, maxUint256, maxUint256, account, '0x'],
      },
      { name: 'morphoWithdrawCollateral', args: [marketParams, 28n, adapter] },
      { name: 'unwrapStEth', args: [maxUint256, account] },
      { name: 'unwrapNative', args: [maxUint256, account], skipRevert: true },
      { name: 'erc20Transfer', args: [market.loanToken, account, maxUint256] },
    ]);
  });

  it('sends wstETH straight to the account after a repay from an allowance', () => {
    const plan = buildLendRepayWithdrawBundle({
      ...base,
      repay: {
        amount: { kind: 'assets', assets: 32n },
        budget: 32n,
        isNative: false,
      },
      withdrawCollateral: 29n,
    });

    expect(plan.approvals).toEqual([
      { token: market.loanToken, spender: adapter, amount: 32n },
    ]);
    expect(plan.authorization).toEqual({ core, operator: adapter });
    expect(decodeBundle(plan)).toMatchObject([
      { name: 'erc20TransferFrom' },
      { name: 'morphoRepay' },
      { name: 'morphoWithdrawCollateral', args: [marketParams, 29n, account] },
      { name: 'erc20Transfer', args: [market.loanToken, account, maxUint256] },
    ]);
  });

  it('refuses a bundle with nothing to do', () => {
    expect(() => buildLendRepayWithdrawBundle(base)).toThrow();
  });

  it('refuses a plain wstETH withdrawal: the direct call needs no authorization', () => {
    expect(() =>
      buildLendRepayWithdrawBundle({ ...base, withdrawCollateral: 29n }),
    ).toThrow('direct call');
  });
});

describe('guards', () => {
  const usdcBase = { ...base, market: usdcMarket };

  it('refuses the native ETH builders on a market without a wETH loan', () => {
    expect(() => buildLendDepositNative({ ...usdcBase, assets: 1n })).toThrow(
      'wrapped ETH',
    );
    expect(() =>
      buildLendWithdrawNative({
        ...usdcBase,
        exit: { mode: 'redeem', shares: 1n },
        allowance: 1n,
      }),
    ).toThrow('wrapped ETH');
    expect(() => buildLendBorrowNative({ ...usdcBase, assets: 1n })).toThrow(
      'wrapped ETH',
    );
    expect(() =>
      buildLendFallbackExit({
        ...usdcBase,
        isNative: true,
        shares: 1n,
        minExitAssets: 1n,
        minSharesBurned: 1n,
      }),
    ).toThrow('wrapped ETH');
    expect(() =>
      buildLendRepayWithdrawBundle({
        ...usdcBase,
        repay: { amount: { kind: 'all' }, budget: 1n, isNative: true },
      }),
    ).toThrow('wrapped ETH');
  });

  it('refuses the stETH builders on a market without wstETH collateral', () => {
    expect(() =>
      buildLendSupplyCollateralStEth({ ...usdcBase, stEthAmount: 1n }),
    ).toThrow('wstETH');
    expect(() =>
      buildLendWithdrawCollateralStEth({ ...usdcBase, wstEthAmount: 1n }),
    ).toThrow('wstETH');
    expect(() =>
      buildLendRepayWithdrawBundle({
        ...usdcBase,
        withdrawCollateral: 1n,
        isCollateralPaidInStEth: true,
      }),
    ).toThrow('wstETH');
  });

  it('allows a repay from an allowance on a market with another loan token', () => {
    const plan = buildLendRepayWithdrawBundle({
      ...usdcBase,
      repay: {
        amount: { kind: 'assets', assets: 2n },
        budget: 2n,
        isNative: false,
      },
    });

    expect(plan.approvals[0].token).toBe(usdcMarket.loanToken);
  });

  it('refuses the core bundles when the adapter does not call this core', () => {
    const otherBundler = { ...bundler, coreActions: false };

    expect(() =>
      buildLendBorrowNative({ ...base, bundler: otherBundler, assets: 1n }),
    ).toThrow('core');
    expect(() =>
      buildLendSupplyCollateralStEth({
        ...base,
        bundler: otherBundler,
        stEthAmount: 1n,
      }),
    ).toThrow('core');
  });

  it('refuses a zero amount and the maximum, which an adapter reads as "all"', () => {
    for (const amount of [0n, maxUint256]) {
      expect(() =>
        buildLendDeposit({ market, account, assets: amount }),
      ).toThrow('out of range');
      expect(() =>
        buildLendWithdrawNative({
          ...base,
          exit: { mode: 'redeem', shares: amount },
          allowance: 1n,
        }),
      ).toThrow('out of range');
      expect(() =>
        buildLendSupplyCollateralStEth({ ...base, stEthAmount: amount }),
      ).toThrow('out of range');
      expect(() =>
        buildLendRepayWithdrawBundle({
          ...base,
          repay: { amount: { kind: 'all' }, budget: amount, isNative: false },
        }),
      ).toThrow('out of range');
      expect(() =>
        buildLendRepay({
          core,
          market,
          account,
          amount: { kind: 'shares', shares: amount },
          approveAmount: 1n,
        }),
      ).toThrow('out of range');
    }
  });
});

describe('every bundle', () => {
  const bundles: [string, LendTxPlan][] = [
    ['native deposit', buildLendDepositNative({ ...base, assets: 40n })],
    [
      'native withdrawal by shares',
      buildLendWithdrawNative({
        ...base,
        exit: { mode: 'redeem', shares: 41n },
        allowance: 41n,
      }),
    ],
    [
      'native withdrawal by assets',
      buildLendWithdrawNative({
        ...base,
        exit: { mode: 'withdraw', assets: 41n },
        allowance: 42n,
      }),
    ],
    [
      'native fallback exit',
      buildLendFallbackExit({
        ...base,
        isNative: true,
        shares: 42n,
        minExitAssets: 1n,
        minSharesBurned: 1n,
      }),
    ],
    ['native borrow', buildLendBorrowNative({ ...base, assets: 43n })],
    [
      'stETH collateral supply',
      buildLendSupplyCollateralStEth({ ...base, stEthAmount: 44n }),
    ],
    [
      'stETH collateral withdrawal',
      buildLendWithdrawCollateralStEth({ ...base, wstEthAmount: 45n }),
    ],
    [
      'native repay with a withdrawal',
      buildLendRepayWithdrawBundle({
        ...base,
        repay: { amount: { kind: 'all' }, budget: 50n, isNative: true },
        withdrawCollateral: 47n,
        isCollateralPaidInStEth: true,
      }),
    ],
    [
      'repay from an allowance',
      buildLendRepayWithdrawBundle({
        ...base,
        repay: {
          amount: { kind: 'assets', assets: 48n },
          budget: 48n,
          isNative: false,
        },
      }),
    ],
  ];

  it.each(bundles)('%s sends exactly the value its calls claim', (_, plan) => {
    const claimed = decodeBundle(plan).reduce(
      (total, { value }) => total + value,
      0n,
    );

    expect(plan.call.to).toBe(bundler.bundler3);
    expect(plan.call.value).toBe(claimed);
  });

  it.each(bundles)(
    '%s calls only the adapters and has no callback',
    (_, plan) => {
      for (const { to, callbackHash } of decodeBundle(plan)) {
        expect([adapter, vaultAdapter]).toContain(to);
        expect(callbackHash).toBe(zeroHash);
      }
    },
  );

  it.each(bundles)('%s never approves the bundler itself', (_, plan) => {
    for (const { spender } of plan.approvals) {
      expect(spender).not.toBe(bundler.bundler3);
    }
  });

  // the last call moves the whole balance of the adapter to the account
  it.each(bundles)('%s ends with a transfer to the account', (_, plan) => {
    const calls = decodeBundle(plan);
    const { name, args } = calls[calls.length - 1];
    const receiverByCall: Record<string, unknown> = {
      erc4626Deposit: args[3],
      unwrapNative: args[1],
      unwrapStEth: args[1],
      erc20Transfer: args[1],
      morphoSupplyCollateral: args[2],
    };

    expect(Object.keys(receiverByCall)).toContain(name);
    expect(receiverByCall[name]).toBe(account);
  });

  it.each(bundles)(
    '%s lets only an unwrap fail, and only before the transfer of the same token',
    (_, plan) => {
      const calls = decodeBundle(plan);
      calls.forEach(({ name, skipRevert }, index) => {
        if (!skipRevert) return;
        expect(name).toBe('unwrapNative');
        expect(calls[index + 1]).toMatchObject({
          name: 'erc20Transfer',
          args: [market.loanToken, account, maxUint256],
          skipRevert: false,
        });
      });
    },
  );
});
