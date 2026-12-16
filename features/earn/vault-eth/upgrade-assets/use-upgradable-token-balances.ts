import invariant from 'tiny-invariant';
import { useCallback } from 'react';
import {
  queryOptions,
  skipToken,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { erc20abi } from '@lidofinance/lido-ethereum-sdk/erc20';

import { getTokenAddress } from 'config/networks/token-address';
import { TOKENS } from 'consts/tokens';
import { useDappStatus, useMainnetOnlyWagmi } from 'modules/web3';
import { earnKeys } from 'features/earn/query-keys';
import { getSTGVaultContract } from 'features/earn/vault-stg/contracts';

import { getLegacyAsyncDepositQueueContract } from '../contracts';
import { useEthVaultAvailable } from '../hooks/use-vault-available';

import type { Address, PublicClient } from 'viem';
import type { EthDepositToken } from '../types';

// One factory for the observer and `fetchBalances`, so a fetch started for
// one account cannot resolve with another's result
const upgradableBalancesQueryOptions = (
  publicClientMainnet: PublicClient,
  address: Address | undefined,
  chainId: number,
) =>
  queryOptions({
    queryKey: address
      ? earnKeys.ethVault.upgradableBalances({ chainId, account: address })
      : earnKeys.ethVault.upgradableBalances.all,
    queryFn: address
      ? async () => {
          const strethAddress = getTokenAddress(chainId, TOKENS.streth);
          const dvstethAddress = getTokenAddress(chainId, TOKENS.dvsteth);

          const stgVault = getSTGVaultContract(publicClientMainnet);

          invariant(strethAddress, 'stETH token address is not defined');
          invariant(dvstethAddress, 'dvstETH token address is not defined');

          const readBalance = (tokenAddress: typeof strethAddress) =>
            publicClientMainnet.readContract({
              abi: erc20abi,
              address: tokenAddress,
              functionName: 'balanceOf',
              args: [address],
            });

          const readIsRequestInQueue = async (token: EthDepositToken) => {
            const contract = getLegacyAsyncDepositQueueContract({
              publicClient: publicClientMainnet,
              token,
            });

            const [_timestamp, assets] = await contract.read.requestOf([
              address,
            ]);

            if (assets > 0n) {
              const isClaimable = await contract.read.claimableOf([address]);
              return isClaimable === 0n;
            } else {
              return false;
            }
          };

          const [
            strethActiveShares,
            dvsteth,
            isStrethRequestInQueue,
            isDvstethRequestInQueue,
            strethClaimableShares,
          ] = await Promise.all([
            readBalance(strethAddress),
            readBalance(dvstethAddress),
            readIsRequestInQueue(TOKENS.streth),
            readIsRequestInQueue(TOKENS.dvsteth),
            stgVault.read.claimableSharesOf([address]),
          ]);

          return {
            streth: isStrethRequestInQueue
              ? 0n
              : strethActiveShares + strethClaimableShares,
            dvsteth: isDvstethRequestInQueue ? 0n : dvsteth,
          };
        }
      : skipToken,
  });

export const useUpgradableTokenBalances = () => {
  const { address, chainId, isDappActive } = useDappStatus();
  const { publicClientMainnet } = useMainnetOnlyWagmi();
  const vaultAvailable = useEthVaultAvailable();
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    ...upgradableBalancesQueryOptions(publicClientMainnet, address, chainId),
    enabled:
      isDappActive && !!publicClientMainnet && vaultAvailable.isDepositEnabled,
  });

  // A fresh read for the account and chain of this render, whatever the
  // connection does meanwhile
  const fetchBalances = useCallback(
    () =>
      queryClient.query({
        ...upgradableBalancesQueryOptions(
          publicClientMainnet,
          address,
          chainId,
        ),
        staleTime: 0,
      }),
    [queryClient, publicClientMainnet, address, chainId],
  );

  return {
    balances: {
      [TOKENS.streth]: data?.streth,
      [TOKENS.dvsteth]: data?.dvsteth,
    },
    isLoading,
    fetchBalances,
  };
};
