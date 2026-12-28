import {
  buildLendRepay,
  buildLendRepayWithdrawBundle,
  type LendBundler,
  type LendMarket,
  type LendTxPlan,
} from 'modules/lend';

import type { Address } from 'viem';
import type { RepayToSend } from './repay-rules';

type RepayPlanArgs = {
  core: Address;
  market: LendMarket;
  /** needed for native ETH only */
  bundler: LendBundler | undefined;
  account: Address;
  /** the repay is funded with native ETH, which the bundler wraps */
  isNative: boolean;
  repay: RepayToSend;
};

/**
 * The transaction of a repay. The loan token goes straight to the core.
 * Native ETH goes through the bundler, which wraps it, repays and sends
 * back what the repay did not use.
 */
export const buildLendRepayPlan = ({
  core,
  market,
  bundler,
  account,
  isNative,
  repay: { amount, budget },
}: RepayPlanArgs): LendTxPlan => {
  if (!isNative)
    return buildLendRepay({
      core,
      market,
      account,
      amount:
        amount.kind === 'all'
          ? { kind: 'shares', shares: amount.shares }
          : amount,
      approveAmount: budget,
    });
  if (!bundler) throw new Error('Lend: native ETH needs the bundler');
  return buildLendRepayWithdrawBundle({
    core,
    market,
    bundler,
    account,
    repay: {
      amount: amount.kind === 'all' ? { kind: 'all' } : amount,
      budget,
      isNative: true,
    },
  });
};
