import { defineQueryKeys, keyByChain, keyWithoutArgs } from 'modules/query';

import type { Address } from 'viem';
import type {
  LIDO_CONTRACT_NAMES,
  LIDO_L2_CONTRACT_NAMES,
} from '@lidofinance/lido-ethereum-sdk/common';

type ContractAddressArgs = {
  isL2: boolean;
  contractName: LIDO_CONTRACT_NAMES | LIDO_L2_CONTRACT_NAMES;
};

export const web3Keys = defineQueryKeys('web3', {
  /** one query per chain, the account once connected */
  crossChainPosition: keyByChain<{ account?: Address }>(),
  fees: {
    maxGasPrice: keyByChain<{ isWalletPriced: boolean }>(),
  },
  contractAddress: keyByChain<ContractAddressArgs>(),
  /** the Chainlink ETH/USD feed, always read on mainnet */
  ethUsdPrice: keyWithoutArgs(),
  wrap: {
    stethByWsteth: keyByChain<{ wsteth: bigint }>(),
    wstethBySteth: keyByChain<{ steth: bigint }>(),
  },
});
