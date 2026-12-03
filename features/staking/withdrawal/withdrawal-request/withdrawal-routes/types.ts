import type {
  AccountEnvironment,
  FormRoute,
  RouteSubmission,
  RouteSubmissionBase,
  RouteSubmitResult,
  TokenInRouteDeps,
  TokenOnChain,
  TxSubmitTools,
} from '../../../utils';

/** what the user picked: stETH or wstETH, on L1; ETH comes out */
export type WithdrawalRoutePair = {
  tokenIn: TokenOnChain;
};

/** validated form values, as a route takes them */
export type WithdrawalRouteValues = WithdrawalRoutePair & {
  amount: bigint;
};

/** what route contexts need beyond the public environment */
export type WithdrawalAccountEnvironment = AccountEnvironment & {
  /** requests one transaction may carry (Ledger clear signing takes 2) */
  maxRequestCount: number;
};

export type WithdrawalRouteDeps = TokenInRouteDeps<
  WithdrawalRoutePair,
  WithdrawalAccountEnvironment
>;

/** the ETH the requests are for (the claim can differ, e.g. bunker) */
export type WithdrawalQuote = {
  amountOut: bigint;
};

export type WithdrawalRouteSubmitTools = TxSubmitTools & {
  /** whether to approve with a transaction, read at submit */
  getIsForceAllowance: () => boolean;
  /** approve, then request, from now on: a permit could not be signed */
  switchToAllowanceFlow: () => void;
};

export type WithdrawalRouteId = 'request';

export type WithdrawalRouteUi = {
  submitLabel: string;
  /** when the approval is a transaction of its own (see getApprovalKind) */
  unlockSubmitLabel: string;
};

/** what decides how a request gets its allowance (see getApprovalKind) */
export type ApprovalWallet = {
  /** the approval joins the request in one batch */
  isAA: boolean;
  /** an EOA: it can sign a gasless permit to go with the request */
  canSignPermit: boolean;
};

/** the context facts the form shows, for the entered amount */
export type WithdrawalRouteInfo = {
  isPaused: boolean;
  isBunker: boolean;
  /** one request takes at most this much tokenIn: more is split */
  maxPerRequest: bigint;
  /** requests the amount goes as; 0 without an amount */
  requestCount: number;
  /** the allowance does not cover the amount */
  needsApproval: boolean;
  wallet: ApprovalWallet;
};

export type WithdrawalRouteSpec = {
  id: WithdrawalRouteId;
  pair: WithdrawalRoutePair;
  values: WithdrawalRouteValues;
  deps: WithdrawalRouteDeps;
  quote: WithdrawalQuote;
  tools: WithdrawalRouteSubmitTools;
  ui: WithdrawalRouteUi;
  info: WithdrawalRouteInfo;
};

/** one withdrawal flow; see FormRoute */
export type WithdrawalRoute<TContext = unknown, TRate = unknown> = FormRoute<
  WithdrawalRouteSpec,
  TContext,
  TRate
>;

export type WithdrawalRouteSubmission<TContext> = RouteSubmission<
  WithdrawalRouteSpec,
  TContext
>;

/** what a helper that needs no route context gets */
export type WithdrawalRouteSubmissionBase =
  RouteSubmissionBase<WithdrawalRouteSpec>;

export type WithdrawalRouteSubmitResult =
  RouteSubmitResult<WithdrawalRouteSpec>;
