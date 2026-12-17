import {
  defineQueryKeys,
  keyBy,
  keyByAccount,
  keyByChain,
  keyByWallet,
  keyWithoutArgs,
} from 'modules/query';

import type { Hash } from 'viem';
import type { QueryKey } from '@tanstack/react-query';
import type { FeeEstimateTx } from 'modules/web3';
import type { RewardsHistoryFilter } from './rewards/rewards-context/backend';

type RouteContextArgs = {
  form: string;
  route: string;
  pair: object;
  isAA: boolean;
  /** what the route reads beyond the pair and the account */
  inputs?: QueryKey;
};

type EnsNameArgs = { name: string };

type RewardsHistoryArgs = {
  filter: RewardsHistoryFilter | null;
  page: number;
  pageSize: number;
};

export const stakingKeys = defineQueryKeys('staking', {
  route: {
    context: keyByAccount<RouteContextArgs>(),
    /** a form without a route: each route keys its own status */
    noStatus: keyWithoutArgs(),
  },
  stake: {
    limit: keyByChain(),
    submitGasLimit: keyByChain(),
    protocolFee: keyByChain(),
    fastStake: {
      rate: keyByChain(),
      liquidity: keyByChain(),
    },
  },
  shares: {
    totals: keyByChain(),
    l2Totals: keyByChain(),
  },
  tx: {
    fees: keyByChain<{ tx: FeeEstimateTx }>(),
    accountCode: keyByWallet(),
  },
  withdrawal: {
    requests: keyByWallet(),
    requestLimits: keyByChain<{ token: string }>(),
    requestLimitConstants: keyByChain(),
    waitingTime: keyByChain<{ amount?: string }>(),
    queueState: keyByChain(),
    requestNft: keyByChain<{ txHash: Hash }>(),
  },
  rewards: {
    history: keyBy<RewardsHistoryArgs>(),
    stethBalance: keyByWallet(),
    stethEthRate: keyWithoutArgs(),
    ensAddress: keyBy<EnsNameArgs>(),
  },
  banners: {
    dualGovernance: keyByChain<{ triggerPercent: number }>(),
  },
});
