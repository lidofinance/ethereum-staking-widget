import type { ReactNode } from 'react';
import { useFormContext, useFormState, useWatch } from 'react-hook-form';
import { MessageBox } from '@lidofinance/lido-app-ui';

import {
  collateralValueInLoan,
  useLendMarket,
  type LendMarket,
} from 'modules/lend';
import { useDappStatus } from 'modules/web3';
import { AmountCard } from 'shared/components/amount-card';

import { FormTokenSelect } from '../components/form-token-select';
import { useLoanUsdAmount } from '../hooks/use-loan-usd-amount';
import {
  STETH_UNWRAP_NOTICE,
  listLendCollateralTokens,
  type LendCollateralTokens,
} from '../manage-collateral/collateral-tokens';
import { AvailableToWithdraw } from '../manage-collateral/withdraw/available-to-withdraw';
import { CollateralBreakdown } from '../manage-collateral/withdraw/collateral-breakdown';
import { WithdrawLockedNotice } from '../manage-collateral/withdraw/withdraw-locked-notice';

import type { LendMarketId } from '../routing/pages';
import type { LendRepayFormValues } from './types';
import type { useShownRepay } from './use-shown-repay';

type RepayCollateralCardProps = {
  marketId: LendMarketId;
  market: LendMarket;
  tokens: LendCollateralTokens;
  shown: ReturnType<typeof useShownRepay>;
  /** the rows of the position, under the slider */
  children: ReactNode;
};

/** the collateral to take after the repay, within what the debt left allows */
export const RepayCollateralCard = ({
  marketId,
  market: { collateralDecimals },
  tokens,
  shown,
  children,
}: RepayCollateralCardProps) => {
  const { control, setValue } = useFormContext<LendRepayFormValues>();
  const [collateralAmount, collateralToken] = useWatch({
    control,
    name: ['collateralAmount', 'collateralToken'],
  });
  const { isSubmitting } = useFormState({ control });
  const { isWalletConnected } = useDappStatus();
  const { data: snapshot } = useLendMarket(marketId);
  const { collateralPreview, collateralRange } = shown;

  // the USD value of the amount, by the oracle price of the market
  const typedValue =
    snapshot?.price && collateralPreview?.typedCollateral !== undefined
      ? collateralValueInLoan(collateralPreview.typedCollateral, snapshot.price)
      : undefined;
  const { usdAmount, isLoading: isUsdLoading } = useLoanUsdAmount(
    marketId,
    typedValue,
  );
  // the debt needs a repay, which this form takes; the other reasons do not pass with one
  const lockReason = collateralPreview?.lockReason;
  const shownLockReason = lockReason === 'debt' ? undefined : lockReason;

  return (
    <>
      <AmountCard
        control={control}
        name="collateralAmount"
        label="Withdraw collateral"
        symbol={collateralToken}
        decimals={collateralDecimals}
        maxAmount={isWalletConnected ? collateralRange?.max : undefined}
        isMaxLoading={isWalletConnected && shown.isLoading}
        amountInUsd={collateralAmount ? usdAmount : 0}
        isUsdLoading={!!collateralAmount && isUsdLoading}
        inputTestId="lend-repay-collateral-input"
        tokenSelector={
          <FormTokenSelect
            tokens={listLendCollateralTokens(tokens)}
            field="collateralToken"
          />
        }
      >
        {collateralRange && !lockReason && (
          <AvailableToWithdraw
            range={collateralRange}
            amount={collateralAmount}
            symbol={collateralToken}
            decimals={collateralDecimals}
            hasError={!!collateralPreview?.isOutOfRange}
            isDisabled={isSubmitting}
            tooltip={
              <CollateralBreakdown
                breakdown={collateralPreview?.breakdown}
                symbol={collateralToken}
                decimals={collateralDecimals}
                activeFloor={collateralPreview?.activeFloor}
                hasDebt={!!shown.debtAfter}
              />
            }
            onAmountChange={(sliderAmount) =>
              setValue('collateralAmount', sliderAmount, {
                shouldValidate: true,
                shouldDirty: true,
                shouldTouch: true,
              })
            }
          />
        )}
        {children}
      </AmountCard>
      {shownLockReason && <WithdrawLockedNotice reason={shownLockReason} />}
      {shown.isCollateralStEth && !!collateralAmount && (
        <MessageBox>{STETH_UNWRAP_NOTICE}</MessageBox>
      )}
    </>
  );
};
