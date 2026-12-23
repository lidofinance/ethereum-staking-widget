import {
  erc20Abi,
  getContract,
  isAddressEqual,
  type Address,
  type PublicClient,
} from 'viem';

import {
  LEND_CONTROLLER_ABI,
  LEND_VAULT_ABI,
  LEND_WSTETH_RATE_ABI,
} from '../abi';
import { STETH_RATE_SCALE, type StEthRate } from '../math';

import type { LendBundler, LendDeployment, LendMarket } from '../deployments';

type ReadTokenArgs = {
  publicClient: PublicClient;
  token: Address;
  account: Address;
  blockNumber: bigint;
};

const readBalance = ({
  publicClient,
  token,
  account,
  blockNumber,
}: ReadTokenArgs) =>
  publicClient.readContract({
    address: token,
    abi: erc20Abi,
    functionName: 'balanceOf',
    args: [account],
    blockNumber,
  });

type ReadWalletArgs = {
  publicClient: PublicClient;
  deployment: LendDeployment;
  market: LendMarket;
  account: Address;
  blockNumber: bigint;
};

// stETH of the wallet and the rate, for a market with wstETH collateral
const readStEthSide = async (
  { publicClient, account, blockNumber }: ReadWalletArgs,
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
 * What the forms of a market show of the account: balances and limits, at
 * the block of the market snapshot. Allowances are not here: a transaction
 * reads the ones it needs right before it is sent.
 */
export const readLendWallet = async (args: ReadWalletArgs) => {
  const { publicClient, deployment, market, account, blockNumber } = args;
  const { bundler } = deployment;
  const atBlock = { blockNumber };
  const tokenArgs = { publicClient, account, blockNumber };
  const vault = getContract({
    abi: LEND_VAULT_ABI,
    address: market.vault,
    client: publicClient,
  }).read;
  const controller = getContract({
    abi: LEND_CONTROLLER_ABI,
    address: market.controller,
    client: publicClient,
  }).read;
  const stEthBundler =
    bundler && isAddressEqual(market.collateralToken, bundler.wstEth)
      ? bundler
      : undefined;

  const [
    nativeBalance,
    loanBalance,
    collateralBalance,
    maxWithdraw,
    maxRedeem,
    hasInstantActivation,
    stEth,
  ] = await Promise.all([
    publicClient.getBalance({ address: account, blockNumber }),
    readBalance({ ...tokenArgs, token: market.loanToken }),
    readBalance({ ...tokenArgs, token: market.collateralToken }),
    // the vault needs the rate model for both; the balances do not
    vault.maxWithdraw([account], atBlock).catch(() => undefined),
    vault.maxRedeem([account], atBlock).catch(() => undefined),
    // without the answer the usual activation limits apply: the safe side
    controller.hasInstantActivation([account], atBlock).catch(() => false),
    stEthBundler
      ? readStEthSide(args, stEthBundler).catch(() => undefined)
      : undefined,
  ]);

  return {
    blockNumber,
    balances: {
      native: nativeBalance,
      loanToken: loanBalance,
      collateralToken: collateralBalance,
    },
    // what the account can take out of the vault now, in assets and in
    // shares; undefined when the vault does not answer
    maxWithdraw,
    maxRedeem,
    hasInstantActivation,
    // undefined when the collateral is not the wstETH of the bundler, and
    // when stETH or the rate cannot be read
    stEth,
  };
};

export type LendWalletSnapshot = Awaited<ReturnType<typeof readLendWallet>>;
