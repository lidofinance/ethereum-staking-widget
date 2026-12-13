import { type Address, getContract } from 'viem';

import { CONTRACT_NAMES } from 'config/networks/networks-map';
import { getContractAddress } from 'config/networks/contract-address';
import { AggregatorAbi } from 'abi/aggregator-abi';
import { CHAINS } from 'consts/chains';
import { useConfig } from 'config';

import { useMainnetOnlyWagmi } from 'modules/web3';

import { useQuery } from '@tanstack/react-query';
import { STRATEGY_CONSTANT } from 'consts/react-query-strategies';
import {
  getGGVAccountantContract,
  getGGVLensContract,
  getGGVVaultContract,
} from '../contracts';
import { calculateGGVIncentivesAPY, getGGVApy } from '../utils';
import { EARN_VAULT_GGV_SLUG } from 'features/earn/consts';
import { GGV_QUERY_SCOPE } from '../consts';

const useGGVTvl = () => {
  const { publicClientMainnet } = useMainnetOnlyWagmi();

  return useQuery({
    queryKey: [GGV_QUERY_SCOPE, 'stats', 'tvl'],
    ...STRATEGY_CONSTANT,
    queryFn: async () => {
      const lens = getGGVLensContract(publicClientMainnet);
      const vault = getGGVVaultContract(publicClientMainnet);
      const accountant = getGGVAccountantContract(publicClientMainnet);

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

      const [latestAnswer, decimals, [_, tvlWETH]] = await Promise.all([
        contract.read.latestAnswer(),
        contract.read.decimals(),
        lens.read.totalAssets([vault.address, accountant.address]),
      ]);

      // tvl in USD w/ 4points after decimals
      const tvlUSD_4P =
        (tvlWETH * latestAnswer) / 10n ** (BigInt(decimals) + 18n - 4n);

      return {
        tvlWETH: tvlWETH,
        tvlUSD_4P: tvlUSD_4P,
        tvlUSD: Number(tvlUSD_4P) / 10 ** 4,
      };
    },
  });
};

export const useGGVApy = () => {
  const ggvAPYType = useConfig().externalConfig.products.earn.vaults.find(
    (vault) => vault.name === EARN_VAULT_GGV_SLUG,
  )?.apy?.type;

  const { publicClientMainnet } = useMainnetOnlyWagmi();

  return useQuery({
    queryKey: [GGV_QUERY_SCOPE, 'stats', 'apy', ggvAPYType],
    ...STRATEGY_CONSTANT,
    queryFn: async () => {
      const lens = getGGVLensContract(publicClientMainnet);
      const vault = getGGVVaultContract(publicClientMainnet);
      const accountant = getGGVAccountantContract(publicClientMainnet);
      const apy = await getGGVApy(vault.address, ggvAPYType);

      const [_, tvlWETH] = await lens.read.totalAssets([
        vault.address,
        accountant.address,
      ]);

      return Math.max(apy, calculateGGVIncentivesAPY(tvlWETH));
    },
  });
};

export const useGGVStats = () => {
  const { data: tvl, isLoading: isTvlLoading } = useGGVTvl();

  return {
    isLoading: isTvlLoading,
    tvl: tvl?.tvlUSD,
  };
};
