import { useMemo } from 'react';
import { getContract, type Address } from 'viem';
import { CHAINS } from '@lidofinance/lido-ethereum-sdk/common';
import { skipToken, useQuery } from '@tanstack/react-query';

import { AggregatorAbi } from 'abi/aggregator-abi';
import { CONTRACT_NAMES } from 'config/networks/networks-map';
import { getContractAddress } from 'config/networks/contract-address';
import { STRATEGY_LAZY } from 'modules/query';
import { bnAmountToNumber } from 'utils/bn';
import { web3Keys } from 'modules/web3/query-keys';

import { useMainnetOnlyWagmi } from '../web3-provider/web3-provider';

const ETH_DECIMALS = 18n;

export const useEthUsd = (amount?: bigint) => {
  const { publicClientMainnet } = useMainnetOnlyWagmi();

  const {
    data: price,
    error,
    isLoading,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: web3Keys.ethUsdPrice(),
    ...STRATEGY_LAZY,
    queryFn: publicClientMainnet
      ? async () => {
          const contract = getContract({
            address: getContractAddress(
              CHAINS.Mainnet,
              CONTRACT_NAMES.aggregatorEthUsdPriceFeed,
            ) as Address,
            abi: AggregatorAbi,
            client: {
              public: publicClientMainnet,
            },
          });

          const [latestAnswer, decimals] = await Promise.all([
            contract.read.latestAnswer(),
            contract.read.decimals(),
          ]);

          return {
            latestAnswer,
            decimals: BigInt(decimals),
          };
        }
      : skipToken,
  });

  const usdAmount = useMemo(() => {
    // shortcut
    if (amount == 0n) return 0;

    if (price && amount) {
      return bnAmountToNumber(
        amount * price.latestAnswer,
        Number(price.decimals + ETH_DECIMALS),
      );
    }

    return undefined;
  }, [amount, price]);

  return {
    usdAmount,
    price,
    isLoading,
    error,
    isFetching,
    update: refetch,
  };
};
