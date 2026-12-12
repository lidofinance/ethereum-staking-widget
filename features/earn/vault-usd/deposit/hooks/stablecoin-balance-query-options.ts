import invariant from 'tiny-invariant';
import { erc20Abi, type Address } from 'viem';
import { readContractQueryOptions } from 'wagmi/query';

import { getTokenAddress } from 'config/networks/token-address';

import { USD_VAULT_DEPOSIT_TOKEN_SYMBOLS } from '../../consts';

import type { QueryClient } from '@tanstack/react-query';
import type { Config } from 'wagmi';
import type { UsdDepositTokenSymbol } from '../../types';

type StablecoinBalanceArgs = {
  chainId: number;
  account: Address;
  token: UsdDepositTokenSymbol;
};

/**
 * The same query as useStablecoinBalance: wagmi makes the key from these
 * parameters, so the form validates against the balance it shows.
 */
export const stablecoinBalanceQueryOptions = (
  config: Config,
  { chainId, account, token }: StablecoinBalanceArgs,
) => {
  const tokenAddress = getTokenAddress(chainId, token);
  invariant(tokenAddress, `[stablecoinBalance] no ${token} on ${chainId}`);
  return readContractQueryOptions(config, {
    abi: erc20Abi,
    address: tokenAddress,
    chainId,
    functionName: 'balanceOf',
    args: [account],
  });
};

/** each deposit token's balance, from the cache when it has one */
export const readStablecoinBalances = async (
  queryClient: QueryClient,
  config: Config,
  { chainId, account }: Omit<StablecoinBalanceArgs, 'token'>,
): Promise<Record<UsdDepositTokenSymbol, bigint>> => {
  const read = (token: UsdDepositTokenSymbol) =>
    queryClient.query({
      ...stablecoinBalanceQueryOptions(config, { chainId, account, token }),
      staleTime: 'static',
    });
  const { usdc, usdt, usde } = USD_VAULT_DEPOSIT_TOKEN_SYMBOLS;
  const [usdcBalance, usdtBalance, usdeBalance] = await Promise.all([
    read(usdc),
    read(usdt),
    read(usde),
  ]);
  return { [usdc]: usdcBalance, [usdt]: usdtBalance, [usde]: usdeBalance };
};
