import { encodeFunctionData, isAddressEqual, maxUint256 } from 'viem';

import { LEND_BUNDLER_ABI } from '../abi/bundler';
import { LEND_CORE_ABI } from '../abi/core';
import { LEND_VAULT_ABI } from '../abi/vault';
import {
  LEND_MAX_AMOUNT,
  LEND_NO_MAX_SHARE_PRICE,
  LEND_NO_MIN_SHARE_PRICE,
  generalAdapterCall,
  getBundleValue,
  nativeFundCall,
  sweepCall,
  sweepNativeCalls,
  vaultAdapterFallbackExitCall,
  type LendBundleCall,
} from './bundle';

import type { Address, Hex } from 'viem';
import type { LendBundler, LendMarket } from '../deployments';

/** an exact ERC-20 allowance the call needs */
export type LendTokenApproval = {
  token: Address;
  spender: Address;
  amount: bigint;
};

// Set once for an operator and never revoked by the app. To set it again with
// the stored value reverts, so the sender reads it first.
export type LendAuthorization = {
  core: Address;
  operator: Address;
};

export type LendCall = {
  to: Address;
  data: Hex;
  value: bigint;
};

/**
 * What one user action needs: allowances, the core authorization, then the
 * call. `account` of a builder must be the address that sends the call: a
 * deposit, a collateral supply and a repay credit any other address silently.
 */
export type LendTxPlan = {
  approvals: LendTokenApproval[];
  authorization?: LendAuthorization;
  call: LendCall;
};

// 0 makes `fallbackExit` use the default of the contract. The simulation
// before the signature and the call it previews must pass the same value.
export const LEND_FALLBACK_EXIT_MAX_ITERATIONS = 0n;

const EMPTY_CALLBACK_DATA = '0x';

const toMarketParams = ({
  loanToken,
  collateralToken,
  oracle,
  irm,
  lltv,
}: LendMarket) => ({ loanToken, collateralToken, oracle, irm, lltv });

// Zero reverts on-chain. The maximum is a hidden "whole balance" in some
// adapter calls, so an amount of the user is never the maximum.
const assertAmount = (amount: bigint, name: string) => {
  if (amount <= 0n || amount >= maxUint256) {
    throw new Error(`Lend: ${name} is out of range`);
  }
};

// The wrap and unwrap steps work with wrapped ETH only, so the bundle is
// built only for a market that lends it.
const assertNativeLoan = (market: LendMarket, bundler: LendBundler) => {
  if (!isAddressEqual(market.loanToken, bundler.weth)) {
    throw new Error('Lend: the loan token of the market is not wrapped ETH');
  }
};

const assertStEthCollateral = (market: LendMarket, bundler: LendBundler) => {
  if (!isAddressEqual(market.collateralToken, bundler.wstEth)) {
    throw new Error('Lend: the collateral of the market is not wstETH');
  }
};

const assertCoreActions = (bundler: LendBundler) => {
  if (!bundler.coreActions) {
    throw new Error('Lend: the adapter does not call this core');
  }
};

// ---------- lender: the vault ----------

type VaultAssetsArgs = {
  market: LendMarket;
  account: Address;
  assets: bigint;
};

type VaultSharesArgs = {
  market: LendMarket;
  account: Address;
  shares: bigint;
};

export const buildLendDeposit = ({
  market,
  account,
  assets,
}: VaultAssetsArgs): LendTxPlan => {
  assertAmount(assets, 'assets');
  return {
    approvals: [
      { token: market.loanToken, spender: market.vault, amount: assets },
    ],
    call: {
      to: market.vault,
      data: encodeFunctionData({
        abi: LEND_VAULT_ABI,
        functionName: 'deposit',
        args: [assets, account],
      }),
      value: 0n,
    },
  };
};

export const buildLendWithdraw = ({
  market,
  account,
  assets,
}: VaultAssetsArgs): LendTxPlan => {
  assertAmount(assets, 'assets');
  return {
    approvals: [],
    call: {
      to: market.vault,
      data: encodeFunctionData({
        abi: LEND_VAULT_ABI,
        functionName: 'withdraw',
        args: [assets, account, account],
      }),
      value: 0n,
    },
  };
};

