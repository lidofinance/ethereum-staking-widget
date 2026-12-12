import type {
  WalletEnvironment,
  FormRoute,
  RouteSubmissionBase,
  RouteSubmitResult,
  TokenInWalletDeps,
  TxSubmitToolsWithL2,
} from '../../utils';
import type { TokenOnChain } from 'utils/token-on-chain';

/** what the user picked: the route is chosen by it alone */
export type StakeRoutePair = {
  tokenIn: TokenOnChain;
  tokenOut: TokenOnChain;
};

/** validated form values, as a route takes them */
export type StakeRouteValues = StakeRoutePair & {
  amount: bigint;
  referral: string | null;
};

/** per-chain fast stake state from the remote config and the wallet */
export type L2StakeState = {
  /** why staking is off on the chain; null when it is on */
  unavailableReason: string | null;
  /** below it a pool shortfall is temporary (refill ~1h); undefined if unset */
  liquidityTargetEth?: bigint;
};

/** what public reads need beyond the clients: remote config */
export type StakePublicEnvironment = {
  getL2StakeState: (chainId: number) => L2StakeState;
};

export type StakeWalletDeps = TokenInWalletDeps<
  StakeRoutePair,
  WalletEnvironment & StakePublicEnvironment
>;

/** what a route promises for the entered amount */
export type StakeQuote = {
  amountOut: bigint;
};

export type StakeRouteSubmitTools = TxSubmitToolsWithL2;

export type StakeRouteId = 'stake' | 'wrap-eth' | 'fast-stake';

export type StakeRouteUi = {
  submitLabel: string;
};

/** plain facts of the picked route for the UI */
export type StakeRouteInfo = {
  /** wstETH a pool route can still pay out */
  availableLiquidity?: bigint;
  /** over the pool's liquidity but within its target: it refills in ~1h */
  isPoolRefilling?: boolean;
  /** over the pool's liquidity and its target, within the balance: demand
   * the pool cannot serve, tracked */
  wantsMoreLiquidity?: boolean;
};

export type StakeRouteSpec = {
  id: StakeRouteId;
  pair: StakeRoutePair;
  values: StakeRouteValues;
  walletDeps: StakeWalletDeps;
  quote: StakeQuote;
  tools: StakeRouteSubmitTools;
  ui: StakeRouteUi;
  info: StakeRouteInfo;
  publicEnvironment: StakePublicEnvironment;
};

/** one stake flow; see FormRoute */
export type StakeRoute<
  TContext = unknown,
  TRate = unknown,
  TStatus = unknown,
> = FormRoute<StakeRouteSpec, TContext, TRate, TStatus>;

/** what a submit that needs no route context gets */
export type StakeRouteSubmissionBase = RouteSubmissionBase<StakeRouteSpec>;

export type StakeRouteSubmitResult = RouteSubmitResult<StakeRouteSpec>;
