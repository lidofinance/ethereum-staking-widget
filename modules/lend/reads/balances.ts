import { getContract, type Address, type PublicClient } from 'viem';

import { LEND_ABIS } from '../abi';
import type { LendDeployment } from '../deployments';
import { lendAssetRoutes } from '../intent';
import { ST_ETH_RATE_SCALE, WAD } from '../math';
import type { MarketSnapshot } from './market';

const readStEthRate = async (
  client: PublicClient,
  address: Address,
  blockNumber: bigint,
) => {
  const token = getContract({
    abi: LEND_ABIS.lendWstEth,
    address,
    client,
  }).read;
  const scale = ST_ETH_RATE_SCALE;
  const [wstEthPerStEth, stEthPerWstEth] = await Promise.all([
    token.getWstETHByStETH([scale], { blockNumber }),
    token.getStETHByWstETH([scale], { blockNumber }),
  ]).catch(async () => {
    const rate = await token.stEthPerToken({ blockNumber });
    return [(scale * WAD) / rate, (scale * rate) / WAD];
  });
  return wstEthPerStEth && stEthPerWstEth
    ? { wstEthPerStEth, stEthPerWstEth }
    : undefined;
};

export const readBalances = async (
  client: PublicClient,
  { market, blockNumber }: MarketSnapshot,
  deployment: LendDeployment,
  account: Address,
) => {
  const balanceOf = (address: Address) =>
    client
      .readContract({
        address,
        blockNumber,
        abi: LEND_ABIS.lendToken,
        functionName: 'balanceOf',
        args: [account],
      })
      .catch(() => undefined);
  const { native, stETH } = lendAssetRoutes(market, deployment);
  const [
    loanBalance,
    collateralBalance,
    nativeBalance,
    stEthBalance,
    stEthRate,
  ] = await Promise.all([
    balanceOf(market.loanToken),
    balanceOf(market.collateralToken),
    native
      ? client
          .getBalance({ address: account, blockNumber })
          .catch(() => undefined)
      : undefined,
    stETH ? balanceOf(stETH) : undefined,
    stETH
      ? readStEthRate(client, market.collateralToken, blockNumber).catch(
          () => undefined,
        )
      : undefined,
  ]);
  return {
    loanBalance,
    collateralBalance,
    nativeBalance,
    stEthBalance,
    stEthRate,
  };
};
