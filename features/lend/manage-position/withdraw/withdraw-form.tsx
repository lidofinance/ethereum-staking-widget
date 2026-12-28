import { useEffect, useRef } from 'react';
import { useFormContext, useFormState, useWatch } from 'react-hook-form';
import { MessageBox, Stack } from '@lidofinance/lido-app-ui';

import { config } from 'config';
import { MATOMO_LEND_EVENTS_TYPES } from 'consts/matomo';
import { TOKEN_SYMBOLS } from 'consts/tokens';
import { useLendMarket, useLendMarketReadArgs } from 'modules/lend';
import { useDappStatus } from 'modules/web3';
import { AmountCard } from 'shared/components/amount-card';
import { FormSubmitButton } from 'shared/hook-form';
import { FormController } from 'shared/hook-form/form-controller';
import { FormatToken } from 'shared/formatters';
import { trackMatomoEvent } from 'utils/track-matomo-event';

import { FormTokenSelect } from '../../components/form-token-select';
import { LEND_MARKET_CONTENT, isLendMarketTracked } from '../../consts';
import { useLoanUsdAmount } from '../../hooks/use-loan-usd-amount';
import { LEND_DATA_UNAVAILABLE } from '../../utils/format';
import { DepositBalanceRow } from '../deposit-balance-row';
import { useLendLoanTokens } from '../use-lend-loan-tokens';
import { FallbackExitRows } from './fallback-exit-rows';
import {
  useIsFallbackExitOffered,
  useShownFallbackExit,
} from './use-fallback-exit-preview';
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

type LiquidityNoticeProps = MarketIdProps & {
  token: string;
  loanDecimals: number;
};

/** tells that an amount over the liquidity is received in two tokens */
const LimitedLiquidityNotice = ({
  marketId,
  token,
  loanDecimals,
}: LiquidityNoticeProps) => {
  const { liquidAssets, unfilled } = useShownFallbackExit();
  const { collateralSymbol } = LEND_MARKET_CONTENT[marketId];

  return (
    <MessageBox variant="warning" data-testid="lend-limited-liquidity-notice">
      Only{' '}
      <FormatToken
        fallback={LEND_DATA_UNAVAILABLE}
        amount={liquidAssets}
        symbol={token}
        decimals={loanDecimals}
      />{' '}
      is available to withdraw right now due to market liquidity. If you
      withdraw more, you’ll receive the rest in {collateralSymbol} via Fallback
      exit.
      {unfilled !== undefined && (
        <>
          {' '}
          <FormatToken
            fallback={LEND_DATA_UNAVAILABLE}
            amount={unfilled}
            symbol={token}
            decimals={loanDecimals}
          />{' '}
          can’t be withdrawn right now and stays in your position.
        </>
      )}
    </MessageBox>
  );
};

const WithdrawNotices = ({ marketId }: MarketIdProps) => {
  const token = useWatch<LendWithdrawFormValues, 'token'>({ name: 'token' });
  const { data: snapshot } = useLendMarket(marketId);
  const { maxAssets, isCapped } = useShownWithdrawLimit(marketId);
  const { state, liquidAssets } = useShownFallbackExit();
  const isExitOffered = useIsFallbackExitOffered();
  if (!snapshot || snapshot.isPaused) return null;

  const { market, isFrozen, hasBadDebt } = snapshot;
  // the vault refused the exit of the amount: its liquidity is what is left
  const isExitRefused = state.status === 'refused';
  const withdrawableNow = (
    <FormatToken
      fallback={LEND_DATA_UNAVAILABLE}
      amount={isExitRefused ? liquidAssets : maxAssets}
      symbol={token}
      decimals={market.loanDecimals}
    />
  );

  return (
    <>
      {isFrozen && <MessageBox variant="warning">Market frozen</MessageBox>}
      {hasBadDebt && (
        <MessageBox variant="warning" data-testid="lend-bad-debt-notice">
          This market has bad debt. A borrower’s debt is currently higher than
          their collateral. Your position may lose value if this debt is written
          off. While this lasts, fallback exit is unavailable, and you can
          withdraw up to {withdrawableNow}.
        </MessageBox>
      )}
      {!hasBadDebt && isExitOffered && (
        <LimitedLiquidityNotice
          marketId={marketId}
          token={token}
          loanDecimals={market.loanDecimals}
        />
      )}
      {!hasBadDebt && !isExitOffered && (isCapped || isExitRefused) && (
        <MessageBox variant="warning" data-testid="lend-liquidity-notice">
          Limited by the market’s available liquidity. You can withdraw up to{' '}
          {withdrawableNow} now.
        </MessageBox>
      )}
      {token === TOKEN_SYMBOLS.eth && !isExitOffered && (
        <MessageBox>
          You receive native ETH — the WETH is unwrapped for you as part of this
          transaction.
        </MessageBox>
      )}
    </>
  );
};

/** what is received over the liquidity, and the deposit before and after */
const WithdrawPositionRows = ({ marketId }: MarketIdProps) => {
  const [amount, token] = useWatch<LendWithdrawFormValues, ['amount', 'token']>(
    { name: ['amount', 'token'] },
  );
  const readArgs = useLendMarketReadArgs(marketId);
  const { data: snapshot } = useLendMarket(marketId);
  const { limits } = useShownWithdrawLimit(marketId);
  const { isDappActive } = useDappStatus();
  const { state, isOverLiquidity, depositAfter } = useShownFallbackExit();
  const isExitOffered = useIsFallbackExitOffered() && !snapshot?.isPaused;

  // No deposit without a wallet. With one, no figure until the position is read.
  const depositNow = isDappActive ? limits.supplyAssets : 0n;
  // within the liquidity the amount leaves; over it the vault decides what does
  const depositAfterAmount =
    amount && depositNow !== undefined && amount <= depositNow
      ? depositNow - amount
      : undefined;

  return (
    <>
      {isExitOffered && readArgs && (
        <FallbackExitRows
          exit={state.status === 'ready' ? state.exit : undefined}
          loanSymbol={token}
          loanDecimals={readArgs.market.loanDecimals}
          collateralSymbol={LEND_MARKET_CONTENT[marketId].collateralSymbol}
          collateralDecimals={readArgs.market.collateralDecimals}
        />
      )}
      <DepositBalanceRow
        token={token}
        depositNow={depositNow}
        depositAfter={isOverLiquidity ? depositAfter : depositAfterAmount}
        decimals={readArgs?.market.loanDecimals}
        testId="lend-withdraw-balance"
      />
    </>
  );
};

/** the amount and the token to receive, with the rows under the input */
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
      <WithdrawPositionRows marketId={marketId} />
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

  // the liquidity warning is counted once for an open form
  const isWarningShown =
    useIsFallbackExitOffered() && isLendMarketTracked(marketId);
  const isWarningCountedRef = useRef(false);
  useEffect(() => {
    if (!isWarningShown || isWarningCountedRef.current) return;
    isWarningCountedRef.current = true;
    trackMatomoEvent(MATOMO_LEND_EVENTS_TYPES.lendEthLimitedLiquidity);
  }, [isWarningShown]);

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
