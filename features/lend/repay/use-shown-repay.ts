import { TOKEN_SYMBOLS } from 'consts/tokens';
import {
  useLendMarketReadArgs,
  useLendPosition,
  useLendWallet,
} from 'modules/lend';
import {
  BALANCE_PADDING,
  useAA,
  useDappStatus,
  useMaxGasPrice,
} from 'modules/web3';
import { useTokenMaxAmount } from 'shared/hooks/use-token-max-amount';

import { getLendRepayGasCost } from './repay-gas-limit';
import { getFollowedRepayMax } from './repay-max';
import { getRepayPreview } from './repay-preview';

import type { LendLoanToken } from '../manage-position/loan-tokens';
import type { LendMarketId } from '../routing/pages';

type UseShownRepayArgs = {
  marketId: LendMarketId;
  token: LendLoanToken;
  amount: bigint | null;
  /** the debt the user chose to repay whole; none for a part of the debt */
  chosenWholeDebt: bigint | null;
};

/** the preview of the repay form with the figures it is made from */
export const useShownRepay = ({
  marketId,
  token,
  amount,
  chosenWholeDebt,
}: UseShownRepayArgs) => {
  const readArgs = useLendMarketReadArgs(marketId);
  const { isWalletConnected } = useDappStatus();
  const { isAA, isLoading: isAALoading } = useAA();
  const { maxGasPrice } = useMaxGasPrice();
  const { data: position, isLoading: isPositionLoading } =
    useLendPosition(marketId);
  const { data: wallet, isLoading: isWalletLoading } = useLendWallet(marketId);

  const isNative = token === TOKEN_SYMBOLS.eth;
  // No debt without a wallet. With one, no figure until the position is read.
  const debt = isWalletConnected ? position?.debtAssets : 0n;
  const balance = isNative
    ? wallet?.balances.native
    : wallet?.balances.loanToken;
  // native ETH keeps the gas in the wallet, unless the gas is sponsored
  const gasReserve =
    isNative && !isAA ? getLendRepayGasCost(token, maxGasPrice) : 0n;
  const payable =
    balance === undefined
      ? undefined
      : balance > (gasReserve ?? 0n)
        ? balance - (gasReserve ?? 0n)
        : 0n;

  // Max is the whole debt, or what the wallet has when that is less. Native
  // ETH also keeps a padding over the gas cost.
  const maxAmount = useTokenMaxAmount({
    balance,
    limit: debt,
    gasCost: gasReserve,
    padding: BALANCE_PADDING,
    isPadded: isNative && !isAA,
    isLoading: isNative && isAALoading,
  });

  return {
    preview: getRepayPreview({
      amount,
      chosenWholeDebt,
      debt,
      collateralValue: isWalletConnected ? position?.totalValue : 0n,
      payable,
      lltv: readArgs?.market.lltv ?? 0n,
    }),
    debt,
    collateral: isWalletConnected ? position?.collateral : 0n,
    /** what the wallet can spend on the repay; undefined when it is not read */
    payable,
    /** the ETH kept for the gas; 0 for a token; undefined until it is priced */
    gasReserve,
    maxAmount,
    /** the whole debt when it is the maximum; none when the wallet sets it */
    followedMax: getFollowedRepayMax(maxAmount, debt),
    loanDecimals: readArgs?.market.loanDecimals ?? 18,
    isLoading: isPositionLoading || isWalletLoading,
  };
};
