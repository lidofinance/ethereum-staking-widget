import { useEffect } from 'react';
import { useFormContext, useFormState, useWatch } from 'react-hook-form';
import { Stack } from '@lidofinance/lido-app-ui';

import { config } from 'config';
import { useLendMarket, useLendMarketReadArgs } from 'modules/lend';
import { useDappStatus } from 'modules/web3';
import { AmountCard } from 'shared/components/amount-card';
import { FormSubmitButton } from 'shared/hook-form';
import { FormController } from 'shared/hook-form/form-controller';

import { FormTokenSelect } from '../components/form-token-select';
import { LEND_MARKET_CONTENT } from '../consts';
import { useLoanUsdAmount } from '../hooks/use-loan-usd-amount';
import { LendBorrowFormProvider } from './borrow-form-provider';
import { getBorrowForLtv } from './borrow-ltv';
import { BorrowRows } from './borrow-rows';
import { BorrowNotices } from './borrow-notices';
import { LtvSlider } from './ltv-slider';
import { useLendBorrowTokens } from './use-lend-borrow-tokens';
import { useShownBorrow } from './use-shown-borrow';

import type { LendMarketId } from '../routing/pages';
import type { LendBorrowFormValues } from './types';

type LendBorrowFormProps = {
  marketId: LendMarketId;
  /** true while a transaction of the form is in progress */
  onSubmittingChange?: (isSubmitting: boolean) => void;
  /** opens the form that supplies collateral */
  onSupplyCollateral: () => void;
};

type FieldsProps = Pick<LendBorrowFormProps, 'marketId' | 'onSupplyCollateral'>;

/** the amount with its LTV, the rows of the position and the notices */
const LendBorrowFields = ({ marketId, onSupplyCollateral }: FieldsProps) => {
  const { control, setValue } = useFormContext<LendBorrowFormValues>();
  const [amount, token] = useWatch({ control, name: ['amount', 'token'] });
  const { isSubmitting } = useFormState({ control });
  const readArgs = useLendMarketReadArgs(marketId);
  const { isWalletConnected } = useDappStatus();
  const { data: snapshot } = useLendMarket(marketId);
  const tokens = useLendBorrowTokens(marketId);
  const { preview, debt, activeCollateral, activeValue, isLoading } =
    useShownBorrow(marketId, amount);
  const { usdAmount, isLoading: isUsdLoading } = useLoanUsdAmount(
    marketId,
    amount ?? undefined,
  );

  if (!readArgs) return null;
  const { loanDecimals, collateralDecimals, lltv } = readArgs.market;
  const { limit } = preview;
  // the slider needs the figures the loan is counted from
  const sliderBase =
    limit && activeValue !== undefined && debt !== undefined
      ? { collateralValue: activeValue, debt, max: limit.max }
      : undefined;

  return (
    <>
      <AmountCard
        control={control}
        name="amount"
        label="Borrow"
        symbol={token}
        decimals={loanDecimals}
        maxAmount={isWalletConnected ? limit?.max : undefined}
        isMaxLoading={isWalletConnected && isLoading}
        amountInUsd={amount ? usdAmount : 0}
        isUsdLoading={!!amount && isUsdLoading}
        inputTestId="lend-borrow-input"
        tokenSelector={<FormTokenSelect tokens={tokens} />}
      >
        {snapshot && preview.sliderLtv !== undefined && (
          <LtvSlider
            ltv={preview.sliderLtv}
            maxLtv={snapshot.maxLtv}
            isDisabled={isSubmitting || !sliderBase?.max}
            onLtvChange={(ltvSteps) => {
              if (!sliderBase) return;
              setValue(
                'amount',
                getBorrowForLtv({
                  ...sliderBase,
                  ltvSteps,
                  decimals: loanDecimals,
                }),
                { shouldValidate: true, shouldDirty: true, shouldTouch: true },
              );
            }}
          />
        )}
        <BorrowRows
          loanSymbol={token}
          loanDecimals={loanDecimals}
          collateralSymbol={LEND_MARKET_CONTENT[marketId].collateralSymbol}
          collateralDecimals={collateralDecimals}
          borrowApy={snapshot?.rates?.borrowApy}
          activeCollateral={activeCollateral}
          debt={debt}
          lltv={lltv}
          preview={preview}
        />
      </AmountCard>
      {/* the figures move under a pending transaction: no notice about them */}
      {!isSubmitting && (
        <BorrowNotices
          preview={preview}
          token={token}
          loanDecimals={loanDecimals}
          liquidity={snapshot?.availableLiquidity}
          onSupplyCollateral={onSupplyCollateral}
        />
      )}
    </>
  );
};

const LendBorrowFormBody = ({
  marketId,
  onSubmittingChange,
  onSupplyCollateral,
}: LendBorrowFormProps) => {
  const { isSubmitting } = useFormState<LendBorrowFormValues>();
  useEffect(() => {
    onSubmittingChange?.(isSubmitting);
  }, [isSubmitting, onSubmittingChange]);

  return (
    <FormController data-testid="lend-borrow-form">
      <Stack gap={16}>
        <LendBorrowFields
          marketId={marketId}
          onSupplyCollateral={onSupplyCollateral}
        />
        <FormSubmitButton<LendBorrowFormValues>
          errorFields={['amount']}
          chainId={config.defaultChain}
          operationLabel="borrow"
          data-testid="lend-borrow-submit"
        >
          Borrow
        </FormSubmitButton>
      </Stack>
    </FormController>
  );
};

/** borrows against the matured collateral of the account */
export const LendBorrowForm = (props: LendBorrowFormProps) => (
  <LendBorrowFormProvider marketId={props.marketId}>
    <LendBorrowFormBody {...props} />
  </LendBorrowFormProvider>
);
