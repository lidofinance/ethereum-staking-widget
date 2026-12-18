import {
  isAddress,
  isAddressEqual,
  maxUint256,
  zeroAddress,
  type Address,
} from 'viem';

import {
  resolveLendDeployment,
  type LendDeployment,
  type LendMarket,
} from './deployments';
import type { VerifiedMarket } from './verify-market';

type AssetRoute = 'loan' | 'collateral' | 'native' | 'stETH';
type Leg = {
  route: AssetRoute;
  token: Address;
  receiver: Address;
  assets: bigint;
  shares: bigint;
};

export const lendAssetRoutes = (
  market: LendMarket,
  { bundler }: LendDeployment,
) => ({
  loan: market.loanToken,
  collateral: market.collateralToken,
  native: isAddressEqual(market.loanToken, bundler.weth)
    ? bundler.weth
    : undefined,
  stETH: isAddressEqual(market.collateralToken, bundler.wstEth)
    ? bundler.stEth
    : undefined,
});

type Intent = {
  core: Address;
  account: Address;
  legs: readonly Leg[];
};

export const validateLendIntent = (
  { chainId, deployment, market }: VerifiedMarket,
  { core, account, legs }: Intent,
) => {
  const config = resolveLendDeployment(chainId, deployment);
  if (
    !config?.markets.includes(market) ||
    !isAddress(core) ||
    !isAddressEqual(core, config.core)
  )
    return 'market';
  if (!isAddress(account) || account === zeroAddress) return 'account';
  if (legs.length === 0) return 'empty';
  const routes = lendAssetRoutes(market, config);
  for (const { route, receiver, token, assets, shares } of legs) {
    if (!isAddress(receiver) || !isAddressEqual(account, receiver))
      return 'receiver';
    const expected = Object.hasOwn(routes, route) && routes[route];
    if (!expected || !isAddress(token) || !isAddressEqual(token, expected))
      return 'asset';
    if (
      typeof assets !== 'bigint' ||
      typeof shares !== 'bigint' ||
      assets < 0n ||
      shares < 0n ||
      assets > maxUint256 ||
      shares > maxUint256 ||
      (assets === 0n) === (shares === 0n)
    )
      return 'amount';
  }
};

export const buildLendIntent = (verified: VerifiedMarket, intent: Intent) => {
  const reason = validateLendIntent(verified, intent);
  if (reason) throw new Error(`Invalid Lend intent: ${reason}`);
  const { chainId, deployment, market } = verified;
  return {
    chainId,
    deployment,
    marketId: market.marketId,
    core: intent.core,
    account: intent.account,
    legs: intent.legs.map(({ route, token, receiver, assets, shares }) => ({
      route,
      token,
      receiver,
      assets,
      shares,
    })),
  };
};
