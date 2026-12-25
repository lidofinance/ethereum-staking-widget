import { TOKEN_SYMBOLS } from 'consts/tokens';
import {
  getCollateralWithdrawLimit,
  useLendCollateralWallet,
  useLendMarket,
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

import { isStEthCollateralToken } from '../manage-collateral/collateral-tokens';

import { getWithdrawTokenRange } from '../manage-collateral/withdraw/withdraw-amounts';
import { getWithdrawPreview } from '../manage-collateral/withdraw/withdraw-preview';
import { getLendRepayGasCost } from './repay-gas-limit';
import { getFollowedRepayMax } from './repay-max';
import { getRepayPreview } from './repay-preview';
import { useRepayCollateralTokens } from './use-repay-collateral-tokens';

import type { LendMarketId } from '../routing/pages';
import type { LendRepayFormValues } from './types';

type UseShownRepayArgs = { marketId: LendMarketId } & Pick<
  LendRepayFormValues,
  | 'token'
  | 'amount'
  | 'chosenWholeDebt'
  | 'collateralAmount'
  | 'collateralToken'
>;

/** the preview of the repay form with the figures it is made from */
export const useShownRepay = ({
  marketId,
  token,
  amount,
  chosenWholeDebt,
  collateralAmount,
  collateralToken,
}: UseShownRepayArgs) => {
  const readArgs = useLendMarketReadArgs(marketId);
  const { isWalletConnected } = useDappStatus();
  const { isAA, isLoading: isAALoading } = useAA();
  const { maxGasPrice } = useMaxGasPrice();
  const { data: snapshot } = useLendMarket(marketId);
  const { data: position, isLoading: isPositionLoading } =
    useLendPosition(marketId);
  const { data: wallet, isLoading: isWalletLoading } = useLendWallet(marketId);
  const { data: collateralWallet } = useLendCollateralWallet(marketId);
  const collateralTokens = useRepayCollateralTokens(marketId);

  const isNative = token === TOKEN_SYMBOLS.eth;
  // No debt without a wallet. With one, no figure until the position is read.
  const debt = isWalletConnected ? position?.debtAssets : 0n;
  const collateral = isWalletConnected ? position?.collateral : 0n;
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

  const repayPreview = getRepayPreview({
    amount,
    chosenWholeDebt,
    debt,
    collateralValue: isWalletConnected ? position?.totalValue : 0n,
    payable,
    lltv: readArgs?.market.lltv ?? 0n,
  });

  // the collateral is judged against the debt the repay leaves
  const debtAfter = repayPreview.debtAfter ?? debt;
  const isCollateralStEth =
    !!collateralTokens &&
    isStEthCollateralToken(collateralToken, collateralTokens);
  const stEthRate = collateralWallet?.stEth?.rate;
  const collateralLimit =
    snapshot && position && debtAfter !== undefined
      ? getCollateralWithdrawLimit(snapshot, {
          collateral: position.collateral,
          buckets: position.buckets,
          debt: debtAfter,
        })
      : undefined;
  const collateralPreview = readArgs
    ? getWithdrawPreview({
        amount: collateralAmount,
        isStEth: isCollateralStEth,
        stEthRate,
        collateral,
        debt: debtAfter,
        buckets: position?.buckets,
        limit: collateralLimit,
        price: snapshot?.price,
        market: readArgs.market,
        minActivation: snapshot?.activation.minActivationAmount,
      })
    : undefined;

  return {
    preview: repayPreview,
    /** of the collateral field, against the debt the repay leaves */
    collateralPreview,
    collateralLimit,
    /** the collateral limit in the token of the field; undefined when not known */
    collateralRange:
      collateralLimit &&
      getWithdrawTokenRange({
        isStEth: isCollateralStEth,
        stEthRate,
        limit: collateralLimit,
      }),
    isCollateralStEth,
    stEthRate,
    /** the repay of the form is over the debt or over what the wallet has */
    isRepayOutOfReach: !!amount && repayPreview.debtAfter === undefined,
    debt,
    debtAfter,
    collateral,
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
