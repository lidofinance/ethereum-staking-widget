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
import { LendRepayFormProvider } from './repay-form-provider';
import { RepayRows } from './repay-rows';
import { useShownRepay } from './use-shown-repay';

import type { LendMarketId } from '../routing/pages';
import type { LendRepayFormValues } from './types';

type LendRepayFormProps = {
  marketId: LendMarketId;
  /** true while a transaction of the form is in progress */
  onSubmittingChange?: (isSubmitting: boolean) => void;
};

type MarketIdProps = Pick<LendRepayFormProps, 'marketId'>;

/** the amount with the rows of the position after the repay */
const LendRepayFields = ({ marketId }: MarketIdProps) => {
  const { control } = useFormContext<LendRepayFormValues>();
  const [amount, token, chosenWholeDebt] = useWatch({
    control,
    name: ['amount', 'token', 'chosenWholeDebt'],
  });
  const readArgs = useLendMarketReadArgs(marketId);
  const { isWalletConnected } = useDappStatus();
  const { data: snapshot } = useLendMarket(marketId);
  const tokens = useLendBorrowTokens(marketId);
  const { preview, debt, collateral, maxAmount, isLoading } = useShownRepay({
    marketId,
    token,
    amount,
    chosenWholeDebt,
  });
  const { usdAmount, isLoading: isUsdLoading } = useLoanUsdAmount(
    marketId,
    amount ?? undefined,
  );

  if (!readArgs) return null;
  const { loanDecimals, collateralDecimals, lltv } = readArgs.market;

  return (
    <AmountCard
      control={control}
      name="amount"
      label="Repay loan"
      symbol={token}
      decimals={loanDecimals}
      maxAmount={isWalletConnected ? maxAmount : undefined}
      isMaxLoading={isWalletConnected && isLoading}
      amountInUsd={amount ? usdAmount : 0}
      isUsdLoading={!!amount && isUsdLoading}
      inputTestId="lend-repay-input"
      tokenSelector={<FormTokenSelect tokens={tokens} />}
    >
      <RepayRows
        loanSymbol={token}
        loanDecimals={loanDecimals}
        collateralSymbol={LEND_MARKET_CONTENT[marketId].collateralSymbol}
        collateralDecimals={collateralDecimals}
        borrowApy={snapshot?.rates?.borrowApy}
        collateral={collateral}
        debt={debt}
        lltv={lltv}
        preview={preview}
      />
    </AmountCard>
  );
};

const LendRepayFormBody = ({
  marketId,
  onSubmittingChange,
}: LendRepayFormProps) => {
  const { isSubmitting } = useFormState<LendRepayFormValues>();
  useEffect(() => {
    onSubmittingChange?.(isSubmitting);
  }, [isSubmitting, onSubmittingChange]);

  return (
    <FormController data-testid="lend-repay-form">
      <Stack gap={16}>
        <LendRepayFields marketId={marketId} />
        <FormSubmitButton<LendRepayFormValues>
          errorFields={['amount']}
          chainId={config.defaultChain}
          operationLabel="repay"
          data-testid="lend-repay-submit"
        >
          Repay
        </FormSubmitButton>
      </Stack>
    </FormController>
  );
};

/** repays the loan of the borrower */
export const LendRepayForm = (props: LendRepayFormProps) => (
  <LendRepayFormProvider marketId={props.marketId}>
    <LendRepayFormBody {...props} />
  </LendRepayFormProvider>
);
