import { TOKEN_SYMBOLS } from 'consts/tokens';
import {
  buildLendRedeem,
  buildLendWithdraw,
  buildLendWithdrawNative,
  type LendBundler,
  type LendMarket,
  type LendTxPlan,
} from 'modules/lend';
import { minBN } from 'utils/bn';

import type { Address } from 'viem';
import type { LendLoanToken } from '../loan-tokens';

type WithdrawPlanArgs = {
  market: LendMarket;
  bundler: LendBundler | undefined;
  account: Address;
  token: LendLoanToken;
  /** the amount of the form, in the loan token */
  amount: bigint;
  /** the form showed the amount as the whole deposit */
  isWholeDeposit: boolean;
  /** the shares of the account now */
  shares: bigint;
  /** the shares the amount costs now; needed for a part received in native ETH */
  readSharesForAmount: () => Promise<bigint>;
};

/**
 * The plan of a withdrawal. The whole deposit leaves by shares, so no
 * remainder stays behind; a part leaves by assets. Native ETH goes through
 * the bundler, which takes the shares by an allowance.
 */
export const buildLendWithdrawPlan = async ({
  market,
  bundler,
  account,
  token,
  amount,
  isWholeDeposit,
  shares,
  readSharesForAmount,
}: WithdrawPlanArgs): Promise<LendTxPlan> => {
  if (token !== TOKEN_SYMBOLS.eth) {
    return isWholeDeposit
      ? buildLendRedeem({ market, account, shares })
      : buildLendWithdraw({ market, account, assets: amount });
  }
  if (!bundler) throw new Error('Lend: native ETH needs the bundler');
  if (isWholeDeposit) {
    return buildLendWithdrawNative({
      market,
      bundler,
      account,
      exit: { mode: 'redeem', shares },
      allowance: shares,
    });
  }
  return buildLendWithdrawNative({
    market,
    bundler,
    account,
    exit: { mode: 'withdraw', assets: amount },
    // Interest only raises the share price, so the shares the amount costs
    // now cover a later block. After a loss in the market the call reverts
    // as a whole. Never more than the account has.
    allowance: minBN(await readSharesForAmount(), shares),
  });
};
