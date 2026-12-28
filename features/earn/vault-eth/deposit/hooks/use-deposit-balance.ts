import invariant from 'tiny-invariant';
import { erc20Abi, type Address } from 'viem';
import { getBalanceQueryOptions, readContractQueryOptions } from 'wagmi/query';

import {
  useEthereumBalance,
  useStethBalance,
  useWethBalance,
  useWstethBalance,
} from 'modules/web3';
import { getTokenAddress } from 'config/networks/token-address';
import { TOKEN_SYMBOLS } from 'consts/tokens';

import type { QueryClient } from '@tanstack/react-query';
import type { Config } from 'wagmi';
import type { EthDepositTokenSymbolForm } from '../../types';

export type EthVaultDepositBalances = Record<EthDepositTokenSymbolForm, bigint>;

/** the wallet balance of a form token, as the input shows it */
export const useEthVaultDepositBalance = (
  token: EthDepositTokenSymbolForm,
): bigint | undefined => {
  const balances = {
    [TOKEN_SYMBOLS.eth]: useEthereumBalance().data,
    [TOKEN_SYMBOLS.steth]: useStethBalance().data,
    [TOKEN_SYMBOLS.wsteth]: useWstethBalance().data,
    [TOKEN_SYMBOLS.weth]: useWethBalance().data,
  };
  return balances[token];
};

type ReadArgs = {
  queryClient: QueryClient;
  config: Config;
  chainId: number;
  address: Address;
};

/**
 * Reads the balances from the cache of the modules/web3 balance hooks.
 * The wagmi options get the same parameters, so the query keys are the same.
 * A fetch happens only when the cache is empty.
 */
export const readEthVaultDepositBalances = async ({
  queryClient,
  config,
  chainId,
  address,
}: ReadArgs): Promise<EthVaultDepositBalances> => {
  const readTokenBalance = (symbol: 'stETH' | 'wstETH' | 'WETH') => {
    const tokenAddress = getTokenAddress(chainId, symbol);
    invariant(tokenAddress, `no ${symbol} address on chain ${chainId}`);
    return queryClient.query({
      ...readContractQueryOptions(config, {
        abi: erc20Abi,
        address: tokenAddress,
        chainId,
        functionName: 'balanceOf',
        args: [address],
      }),
      staleTime: 'static',
    });
  };

  const [eth, steth, wsteth, weth] = await Promise.all([
    queryClient.query({
      ...getBalanceQueryOptions(config, { address, chainId }),
      staleTime: 'static',
    }),
    readTokenBalance('stETH'),
    readTokenBalance('wstETH'),
    readTokenBalance('WETH'),
  ]);

  return {
    [TOKEN_SYMBOLS.eth]: eth.value,
    [TOKEN_SYMBOLS.steth]: steth,
    [TOKEN_SYMBOLS.wsteth]: wsteth,
    [TOKEN_SYMBOLS.weth]: weth,
  };
};