/** the whole deposit leaves by shares: an amount in assets can revert on rounding */
export const buildLendRedeem = ({
  market,
  account,
  shares,
}: VaultSharesArgs): LendTxPlan => {
  assertAmount(shares, 'shares');
  return {
    approvals: [],
    call: {
      to: market.vault,
      data: encodeFunctionData({
        abi: LEND_VAULT_ABI,
        functionName: 'redeem',
        args: [shares, account, account],
      }),
      value: 0n,
    },
  };
};

/**
 * A withdrawal over the liquidity of the vault: paid in the loan token and in
 * collateral. This call has no minimum on-chain; the bundled exit has one.
 */
export const buildLendFallbackExit = ({
  market,
  account,
  shares,
}: VaultSharesArgs): LendTxPlan => {
  assertAmount(shares, 'shares');
  return {
    approvals: [],
    call: {
      to: market.vault,
      data: encodeFunctionData({
        abi: LEND_VAULT_ABI,
        functionName: 'fallbackExit',
        args: [shares, account, account, LEND_FALLBACK_EXIT_MAX_ITERATIONS],
      }),
      value: 0n,
    },
  };
};

// ---------- borrower: the core ----------

type CoreAssetsArgs = {
  core: Address;
  market: LendMarket;
  account: Address;
  assets: bigint;
};

export const buildLendBorrow = ({
  core,
  market,
  account,
  assets,
}: CoreAssetsArgs): LendTxPlan => {
  assertAmount(assets, 'assets');
  return {
    approvals: [],
    call: {
      to: core,
      data: encodeFunctionData({
        abi: LEND_CORE_ABI,
        functionName: 'borrow',
        args: [toMarketParams(market), assets, 0n, account, account],
      }),
      value: 0n,
    },
  };
};

// a part of the debt goes by assets, the whole debt by its shares
type RepayAmount =
  { kind: 'assets'; assets: bigint } | { kind: 'shares'; shares: bigint };

type RepayArgs = {
  core: Address;
  market: LendMarket;
  account: Address;
  amount: RepayAmount;
  // covers the loan the core pulls, with room for interest until the block
  approveAmount: bigint;
};

export const buildLendRepay = ({
  core,
  market,
  account,
  amount,
  approveAmount,
}: RepayArgs): LendTxPlan => {
  const assets = amount.kind === 'assets' ? amount.assets : 0n;
  const shares = amount.kind === 'shares' ? amount.shares : 0n;
  assertAmount(amount.kind === 'assets' ? assets : shares, amount.kind);
  assertAmount(approveAmount, 'approveAmount');
  return {
    approvals: [
      { token: market.loanToken, spender: core, amount: approveAmount },
    ],
    call: {
      to: core,
      data: encodeFunctionData({
        abi: LEND_CORE_ABI,
        functionName: 'repay',
        args: [
          toMarketParams(market),
          assets,
          shares,
          account,
          EMPTY_CALLBACK_DATA,
        ],
      }),
      value: 0n,
    },
  };
};

export const buildLendSupplyCollateral = ({
  core,
  market,
  account,
  assets,
}: CoreAssetsArgs): LendTxPlan => {
  assertAmount(assets, 'assets');
  return {
    approvals: [
      { token: market.collateralToken, spender: core, amount: assets },
    ],
    call: {
      to: core,
      data: encodeFunctionData({
        abi: LEND_CORE_ABI,
        functionName: 'supplyCollateral',
        args: [toMarketParams(market), assets, account, EMPTY_CALLBACK_DATA],
      }),
      value: 0n,
    },
  };
};

export const buildLendWithdrawCollateral = ({
  core,
  market,
  account,
  assets,
}: CoreAssetsArgs): LendTxPlan => {
  assertAmount(assets, 'assets');
  return {
    approvals: [],
    call: {
      to: core,
      data: encodeFunctionData({
        abi: LEND_CORE_ABI,
        functionName: 'withdrawCollateral',
        args: [toMarketParams(market), assets, account, account],
      }),
      value: 0n,
    },
  };
};

// ---------- bundles: one signature for several calls ----------
// An allowance goes to an adapter, never to Bundler3: any sender can use the
// bundler. An adapter spends only what it holds, so a bundle pulls the tokens
// in first and sweeps the remainder last.

