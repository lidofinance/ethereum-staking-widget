import { decodeFunctionData } from 'viem';

import {
  LEND_BUNDLER_ABI,
  LEND_DEPLOYMENTS,
  LEND_GENERAL_ADAPTER_ABI,
  LEND_VAULT_ABI,
  type LendBundler,
  type LendTxPlan,
} from 'modules/lend';

import { buildLendWithdrawPlan } from '../withdraw-plan';

import type { Address } from 'viem';

const { markets } = LEND_DEPLOYMENTS.mainnet;
const bundler = LEND_DEPLOYMENTS.mainnet.bundler as LendBundler;
const market = markets[0];
const account: Address = '0x4444444444444444444444444444444444444444';

const readSharesForAmount = vi.fn(async () => 30n);
const build = (
  args: Partial<Parameters<typeof buildLendWithdrawPlan>[0]> = {},
) =>
  buildLendWithdrawPlan({
    market,
    bundler,
    account,
    token: 'WETH',
    amount: 40n,
    isWholeDeposit: false,
    shares: 90n,
    readSharesForAmount,
    ...args,
  });

const decodeVaultCall = ({ call }: LendTxPlan) =>
  decodeFunctionData({ abi: LEND_VAULT_ABI, data: call.data });

// the first call of the bundle: the exit through the adapter
const decodeAdapterExit = ({ call }: LendTxPlan) => {
  const { args } = decodeFunctionData({
    abi: LEND_BUNDLER_ABI,
    data: call.data,
  });
  const [bundledCalls] = args ?? [];
  if (!bundledCalls) throw new Error('The multicall has no calls');
  return decodeFunctionData({
    abi: LEND_GENERAL_ADAPTER_ABI,
    data: bundledCalls[0].data,
  });
};

beforeEach(() => readSharesForAmount.mockClear());

describe('buildLendWithdrawPlan', () => {
  it('takes a part out of the vault by assets, with no approval', async () => {
    const plan = await build();

    expect(plan.call.to).toBe(market.vault);
    expect(plan.approvals).toEqual([]);
    expect(decodeVaultCall(plan)).toEqual({
      functionName: 'withdraw',
      args: [40n, account, account],
    });
    expect(readSharesForAmount).not.toHaveBeenCalled();
  });

  it('takes the whole deposit out by the shares of the account', async () => {
    const plan = await build({ isWholeDeposit: true });

    expect(decodeVaultCall(plan)).toEqual({
      functionName: 'redeem',
      args: [90n, account, account],
    });
  });

  it('pays a part in native ETH with an allowance for the shares it costs', async () => {
    const plan = await build({ token: 'ETH' });

    expect(plan.call.to).toBe(bundler.bundler3);
    expect(plan.approvals).toEqual([
      { token: market.vault, spender: bundler.generalAdapter, amount: 30n },
    ]);
    expect(decodeAdapterExit(plan).functionName).toBe('erc4626Withdraw');
  });

  it('never approves more shares than the account has', async () => {
    readSharesForAmount.mockResolvedValueOnce(91n);
    const plan = await build({ token: 'ETH' });

    expect(plan.approvals[0].amount).toBe(90n);
  });

  it('pays the whole deposit in native ETH by all the shares', async () => {
    const plan = await build({ token: 'ETH', isWholeDeposit: true });

    expect(plan.approvals).toEqual([
      { token: market.vault, spender: bundler.generalAdapter, amount: 90n },
    ]);
    expect(decodeAdapterExit(plan).functionName).toBe('erc4626Redeem');
    expect(readSharesForAmount).not.toHaveBeenCalled();
  });

  it('refuses native ETH without a bundler', async () => {
    await expect(build({ token: 'ETH', bundler: undefined })).rejects.toThrow(
      'bundler',
    );
  });
});
