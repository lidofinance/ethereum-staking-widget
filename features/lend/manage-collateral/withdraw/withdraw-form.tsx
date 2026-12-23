import { useEffect } from 'react';
import { useFormContext, useFormState, useWatch } from 'react-hook-form';
import { MessageBox, Stack } from '@lidofinance/lido-app-ui';

import { config } from 'config';
import { collateralValueInLoan, useLendMarketReadArgs } from 'modules/lend';
import { useDappStatus } from 'modules/web3';
import { AmountCard } from 'shared/components/amount-card';
import { FormSubmitButton } from 'shared/hook-form';
import { FormController } from 'shared/hook-form/form-controller';

import { FormTokenSelect } from '../../components/form-token-select';
import { LEND_MARKET_CONTENT } from '../../consts';
import { useLoanUsdAmount } from '../../hooks/use-loan-usd-amount';
import {
  isStEthCollateralToken,
  listLendCollateralTokens,
} from '../collateral-tokens';
import { useLendCollateralTokens } from '../use-lend-collateral-tokens';
import { AvailableToWithdraw } from './available-to-withdraw';
import { CollateralBreakdown } from './collateral-breakdown';
import { useWithdrawPreview } from './use-withdraw-preview';
import { LendWithdrawCollateralFormProvider } from './withdraw-form-provider';
import { WithdrawLockedNotice } from './withdraw-locked-notice';
import { WithdrawRows } from './withdraw-rows';

import type { LendMarketId } from '../../routing/pages';
import type { LendWithdrawCollateralFormValues } from './types';

type LendWithdrawCollateralFormProps = {
  marketId: LendMarketId;
  /** true while a transaction of the form is in progress */
  onSubmittingChange?: (isSubmitting: boolean) => void;
};

type MarketIdProps = Pick<LendWithdrawCollateralFormProps, 'marketId'>;

/** the amount with its limit, the rows of the position and the notices */
const LendWithdrawCollateralFields = ({ marketId }: MarketIdProps) => {
  const { control, setValue } =
    useFormContext<LendWithdrawCollateralFormValues>();
  const [amount, token] = useWatch({ control, name: ['amount', 'token'] });
  const { isSubmitting } = useFormState({ control });
  const tokens = useLendCollateralTokens(marketId);
  const readArgs = useLendMarketReadArgs(marketId);
  const { isWalletConnected } = useDappStatus();
  const { preview, collateral, debt, price, range, isRangeLoading } =
    useWithdrawPreview({ marketId, amount, token });

  // the USD value of the typed amount, by the oracle price of the market
  const typedValue =
    price && preview?.typedCollateral !== undefined
      ? collateralValueInLoan(preview.typedCollateral, price)
      : undefined;
  const { usdAmount, isLoading: isUsdLoading } = useLoanUsdAmount(
    marketId,
    typedValue,
  );

  if (!readArgs || !tokens || !preview) return null;
  const { collateralDecimals, loanDecimals, lltv } = readArgs.market;
  const { lockReason } = preview;

  return (
    <>
      <AmountCard
        control={control}
        name="amount"
        label="Withdraw collateral"
        symbol={token}
        decimals={collateralDecimals}
        maxAmount={isWalletConnected ? range?.max : undefined}
        isMaxLoading={isWalletConnected && isRangeLoading}
        amountInUsd={amount ? usdAmount : 0}
        isUsdLoading={!!amount && isUsdLoading}
        inputTestId="lend-withdraw-collateral-input"
        tokenSelector={
          <FormTokenSelect tokens={listLendCollateralTokens(tokens)} />
        }
      >
        {range && !lockReason && (
          <AvailableToWithdraw
            range={range}
            amount={amount}
            symbol={token}
            decimals={collateralDecimals}
            hasError={preview.isOutOfRange}
            isDisabled={isSubmitting}
            tooltip={
              <CollateralBreakdown
                breakdown={preview.breakdown}
                symbol={token}
                decimals={collateralDecimals}
                activeFloor={preview.activeFloor}
                hasDebt={!!debt}
              />
            }
            onAmountChange={(sliderAmount) =>
              setValue('amount', sliderAmount, {
                shouldValidate: true,
                shouldDirty: true,
                shouldTouch: true,
              })
            }
          />
        )}
        <WithdrawRows
          collateralSymbol={tokens.collateral}
          collateralDecimals={collateralDecimals}
          loanSymbol={LEND_MARKET_CONTENT[marketId].marketLoanSymbol}
          loanDecimals={loanDecimals}
          collateral={collateral}
          debt={debt}
          lltv={lltv}
          preview={preview}
        />
      </AmountCard>
      {lockReason && <WithdrawLockedNotice reason={lockReason} />}
      {isStEthCollateralToken(token, tokens) && (
        <MessageBox>
          You receive stETH: the wstETH is unwrapped for you as part of this
          transaction.
        </MessageBox>
      )}
    </>
  );
};

const LendWithdrawCollateralFormBody = ({
  marketId,
  onSubmittingChange,
}: LendWithdrawCollateralFormProps) => {
  const { isSubmitting } = useFormState<LendWithdrawCollateralFormValues>();
  useEffect(() => {
    onSubmittingChange?.(isSubmitting);
  }, [isSubmitting, onSubmittingChange]);

  return (
    <FormController data-testid="lend-withdraw-collateral-form">
      <Stack gap={16}>
        <LendWithdrawCollateralFields marketId={marketId} />
        <FormSubmitButton<LendWithdrawCollateralFormValues>
          errorFields={['amount']}
          chainId={config.defaultChain}
          operationLabel="withdraw collateral"
          data-testid="lend-withdraw-collateral-submit"
        >
          Withdraw collateral
        </FormSubmitButton>
      </Stack>
    </FormController>
  );
};

/** withdraws collateral from the position of the borrower */
export const LendWithdrawCollateralForm = (
  props: LendWithdrawCollateralFormProps,
) => (
  <LendWithdrawCollateralFormProvider marketId={props.marketId}>
    <LendWithdrawCollateralFormBody {...props} />
  </LendWithdrawCollateralFormProvider>
);