const toBundleCall = (
  bundler: LendBundler,
  calls: LendBundleCall[],
): LendCall => ({
  to: bundler.bundler3,
  data: encodeFunctionData({
    abi: LEND_BUNDLER_ABI,
    functionName: 'multicall',
    args: [calls],
  }),
  value: getBundleValue(calls),
});

type BundledVaultAssetsArgs = VaultAssetsArgs & { bundler: LendBundler };

/**
 * Native ETH into a wETH vault. Each call takes the whole balance of the
 * adapter, so nothing is left to sweep; the adapter approves the vault itself.
 */
export const buildLendDepositNative = ({
  market,
  bundler,
  account,
  assets,
}: BundledVaultAssetsArgs): LendTxPlan => {
  assertNativeLoan(market, bundler);
  assertAmount(assets, 'assets');
  const adapter = bundler.generalAdapter;
  return {
    approvals: [],
    call: toBundleCall(bundler, [
      nativeFundCall(adapter, assets),
      generalAdapterCall(adapter, {
        functionName: 'wrapNative',
        args: [LEND_MAX_AMOUNT, adapter],
      }),
      generalAdapterCall(adapter, {
        functionName: 'erc4626Deposit',
        args: [market.vault, LEND_MAX_AMOUNT, LEND_NO_MAX_SHARE_PRICE, account],
      }),
    ]),
  };
};

// the adapter has no "whole balance" form of a withdrawal by assets
type NativeExit =
  { mode: 'redeem'; shares: bigint } | { mode: 'withdraw'; assets: bigint };

type WithdrawNativeArgs = {
  market: LendMarket;
  bundler: LendBundler;
  account: Address;
  exit: NativeExit;
  // vault shares the adapter may spend for this exit
  allowance: bigint;
};

/** out of a wETH vault to the adapter, then unwrapped to the account */
export const buildLendWithdrawNative = ({
  market,
  bundler,
  account,
  exit,
  allowance,
}: WithdrawNativeArgs): LendTxPlan => {
  assertNativeLoan(market, bundler);
  assertAmount(allowance, 'allowance');
  const adapter = bundler.generalAdapter;
  let exitCall: LendBundleCall;
  if (exit.mode === 'redeem') {
    assertAmount(exit.shares, 'shares');
    exitCall = generalAdapterCall(adapter, {
      functionName: 'erc4626Redeem',
      args: [
        market.vault,
        exit.shares,
        LEND_NO_MIN_SHARE_PRICE,
        adapter,
        account,
      ],
    });
  } else {
    assertAmount(exit.assets, 'assets');
    exitCall = generalAdapterCall(adapter, {
      functionName: 'erc4626Withdraw',
      args: [
        market.vault,
        exit.assets,
        LEND_NO_MIN_SHARE_PRICE,
        adapter,
        account,
      ],
    });
  }

  return {
    approvals: [{ token: market.vault, spender: adapter, amount: allowance }],
    call: toBundleCall(bundler, [
      exitCall,
      generalAdapterCall(adapter, {
        functionName: 'unwrapNative',
        args: [LEND_MAX_AMOUNT, account],
      }),
    ]),
  };
};

type FallbackExitNativeArgs = VaultSharesArgs & {
  bundler: LendBundler;
  // The exit reverts below these. The split between the loan token and the
  // collateral depends on the liquidity at the block, and the vault can burn
  // less than it is asked to; 0n turns a limit off.
  minExitAssets: bigint;
  minSharesBurned: bigint;
};

/**
 * The fallback exit with the loan part in native ETH. The vault adapter exits
 * the sender of the bundle and pays both parts to the general adapter, which
 * unwraps the loan part and transfers the collateral.
 */
export const buildLendFallbackExitNative = ({
  market,
  bundler,
  account,
  shares,
  minExitAssets,
  minSharesBurned,
}: FallbackExitNativeArgs): LendTxPlan => {
  assertNativeLoan(market, bundler);
  assertAmount(shares, 'shares');
  const adapter = bundler.generalAdapter;
  return {
    approvals: [
      { token: market.vault, spender: bundler.vaultAdapter, amount: shares },
    ],
    call: toBundleCall(bundler, [
      vaultAdapterFallbackExitCall(bundler.vaultAdapter, [
        market.vault,
        shares,
        LEND_FALLBACK_EXIT_MAX_ITERATIONS,
        adapter,
        minExitAssets,
        minSharesBurned,
      ]),
      ...sweepNativeCalls(adapter, market.loanToken, account),
      sweepCall(adapter, market.collateralToken, account),
    ]),
  };
};

