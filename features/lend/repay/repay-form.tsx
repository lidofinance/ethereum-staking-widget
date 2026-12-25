import { useEffect } from 'react';
import { useFormContext, useFormState, useWatch } from 'react-hook-form';
import { Stack } from '@lidofinance/lido-app-ui';

import { config } from 'config';
import { useLendMarket, useLendMarketReadArgs } from 'modules/lend';
import { useDappStatus } from 'modules/web3';
import { AmountCard } from 'shared/components/amount-card';
import { FormSubmitButton } from 'shared/hook-form';
import { FormController } from 'shared/hook-form/form-controller';

import { useLendBorrowTokens } from '../borrow/use-lend-borrow-tokens';
import { FormTokenSelect } from '../components/form-token-select';
import { LEND_MARKET_CONTENT } from '../consts';
import { useLoanUsdAmount } from '../hooks/use-loan-usd-amount';
import { REPAY_ACTION_TEXTS, getRepayAction } from './repay-action';
import { RepayCollateralCard } from './repay-collateral-card';
import { LendRepayFormProvider } from './repay-form-provider';
import { RepayRows } from './repay-rows';
import { useRepayCollateralTokens } from './use-repay-collateral-tokens';
import { useShownRepay } from './use-shown-repay';

import type { LendMarketId } from '../routing/pages';
import type { LendRepayFormValues } from './types';

type LendRepayFormProps = {
  marketId: LendMarketId;
  /** true while a transaction of the form is in progress */
  onSubmittingChange?: (isSubmitting: boolean) => void;
};

type MarketIdProps = Pick<LendRepayFormProps, 'marketId'>;

const FORM_FIELDS = [
  'amount',
  'token',
  'chosenWholeDebt',
  'collateralAmount',
  'collateralToken',
] as const;

/** the repay, the collateral to take after it, and the position after both */
const LendRepayFields = ({ marketId }: MarketIdProps) => {
  const { control } = useFormContext<LendRepayFormValues>();
  const [amount, token, chosenWholeDebt, collateralAmount, collateralToken] =
    useWatch({ control, name: FORM_FIELDS });
  const readArgs = useLendMarketReadArgs(marketId);
  const { isWalletConnected } = useDappStatus();
  const { data: snapshot } = useLendMarket(marketId);
  const tokens = useLendBorrowTokens(marketId);
  const collateralTokens = useRepayCollateralTokens(marketId);
  const shown = useShownRepay({
    marketId,
    token,
    amount,
    chosenWholeDebt,
    collateralAmount,
    collateralToken,
  });
  const { preview, collateralPreview } = shown;
  const { usdAmount, isLoading: isUsdLoading } = useLoanUsdAmount(
    marketId,
    amount ?? undefined,
  );

  if (!readArgs) return null;
  const { market } = readArgs;
  const collateralAfter = collateralPreview?.collateralAfter;
  // with a collateral change the LTV is of the debt and the collateral left
  const after = collateralAfter === undefined ? preview : collateralPreview;
  const rows = (
    <RepayRows
      loanSymbol={token}
      loanDecimals={market.loanDecimals}
      collateralSymbol={LEND_MARKET_CONTENT[marketId].collateralSymbol}
      collateralDecimals={market.collateralDecimals}
      borrowApy={snapshot?.rates?.borrowApy}
      collateral={{ now: shown.collateral, after: collateralAfter }}
      debt={{ now: shown.debt, after: preview.debtAfter }}
      ltv={{ now: preview.ltvNow, after: after?.ltvAfter }}
      healthLevel={{
        now: preview.healthLevelNow,
        after: after?.healthLevelAfter,
      }}
      lltv={market.lltv}
    />
  );

  return (
    <>
      <AmountCard
        control={control}
        name="amount"
        label="Repay loan"
        symbol={token}
        decimals={market.loanDecimals}
        maxAmount={isWalletConnected ? shown.maxAmount : undefined}
        isMaxLoading={isWalletConnected && shown.isLoading}
        amountInUsd={amount ? usdAmount : 0}
        isUsdLoading={!!amount && isUsdLoading}
        inputTestId="lend-repay-input"
        tokenSelector={<FormTokenSelect tokens={tokens} />}
      >
        {!collateralTokens && rows}
      </AmountCard>
      {collateralTokens && (
        <RepayCollateralCard
          marketId={marketId}
          market={market}
          tokens={collateralTokens}
          shown={shown}
        >
          {rows}
        </RepayCollateralCard>
      )}
    </>
  );
};

const LendRepayFormBody = ({
  marketId,
  onSubmittingChange,
}: LendRepayFormProps) => {
  const { control } = useFormContext<LendRepayFormValues>();
  const [amount, collateralAmount] = useWatch({
    control,
    name: ['amount', 'collateralAmount'],
  });
  const { isSubmitting } = useFormState<LendRepayFormValues>();
  useEffect(() => {
    onSubmittingChange?.(isSubmitting);
  }, [isSubmitting, onSubmittingChange]);
  // the button names what the transaction does
  const texts =
    REPAY_ACTION_TEXTS[getRepayAction({ amount, collateralAmount })];

  return (
    <FormController data-testid="lend-repay-form">
      <Stack gap={16}>
        <LendRepayFields marketId={marketId} />
        <FormSubmitButton<LendRepayFormValues>
          errorFields={['amount', 'collateralAmount']}
          chainId={config.defaultChain}
          operationLabel={texts.operation}
          data-testid="lend-repay-submit"
        >
          {texts.button}
        </FormSubmitButton>
      </Stack>
    </FormController>
  );
};

/** repays the loan of the borrower, and takes collateral out after it */
export const LendRepayForm = (props: LendRepayFormProps) => (
  <LendRepayFormProvider marketId={props.marketId}>
    <LendRepayFormBody {...props} />
  </LendRepayFormProvider>
);
