import {
  erc20Abi,
  getContract,
  isAddressEqual,
  type Address,
  type PublicClient,
} from 'viem';

import {
  LEND_CONTROLLER_ABI,
  LEND_CORE_ABI,
  LEND_VAULT_ABI,
  LEND_WSTETH_RATE_ABI,
} from '../abi';
import { STETH_RATE_SCALE, type StEthRate } from '../math';

import type { LendBundler, LendDeployment, LendMarket } from '../deployments';

type BlockArgs = { blockNumber: bigint };

type ReadTokenArgs = BlockArgs & {
  publicClient: PublicClient;
  token: Address;
  account: Address;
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

const readAllowance = (
  { publicClient, token, account, blockNumber }: ReadTokenArgs,
  spender: Address,
) =>
  publicClient.readContract({
    address: token,
    abi: erc20Abi,
    functionName: 'allowance',
    args: [account, spender],
    blockNumber,
  });

type ReadWalletArgs = BlockArgs & {
  publicClient: PublicClient;
  deployment: LendDeployment;
  market: LendMarket;
  account: Address;
};

type ReadBundlerSideArgs = ReadWalletArgs & { bundler: LendBundler };

// what the calls through Bundler3 need: allowances to the adapters and the
// authorization of the general adapter on the core
const readBundlerSide = async ({
  publicClient,
  deployment,
  market,
  bundler,
  account,
  blockNumber,
}: ReadBundlerSideArgs) => {
  const tokenArgs = { publicClient, account, blockNumber };
  const [
    loanToAdapter,
    sharesToAdapter,
    sharesToVaultAdapter,
    isAdapterAuthorized,
  ] = await Promise.all([
    readAllowance(
      { ...tokenArgs, token: market.loanToken },
      bundler.generalAdapter,
    ),
    readAllowance(
      { ...tokenArgs, token: market.vault },
      bundler.generalAdapter,
    ),
    readAllowance({ ...tokenArgs, token: market.vault }, bundler.vaultAdapter),
    publicClient.readContract({
      address: deployment.core,
      abi: LEND_CORE_ABI,
      functionName: 'isAuthorized',
      args: [account, bundler.generalAdapter],
      blockNumber,
    }),
  ]);
  return {
    loanToAdapter,
    sharesToAdapter,
    sharesToVaultAdapter,
    isAdapterAuthorized,
  };
};

// stETH of the wallet and the rate, for a market with wstETH collateral
const readStEthSide = async ({
  publicClient,
  bundler,
  account,
  blockNumber,
}: ReadBundlerSideArgs) => {
  const tokenArgs = {
    publicClient,
    account,
    blockNumber,
    token: bundler.stEth,
  };
  const wstEth = getContract({
    abi: LEND_WSTETH_RATE_ABI,
    address: bundler.wstEth,
    client: publicClient,
  }).read;
  const [balance, allowanceToAdapter, wstEthPerStEth, stEthPerWstEth] =
    await Promise.all([
      readBalance(tokenArgs),
      readAllowance(tokenArgs, bundler.generalAdapter),
      wstEth.getWstETHByStETH([STETH_RATE_SCALE], { blockNumber }),
      wstEth.getStETHByWstETH([STETH_RATE_SCALE], { blockNumber }),
    ]);
  const rate: StEthRate = { wstEthPerStEth, stEthPerWstEth };
  return { balance, allowanceToAdapter, rate };
};

/**
 * Balances, allowances and limits of the account for the forms of a market,
 * at the block of the market snapshot the forms show.
 */
export const readLendWallet = async (args: ReadWalletArgs) => {
  const { publicClient, deployment, market, account, blockNumber } = args;
  const { bundler } = deployment;
  const atBlock = { blockNumber };
  const tokenArgs = { publicClient, account, blockNumber };
  const loanArgs = { ...tokenArgs, token: market.loanToken };
  const collateralArgs = { ...tokenArgs, token: market.collateralToken };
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
  const hasStEthSide =
    !!bundler && isAddressEqual(market.collateralToken, bundler.wstEth);

  const [
    nativeBalance,
    loanBalance,
    collateralBalance,
    loanToVault,
    loanToCore,
    collateralToCore,
    maxWithdraw,
    maxRedeem,
    hasInstantActivation,
    bundlerSide,
    stEth,
  ] = await Promise.all([
    publicClient.getBalance({ address: account, blockNumber }),
    readBalance(loanArgs),
    readBalance(collateralArgs),
    readAllowance(loanArgs, market.vault),
    readAllowance(loanArgs, deployment.core),
    readAllowance(collateralArgs, deployment.core),
    // the vault needs the rate model for both; the balances do not
    vault.maxWithdraw([account], atBlock).catch(() => undefined),
    vault.maxRedeem([account], atBlock).catch(() => undefined),
    // without the answer the usual activation limits apply: the safe side
    controller.hasInstantActivation([account], atBlock).catch(() => false),
    bundler ? readBundlerSide({ ...args, bundler }) : undefined,
    bundler && hasStEthSide
      ? readStEthSide({ ...args, bundler }).catch(() => undefined)
      : undefined,
  ]);

  return {
    blockNumber,
    balances: {
      native: nativeBalance,
      loanToken: loanBalance,
      collateralToken: collateralBalance,
    },
    allowances: {
      loanToVault,
      loanToCore,
      collateralToCore,
    },
    // what the account can take out of the vault now, in assets and in
    // shares; undefined when the vault does not answer
    maxWithdraw,
    maxRedeem,
    hasInstantActivation,
    // undefined for a deployment without a bundler
    bundlerSide,
    // undefined when the collateral is not the wstETH of the bundler, and
    // when stETH or the rate cannot be read
    stEth,
  };
};

export type LendWalletSnapshot = Awaited<ReturnType<typeof readLendWallet>>;
