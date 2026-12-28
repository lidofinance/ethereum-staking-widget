import {
  defineQueryKeys,
  keyBy,
  keyByAccount,
  keyByWallet,
  keyWithoutArgs,
} from 'modules/query';

import type { Address } from 'viem';
import type { ManifestConfigVaultApyType } from 'config/external-config';

/** vault shares converted to the asset they redeem for */
type SharesArgs = { shares: string };

/** a withdrawal preview; `null` while the form has no amount */
type PreviewAmountArgs = { amount: string | null | undefined };

type GgvApyArgs = { apyType: ManifestConfigVaultApyType | undefined };

type VaultArgs = { vault: Address };

type ChartRangeArgs = { fromTimestamp: number };

type MetavaultChartArgs = VaultArgs & ChartRangeArgs;

// the vaults are read on the app's L1 only: their keys carry no chain
export const earnKeys = defineQueryKeys('earn', {
  ethVault: {
    apy: keyWithoutArgs(),
    position: keyByAccount(),
    sharesToWsteth: keyBy<SharesArgs>(),
    /** the legacy vault tokens the account can upgrade, on the wallet's chain */
    upgradableBalances: keyByWallet(),
  },
  usdVault: {
    apy: keyWithoutArgs(),
    position: keyByAccount(),
    sharesToUsdc: keyBy<SharesArgs>(),
  },
  dvv: {
    stats: {
      tvl: keyWithoutArgs(),
      apr: keyWithoutArgs(),
    },
    position: keyByAccount(),
    points: keyByAccount(),
    previewWithdraw: keyBy<PreviewAmountArgs>(),
    withdrawLimit: keyWithoutArgs(),
  },
  ggv: {
    stats: {
      tvl: keyWithoutArgs(),
      apy: keyBy<GgvApyArgs>(),
    },
    position: keyByAccount(),
    shareState: keyByAccount(),
    bulkWithdrawState: keyWithoutArgs(),
    bulkWithdrawPermission: keyByAccount(),
    withdrawRequests: keyByAccount(),
  },
  stg: {
    apy: keyWithoutArgs(),
    totals: keyWithoutArgs(),
    position: keyByAccount(),
    mellowPoints: keyByAccount(),
    sharesToWsteth: keyBy<SharesArgs>(),
    depositRequests: keyByAccount(),
    previewWithdraw: keyBy<PreviewAmountArgs>(),
    withdrawRequests: keyByAccount(),
  },
  metavaultAllocation: keyBy<VaultArgs>(),
  charts: {
    metavault: keyBy<MetavaultChartArgs>(),
    stakingApy: keyBy<ChartRangeArgs>(),
    treasuryApy: keyBy<ChartRangeArgs>(),
  },
});
