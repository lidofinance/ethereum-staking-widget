import { useEffect } from 'react';
import { useFormState, useWatch } from 'react-hook-form';
import { MessageBox, Stack } from '@lidofinance/lido-app-ui';

import { config } from 'config';
import { TOKEN_SYMBOLS } from 'consts/tokens';
import { useLendMarket, useLendWallet } from 'modules/lend';
import { FormSubmitButton } from 'shared/hook-form';
import { FormController } from 'shared/hook-form/form-controller';
import { FormatToken } from 'shared/formatters';

import { BadDebtNotice } from './bad-debt-notice';
import { LendDepositFormProvider } from './deposit-form-provider';
import { LendDepositInput } from './deposit-input';
import { LendDepositRows } from './deposit-rows';
import { isLimitedBySupplyCap } from './supply-cap-notice';
import { useLendLoanTokens } from '../use-lend-loan-tokens';

import type { LendMarketId } from '../../routing/pages';
import type { LendDepositFormValues } from './types';

type LendDepositFormProps = {
  marketId: LendMarketId;
  /** false where the market takes no new deposits, e.g. by region */
  isAvailable?: boolean;
  /** true while a transaction of the form is in progress */
  onSubmittingChange?: (isSubmitting: boolean) => void;
};

type MarketNoticesProps = Pick<LendDepositFormProps, 'marketId'>;

const MarketNotices = ({ marketId }: MarketNoticesProps) => {
  const [amount, token] = useWatch<LendDepositFormValues, ['amount', 'token']>({
    name: ['amount', 'token'],
  });
  const { data: snapshot } = useLendMarket(marketId);
  const { data: wallet } = useLendWallet(marketId);
  if (!snapshot) return null;

  const { market, depositRoom, isPaused, isFrozen, hasBadDebt } = snapshot;
  const isCapNoticeShown = isLimitedBySupplyCap({
    amount,
    spendableBalance:
      token === TOKEN_SYMBOLS.eth
        ? wallet?.balances.native
        : wallet?.balances.loanToken,
    depositRoom,
    isPaused,
  });

  return (
    <>
      {isFrozen && !isPaused && (
        <MessageBox variant="warning">Market frozen</MessageBox>
      )}
      {isCapNoticeShown && (
        <MessageBox variant="warning" data-testid="lend-supply-cap-notice">
          Limited by the market’s supply cap. You can lend up to{' '}
          <FormatToken
            amount={depositRoom}
            symbol={token}
            decimals={market.loanDecimals}
          />
          .
        </MessageBox>
      )}
      {hasBadDebt && !isPaused && <BadDebtNotice />}
    </>
  );
};

const LendDepositFormBody = ({
  marketId,
  onSubmittingChange,
}: LendDepositFormProps) => {
  const tokens = useLendLoanTokens(marketId);
  const { isSubmitting } = useFormState<LendDepositFormValues>();
  useEffect(() => {
    onSubmittingChange?.(isSubmitting);
  }, [isSubmitting, onSubmittingChange]);

  return (
    <FormController data-testid="lend-deposit-form">
      <Stack gap={16}>
        <LendDepositInput marketId={marketId} tokens={tokens}>
          <LendDepositRows marketId={marketId} />
        </LendDepositInput>
        <MarketNotices marketId={marketId} />
        <FormSubmitButton<LendDepositFormValues>
          errorFields={['amount', 'isBadDebtAccepted']}
          chainId={config.defaultChain}
          operationLabel="lend"
          data-testid="lend-deposit-submit"
        >
          Lend
        </FormSubmitButton>
      </Stack>
    </FormController>
  );
};

/** lends the loan token of a market */
export const LendDepositForm = (props: LendDepositFormProps) => (
  <LendDepositFormProvider
    marketId={props.marketId}
    isAvailable={props.isAvailable}
  >
    <LendDepositFormBody {...props} />
  </LendDepositFormProvider>
);