type BundledCoreAssetsArgs = CoreAssetsArgs & { bundler: LendBundler };

/**
 * A wETH loan paid out in native ETH. The adapter borrows for the sender of
 * the bundle, so the core authorization is needed.
 */
export const buildLendBorrowNative = ({
  core,
  market,
  bundler,
  account,
  assets,
}: BundledCoreAssetsArgs): LendTxPlan => {
  assertCoreActions(bundler);
  assertNativeLoan(market, bundler);
  assertAmount(assets, 'assets');
  const adapter = bundler.generalAdapter;
  return {
    approvals: [],
    authorization: { core, operator: adapter },
    call: toBundleCall(bundler, [
      generalAdapterCall(adapter, {
        functionName: 'morphoBorrow',
        args: [
          toMarketParams(market),
          assets,
          0n,
          LEND_NO_MIN_SHARE_PRICE,
          adapter,
        ],
      }),
      generalAdapterCall(adapter, {
        functionName: 'unwrapNative',
        args: [LEND_MAX_AMOUNT, account],
      }),
    ]),
  };
};

type SupplyCollateralStEthArgs = {
  market: LendMarket;
  bundler: LendBundler;
  account: Address;
  stEthAmount: bigint;
};

/** stETH wrapped into the wstETH collateral. The allowance is exact: stETH rebases. */
export const buildLendSupplyCollateralStEth = ({
  market,
  bundler,
  account,
  stEthAmount,
}: SupplyCollateralStEthArgs): LendTxPlan => {
  assertCoreActions(bundler);
  assertStEthCollateral(market, bundler);
  assertAmount(stEthAmount, 'stEthAmount');
  const adapter = bundler.generalAdapter;
  return {
    approvals: [
      { token: bundler.stEth, spender: adapter, amount: stEthAmount },
    ],
    call: toBundleCall(bundler, [
      generalAdapterCall(adapter, {
        functionName: 'erc20TransferFrom',
        args: [bundler.stEth, adapter, stEthAmount],
      }),
      generalAdapterCall(adapter, {
        functionName: 'wrapStEth',
        args: [LEND_MAX_AMOUNT, adapter],
      }),
      generalAdapterCall(adapter, {
        functionName: 'morphoSupplyCollateral',
        args: [
          toMarketParams(market),
          LEND_MAX_AMOUNT,
          account,
          EMPTY_CALLBACK_DATA,
        ],
      }),
    ]),
  };
};

type WithdrawCollateralCallsArgs = {
  market: LendMarket;
  adapter: Address;
  account: Address;
  wstEthAmount: bigint;
  isPaidInStEth: boolean;
};

// The amount is exact: the maximum is the raw collateral, with the part that
// is not active yet.
const getWithdrawCollateralCalls = ({
  market,
  adapter,
  account,
  wstEthAmount,
  isPaidInStEth,
}: WithdrawCollateralCallsArgs): LendBundleCall[] => {
  const withdrawCall = generalAdapterCall(adapter, {
    functionName: 'morphoWithdrawCollateral',
    args: [
      toMarketParams(market),
      wstEthAmount,
      isPaidInStEth ? adapter : account,
    ],
  });
  if (!isPaidInStEth) return [withdrawCall];
  return [
    withdrawCall,
    generalAdapterCall(adapter, {
      functionName: 'unwrapStEth',
      args: [LEND_MAX_AMOUNT, account],
    }),
  ];
};

type WithdrawCollateralStEthArgs = {
  core: Address;
  market: LendMarket;
  bundler: LendBundler;
  account: Address;
  wstEthAmount: bigint;
};

