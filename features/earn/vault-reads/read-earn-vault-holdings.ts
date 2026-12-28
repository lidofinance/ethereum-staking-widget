import type { Address, PublicClient } from 'viem';

import { getShareManagerContractEARNETH } from '../vault-eth/contracts';
import { getWithdrawalParams } from '../vault-eth/withdraw/utils';
import { getShareManagerEARNUSD } from '../vault-usd/contracts';
import { getUsdWithdrawalParams } from '../vault-usd/withdraw/utils';

type ReadEarnVaultHoldingsArgs = {
  publicClient: PublicClient;
  address: Address;
};

/** The account's EarnETH and EarnUSD shares, valued in wstETH and USDC */
export const readEarnVaultHoldings = async ({
  publicClient,
  address,
}: ReadEarnVaultHoldingsArgs) => {
  const [earneth, earnusd] = await Promise.all([
    getShareManagerContractEARNETH(publicClient).read.balanceOf([address]),
    getShareManagerEARNUSD(publicClient).read.balanceOf([address]),
  ]);
  const [earnEthWithdrawalParams, earnUsdWithdrawalParams] = await Promise.all([
    earneth > 0n
      ? getWithdrawalParams({ shares: earneth, publicClient })
      : null,
    earnusd > 0n
      ? getUsdWithdrawalParams({ shares: earnusd, publicClient })
      : null,
  ]);
  return {
    earneth,
    earnusd,
    earnethInWsteth: earnEthWithdrawalParams?.assets ?? 0n,
    earnusdInUsdc: earnUsdWithdrawalParams?.assets ?? 0n,
  };
};
