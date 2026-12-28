import { erc20Abi, getContract, type Address, type PublicClient } from 'viem';

import { LEND_CONTROLLER_ABI, LEND_WSTETH_RATE_ABI } from '../abi';
import { canUseStEthCollateral } from '../deployments';
import { STETH_RATE_SCALE, type StEthRate } from '../math';

import type { LendBundler, LendDeployment, LendMarket } from '../deployments';

// a figure that cannot be read is left out, the others stay
const toUndefined = () => undefined;

type ReadCollateralWalletArgs = {
  publicClient: PublicClient;
  deployment: LendDeployment;
  market: LendMarket;
  account: Address;
  blockNumber: bigint;
};

type ReadBalanceArgs = Pick<
  ReadCollateralWalletArgs,
  'publicClient' | 'account' | 'blockNumber'
> & { token: Address };

const readBalance = ({
  publicClient,
  token,
  account,
  blockNumber,
}: ReadBalanceArgs) =>
  publicClient.readContract({
    address: token,
    abi: erc20Abi,
    functionName: 'balanceOf',
    args: [account],
    blockNumber,
  });

// stETH of the wallet and the rate: both or nothing, one needs the other
const readStEthSide = async (
  { publicClient, account, blockNumber }: ReadCollateralWalletArgs,
  bundler: LendBundler,
) => {
  const wstEth = getContract({
    abi: LEND_WSTETH_RATE_ABI,
    address: bundler.wstEth,
    client: publicClient,
  }).read;
  const [balance, wstEthPerStEth, stEthPerWstEth] = await Promise.all([
    readBalance({ publicClient, account, blockNumber, token: bundler.stEth }),
    wstEth.getWstETHByStETH([STETH_RATE_SCALE], { blockNumber }),
    wstEth.getStETHByWstETH([STETH_RATE_SCALE], { blockNumber }),
  ]);
  const rate: StEthRate = { wstEthPerStEth, stEthPerWstEth };
  return { balance, rate };
};

/**
 * What the collateral forms of a market show of the account, at the block
 * of the market snapshot. A figure that fails is undefined, the others stay.
 */
export const readLendCollateralWallet = async (
  args: ReadCollateralWalletArgs,
) => {
  const { publicClient, deployment, market, account, blockNumber } = args;
  const { bundler } = deployment;
  const controller = getContract({
    abi: LEND_CONTROLLER_ABI,
    address: market.controller,
    client: publicClient,
  }).read;
  const stEthBundler =
    bundler && canUseStEthCollateral(market, bundler) ? bundler : undefined;

  const [nativeBalance, collateralBalance, hasInstantActivation, stEth] =
    await Promise.all([
      publicClient
        .getBalance({ address: account, blockNumber })
        .catch(toUndefined),
      readBalance({
        publicClient,
        account,
        blockNumber,
        token: market.collateralToken,
      }).catch(toUndefined),
      // without the answer the usual activation limits apply: the safe side
      controller
        .hasInstantActivation([account], { blockNumber })
        .catch(() => false),
      stEthBundler
        ? readStEthSide(args, stEthBundler).catch(toUndefined)
        : undefined,
    ]);

  if (nativeBalance === undefined && collateralBalance === undefined)
    throw new Error('Lend: the collateral wallet read failed');

  return {
    blockNumber,
    balances: { native: nativeBalance, collateralToken: collateralBalance },
    hasInstantActivation,
    // undefined when the market has no stETH path, and when it is not read
    stEth,
  };
};

export type LendCollateralWalletSnapshot = Awaited<
  ReturnType<typeof readLendCollateralWallet>
>;