/** the wstETH collateral unwrapped to stETH */
export const buildLendWithdrawCollateralStEth = ({
  core,
  market,
  bundler,
  account,
  wstEthAmount,
}: WithdrawCollateralStEthArgs): LendTxPlan => {
  assertCoreActions(bundler);
  assertStEthCollateral(market, bundler);
  assertAmount(wstEthAmount, 'wstEthAmount');
  const adapter = bundler.generalAdapter;
  return {
    approvals: [],
    authorization: { core, operator: adapter },
    call: toBundleCall(
      bundler,
      getWithdrawCollateralCalls({
        market,
        adapter,
        account,
        wstEthAmount,
        isPaidInStEth: true,
      }),
    ),
  };
};

type BundledRepay = {
  // A part of the debt goes by assets. The whole debt goes by the shares the
  // adapter reads at the block, so interest since the last read is included.
  amount: { kind: 'assets'; assets: bigint } | { kind: 'all' };
  // the most the repay may take; the remainder is swept back
  budget: bigint;
  // the budget is paid in native ETH and the adapter wraps it
  isNative: boolean;
};

type RepayWithdrawBundleArgs = {
  core: Address;
  market: LendMarket;
  bundler: LendBundler;
  account: Address;
  repay?: BundledRepay;
  // wstETH to take out after the repay
  withdrawCollateral?: bigint;
  isCollateralPaidInStEth?: boolean;
};

/** a repay, a repay with a collateral withdrawal, or a withdrawal paid in stETH */
export const buildLendRepayWithdrawBundle = ({
  core,
  market,
  bundler,
  account,
  repay,
  withdrawCollateral,
  isCollateralPaidInStEth = false,
}: RepayWithdrawBundleArgs): LendTxPlan => {
  if (!repay && withdrawCollateral === undefined) {
    throw new Error('Lend: a bundle needs a repay or a collateral withdrawal');
  }
  // the direct call needs no bundler and no authorization
  if (!repay && !isCollateralPaidInStEth) {
    throw new Error('Lend: withdraw the collateral with the direct call');
  }
  assertCoreActions(bundler);
  const adapter = bundler.generalAdapter;
  const calls: LendBundleCall[] = [];

  if (repay) {
    assertAmount(repay.budget, 'budget');
    if (repay.amount.kind === 'assets') {
      assertAmount(repay.amount.assets, 'assets');
    }
    if (repay.isNative) {
      assertNativeLoan(market, bundler);
      calls.push(
        nativeFundCall(adapter, repay.budget),
        generalAdapterCall(adapter, {
          functionName: 'wrapNative',
          args: [LEND_MAX_AMOUNT, adapter],
        }),
      );
    } else {
      calls.push(
        generalAdapterCall(adapter, {
          functionName: 'erc20TransferFrom',
          args: [market.loanToken, adapter, repay.budget],
        }),
      );
    }
    calls.push(
      generalAdapterCall(adapter, {
        functionName: 'morphoRepay',
        args: [
          toMarketParams(market),
          repay.amount.kind === 'assets' ? repay.amount.assets : 0n,
          repay.amount.kind === 'all' ? LEND_MAX_AMOUNT : 0n,
          LEND_NO_MAX_SHARE_PRICE,
          account,
          EMPTY_CALLBACK_DATA,
        ],
      }),
    );
  }

  if (withdrawCollateral !== undefined) {
    assertAmount(withdrawCollateral, 'withdrawCollateral');
    if (isCollateralPaidInStEth) assertStEthCollateral(market, bundler);
    calls.push(
      ...getWithdrawCollateralCalls({
        market,
        adapter,
        account,
        wstEthAmount: withdrawCollateral,
        isPaidInStEth: isCollateralPaidInStEth,
      }),
    );
  }

  // The budget has room for interest, so a remainder is the usual case. It
  // goes back in the form the account paid in.
  if (repay) {
    calls.push(
      ...(repay.isNative
        ? sweepNativeCalls(adapter, market.loanToken, account)
        : [sweepCall(adapter, market.loanToken, account)]),
    );
  }

  return {
    approvals:
      repay && !repay.isNative
        ? [{ token: market.loanToken, spender: adapter, amount: repay.budget }]
        : [],
    // a repay needs no authorization; a collateral withdrawal does
    authorization:
      withdrawCollateral === undefined
        ? undefined
        : { core, operator: adapter },
    call: toBundleCall(bundler, calls),
  };
};
