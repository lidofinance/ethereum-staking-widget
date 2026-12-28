import type {
  WalletEnvironment,
  FormRoute,
  RouteSubmissionBase,
  RouteSubmitResult,
  TokenInWalletDeps,
  TxSubmitToolsWithL2,
} from '../../utils';
import type { TokenOnChain } from 'utils/token-on-chain';

/** what comes out follows from tokenIn (getWrapTokenOut): it picks the route */
export type WrapRoutePair = {
  tokenIn: TokenOnChain;
};

/** validated form values, as a route takes them */
export type WrapRouteValues = WrapRoutePair & {
  amount: bigint;
  referral: string | null;
};

/** what the routes read before connecting */
export type WrapPublicEnvironment = {
  isLedgerLiveL2Blocked: boolean;
};

export type WrapWalletDeps = TokenInWalletDeps<
  WrapRoutePair,
  WalletEnvironment
>;

/** what a route promises for the entered amount */
export type WrapQuote = {
  amountOut: bigint;
  /** the stETH side of the conversion: what the amount is worth in ETH */
  stethAmount: bigint;
};

export type WrapRouteSubmitTools = TxSubmitToolsWithL2;

export type WrapRouteId =
  'l1-wrap-steth' | 'l1-wrap-eth' | 'l1-unwrap' | 'l2-wrap' | 'l2-unwrap';

export type WrapRouteUi = {
  submitLabel: string;
};

/** the context facts the form shows */
export type WrapRouteInfo = {
  /** the user's balance of what comes out */
  balanceOut: bigint;
};

export type WrapRouteSpec = {
  id: WrapRouteId;
  pair: WrapRoutePair;
  values: WrapRouteValues;
  walletDeps: WrapWalletDeps;
  quote: WrapQuote;
  tools: WrapRouteSubmitTools;
  ui: WrapRouteUi;
  info: WrapRouteInfo;
  publicEnvironment: WrapPublicEnvironment;
};

/** one wrap flow; see FormRoute */
export type WrapRoute<TContext = unknown, TRate = unknown> = FormRoute<
  WrapRouteSpec,
  TContext,
  TRate
>;

/** what a submit that needs no route context gets */
export type WrapRouteSubmissionBase = RouteSubmissionBase<WrapRouteSpec>;

export type WrapRouteSubmitResult = RouteSubmitResult<WrapRouteSpec>;
