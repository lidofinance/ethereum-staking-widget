/* eslint-disable @typescript-eslint/no-non-null-assertion */
import { useMemo } from 'react';
import { queryOptions, skipToken, useQuery } from '@tanstack/react-query';
import invariant from 'tiny-invariant';
import {
  erc20Abi,
  getAbiItem,
  toFunctionSelector,
  type Address,
  type PublicClient,
} from 'viem';

import { getTokenAddress } from 'config/networks/token-address';
import { TOKENS } from 'consts/tokens';
import { useDappStatus, useMainnetOnlyWagmi } from 'modules/web3';
import { publicQueryOptions, type PublicQuery } from 'modules/query';
import { earnKeys } from 'features/earn/query-keys';

import {
  GGV_TELLER_ABI,
  getGGVAccountantContract,
  getGGVAuthorityContract,
  getGGVTellerContract,
  getGGVVaultContract,
} from '../../contracts';

import type { GGVWithdrawStoppedReason } from '../types';

const BULK_WITHDRAW_SELECTOR = toFunctionSelector(
  getAbiItem({ abi: GGV_TELLER_ABI, name: 'bulkWithdraw' }),
);

export type GGVBulkWithdrawalStateData = {
  canWithdraw: boolean;
  reason: GGVWithdrawStoppedReason;
  // WETH per one share. Null when the accountant is paused.
  rate: bigint | null;
  shareDecimals: number;
  minimumShares: bigint;
  // In shares. Limited by the WETH balance of the vault.
  withdrawCapacity: bigint | null;
};

// Pure reader, kept apart from React Query so the reasons are easy to test.
// The account check is a separate read, see withBulkWithdrawPermission
export const fetchGGVBulkWithdrawalState = async (
  publicClient: PublicClient,
): Promise<GGVBulkWithdrawalStateData> => {
  const teller = getGGVTellerContract(publicClient);
  const accountant = getGGVAccountantContract(publicClient);
  const vault = getGGVVaultContract(publicClient);
  const wethAddress = getTokenAddress(publicClient.chain!.id, TOKENS.weth);
  invariant(wethAddress, 'WETH address is required');

  const [
    isTellerPaused,
    assetData,
    accountantState,
    shareDecimals,
    vaultWethBalance,
  ] = await Promise.all([
    teller.read.isPaused(),
    teller.read.assetData([wethAddress]),
    accountant.read.accountantState(),
    vault.read.decimals(),
    publicClient.readContract({
      address: wethAddress,
      abi: erc20Abi,
      functionName: 'balanceOf',
      args: [vault.address],
    }),
  ]);

  const [, allowWithdraws] = assetData;
  const isAccountantPaused = accountantState[8];

  // getRateInQuoteSafe reverts while the accountant is paused
  const rate = isAccountantPaused
    ? null
    : await accountant.read.getRateInQuoteSafe([wethAddress]);

  const withdrawCapacity =
    rate && rate > 0n
      ? (vaultWethBalance * 10n ** BigInt(shareDecimals)) / rate
      : null;

  let reason: GGVWithdrawStoppedReason = null;
  // Dust WETH rounds down to 0 shares. Validation skips a zero maximum.
  if (vaultWethBalance === 0n || withdrawCapacity === 0n)
    reason = 'withdrawal-zero-capacity';
  if (!allowWithdraws) reason = 'withdrawal-stopped';
  if (isTellerPaused || isAccountantPaused) reason = 'paused';

  return {
    canWithdraw: reason === null,
    reason,
    rate,
    shareDecimals,
    minimumShares: 1n,
    withdrawCapacity,
  };
};

// Teller reverts with UNAUTHORIZED until Veda opens bulkWithdraw for the
// account. Only a pause has a higher priority than a closed method.
export const withBulkWithdrawPermission = (
  state: GGVBulkWithdrawalStateData,
  canCall: boolean | undefined,
): GGVBulkWithdrawalStateData =>
  canCall === false && state.reason !== 'paused'
    ? { ...state, canWithdraw: false, reason: 'bulk-withdraw-unavailable' }
    : state;

/** the vault limits; the withdraw form validates against the same cache */
export const publicGGVBulkWithdrawalStateQuery = (
  publicClient: PublicClient,
): PublicQuery<GGVBulkWithdrawalStateData> => ({
  queryKey: earnKeys.ggv.bulkWithdrawState(),
  queryFn: () => fetchGGVBulkWithdrawalState(publicClient),
});

/** can the account call bulkWithdraw on the Teller */
export const ggvBulkWithdrawPermissionQueryOptions = (
  publicClient: PublicClient,
  address: Address | undefined,
) =>
  queryOptions({
    queryKey: address
      ? earnKeys.ggv.bulkWithdrawPermission({ account: address })
      : earnKeys.ggv.bulkWithdrawPermission.all,
    queryFn: address
      ? () => {
          const teller = getGGVTellerContract(publicClient);
          const authority = getGGVAuthorityContract(publicClient);

          return authority.read.canCall([
            address,
            teller.address,
            BULK_WITHDRAW_SELECTOR,
          ]);
        }
      : skipToken,
  });

export const useGGVBulkWithdrawalState = () => {
  const { publicClientMainnet } = useMainnetOnlyWagmi();
  const { address } = useDappStatus();

  const stateQuery = useQuery(
    publicQueryOptions(publicGGVBulkWithdrawalStateQuery(publicClientMainnet)),
  );
  // No placeholder data. The previous data is the permission of another account.
  const permissionQuery = useQuery(
    ggvBulkWithdrawPermissionQueryOptions(publicClientMainnet, address),
  );

  const canCall = permissionQuery.data;
  // With a wallet, the state is complete only with the account check
  const isPermissionUnknown = !!address && canCall === undefined;
  const stateData = stateQuery.data;

  // A closed method gives a new object. Keep it stable for the consumers' memos.
  const data = useMemo(
    () =>
      stateData && !isPermissionUnknown
        ? withBulkWithdrawPermission(stateData, canCall)
        : undefined,
    [stateData, isPermissionUnknown, canCall],
  );

  return {
    data,
    isLoading: stateQuery.isLoading || permissionQuery.isLoading,
    isError: stateQuery.isError || permissionQuery.isError,
  };
};
