import { useEffect } from 'react';
import { useFormContext, useFormState, useWatch } from 'react-hook-form';
import { MessageBox, Stack } from '@lidofinance/lido-app-ui';

import { config } from 'config';
import { TOKEN_SYMBOLS } from 'consts/tokens';
import { useLendMarket, useLendMarketReadArgs } from 'modules/lend';
import { useDappStatus } from 'modules/web3';
import { AmountCard } from 'shared/components/amount-card';
import { FormSubmitButton } from 'shared/hook-form';
import { FormController } from 'shared/hook-form/form-controller';
import { FormatToken } from 'shared/formatters';

import { FormTokenSelect } from '../../components/form-token-select';
import { useLoanUsdAmount } from '../../hooks/use-loan-usd-amount';
import { LEND_DATA_UNAVAILABLE } from '../../utils/format';
import { DepositBalanceRow } from '../deposit-balance-row';
import { useLendLoanTokens } from '../use-lend-loan-tokens';
import { useShownWithdrawLimit } from './use-shown-withdraw-limit';
import { LendWithdrawFormProvider } from './withdraw-form-provider';

import type { LendMarketId } from '../../routing/pages';
import type { LendWithdrawFormValues } from './types';

type LendWithdrawFormProps = {
  marketId: LendMarketId;
  /** true while a transaction of the form is in progress */
  onSubmittingChange?: (isSubmitting: boolean) => void;
};

type MarketIdProps = Pick<LendWithdrawFormProps, 'marketId'>;

const WithdrawNotices = ({ marketId }: MarketIdProps) => {
  const token = useWatch<LendWithdrawFormValues, 'token'>({ name: 'token' });
  const { data: snapshot } = useLendMarket(marketId);
  const { maxAssets, isLimited } = useShownWithdrawLimit(marketId);
  if (!snapshot || snapshot.isPaused) return null;

  const { market, isFrozen, hasBadDebt } = snapshot;
  const withdrawableNow = (
    <FormatToken
      fallback={LEND_DATA_UNAVAILABLE}
      amount={maxAssets}
      symbol={token}
      decimals={market.loanDecimals}
    />
  );

  return (
    <>
      {isFrozen && <MessageBox variant="warning">Market frozen</MessageBox>}
      {hasBadDebt ? (
        <MessageBox variant="warning" data-testid="lend-bad-debt-notice">
          This market has bad debt. A borrower’s debt is currently higher than
          their collateral. Your position may lose value if this debt is written
          off. While this lasts, fallback exit is unavailable, and you can
          withdraw up to {withdrawableNow}.
        </MessageBox>
      ) : (
        isLimited && (
          <MessageBox variant="warning" data-testid="lend-liquidity-notice">
            Limited by the market’s available liquidity. You can withdraw up to{' '}
            {withdrawableNow} now.
          </MessageBox>
        )
      )}
      {token === TOKEN_SYMBOLS.eth && (
        <MessageBox>
          You receive native ETH — the WETH is unwrapped for you as part of this
          transaction.
        </MessageBox>
      )}
    </>
  );
};

/** the deposit of the lender before and after the amount */
const WithdrawRows = ({ marketId }: MarketIdProps) => {
  const [amount, token] = useWatch<LendWithdrawFormValues, ['amount', 'token']>(
    { name: ['amount', 'token'] },
  );
  const readArgs = useLendMarketReadArgs(marketId);
  const { limits } = useShownWithdrawLimit(marketId);
  const { isDappActive } = useDappStatus();

  // No deposit without a wallet. With one, no figure until the position is read.
  const depositNow = isDappActive ? limits.supplyAssets : 0n;
  const depositAfter =
    amount && depositNow !== undefined && amount <= depositNow
      ? depositNow - amount
      : undefined;

  return (
    <DepositBalanceRow
      token={token}
      depositNow={depositNow}
      depositAfter={depositAfter}
      decimals={readArgs?.market.loanDecimals}
      testId="lend-withdraw-balance"
    />
  );
};

/** the amount and the token of the payout, with the rows under the input */
const LendWithdrawInput = ({ marketId }: MarketIdProps) => {
  const { control } = useFormContext<LendWithdrawFormValues>();
  const [amount, token] = useWatch({ control, name: ['amount', 'token'] });
  const tokens = useLendLoanTokens(marketId);
  const readArgs = useLendMarketReadArgs(marketId);
  const { isWalletConnected } = useDappStatus();
  const { maxAssets, isLoading } = useShownWithdrawLimit(marketId);
  const { usdAmount, isLoading: isUsdLoading } = useLoanUsdAmount(
    marketId,
    amount ?? undefined,
  );

  return (
    <AmountCard
      control={control}
      name="amount"
      label="Withdraw"
      symbol={token}
      decimals={readArgs?.market.loanDecimals}
      maxAmount={isWalletConnected ? maxAssets : undefined}
      isMaxLoading={isWalletConnected && isLoading}
      amountInUsd={amount ? usdAmount : 0}
      isUsdLoading={!!amount && isUsdLoading}
      inputTestId="lend-withdraw-input"
      tokenSelector={<FormTokenSelect tokens={tokens} />}
    >
      <WithdrawRows marketId={marketId} />
    </AmountCard>
  );
};

const LendWithdrawFormBody = ({
  marketId,
  onSubmittingChange,
}: LendWithdrawFormProps) => {
  const { isSubmitting } = useFormState<LendWithdrawFormValues>();
  useEffect(() => {
    onSubmittingChange?.(isSubmitting);
  }, [isSubmitting, onSubmittingChange]);

  return (
    <FormController data-testid="lend-withdraw-form">
      <Stack gap={16}>
        <LendWithdrawInput marketId={marketId} />
        <WithdrawNotices marketId={marketId} />
        <FormSubmitButton<LendWithdrawFormValues>
          errorFields={['amount']}
          chainId={config.defaultChain}
          operationLabel="withdraw"
          data-testid="lend-withdraw-submit"
        >
          Withdraw
        </FormSubmitButton>
      </Stack>
    </FormController>
  );
};

/** withdraws the deposit of a lender */
export const LendWithdrawForm = (props: LendWithdrawFormProps) => (
  <LendWithdrawFormProvider marketId={props.marketId}>
    <LendWithdrawFormBody {...props} />
  </LendWithdrawFormProvider>
);
