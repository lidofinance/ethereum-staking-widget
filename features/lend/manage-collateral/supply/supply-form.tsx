import { useEffect } from 'react';
import { useFormContext, useFormState, useWatch } from 'react-hook-form';
import { DataListRow, MessageBox, Stack } from '@lidofinance/lido-app-ui';

import { config } from 'config';
import {
  collateralValueInLoan,
  useLendCollateralWallet,
  useLendMarket,
  useLendMarketReadArgs,
  useLendPosition,
} from 'modules/lend';
import { useDappStatus } from 'modules/web3';
import { AmountCard } from 'shared/components/amount-card';
import { FormSubmitButton } from 'shared/hook-form';
import { FormController } from 'shared/hook-form/form-controller';
import { FormatToken } from 'shared/formatters';

import { FormTokenSelect } from '../../components/form-token-select';
import { useLoanUsdAmount } from '../../hooks/use-loan-usd-amount';
import {
  LEND_DATA_UNAVAILABLE,
  formatHealthFactor,
  formatWadPercent,
} from '../../utils/format';
import {
  isStEthCollateralToken,
  listLendCollateralTokens,
} from '../collateral-tokens';
import { useLendCollateralTokens } from '../use-lend-collateral-tokens';
import { MaturationThreshold } from './maturation-threshold';
import { LendSupplyCollateralFormProvider } from './supply-form-provider';
import { getSupplyPreview, type SupplyPreview } from './supply-preview';

import styles from '../../components/position-health.module.css';

import type { LendMarketId } from '../../routing/pages';
import type { LendSupplyCollateralFormValues } from './types';

type LendSupplyCollateralFormProps = {
  marketId: LendMarketId;
  /** true while a transaction of the form is in progress */
  onSubmittingChange?: (isSubmitting: boolean) => void;
};

type MarketIdProps = Pick<LendSupplyCollateralFormProps, 'marketId'>;

type SupplyRowsProps = {
  collateralSymbol: string;
  collateralDecimals: number;
  /** undefined until the position is read */
  collateralNow: bigint | undefined;
  debt: bigint | undefined;
  preview: SupplyPreview;
};

/** the collateral and the health of the position after the supply */
const SupplyRows = ({
  collateralSymbol,
  collateralDecimals,
  collateralNow,
  debt,
  preview,
}: SupplyRowsProps) => (
  <>
    <DataListRow
      label={`Collateral (${collateralSymbol})`}
      dataTestId={{ root: 'lend-supply-collateral-balance' }}
      value={
        <>
          <FormatToken
            fallback={LEND_DATA_UNAVAILABLE}
            amount={collateralNow}
            decimals={collateralDecimals}
          />
          {preview.collateralAfter !== undefined && (
            <>
              {' → '}
              <FormatToken
                fallback={LEND_DATA_UNAVAILABLE}
                amount={preview.collateralAfter}
                decimals={collateralDecimals}
              />
            </>
          )}
        </>
      }
    />
    <DataListRow
      label="Health factor"
      value={
        <span className={styles.health} data-level={preview.healthLevel}>
          {formatHealthFactor(debt, preview.healthFactorHundredths)}
        </span>
      }
    />
    <DataListRow
      label="LTV"
      value={
        <span className={styles.health} data-level={preview.healthLevel}>
          {formatWadPercent(preview.ltv)}
        </span>
      }
    />
  </>
);

const LendSupplyCollateralInput = ({ marketId }: MarketIdProps) => {
  const { control } = useFormContext<LendSupplyCollateralFormValues>();
  const [amount, token] = useWatch({ control, name: ['amount', 'token'] });
  const tokens = useLendCollateralTokens(marketId);
  const readArgs = useLendMarketReadArgs(marketId);
  const { isWalletConnected } = useDappStatus();
  const { data: snapshot } = useLendMarket(marketId);
  const { data: position } = useLendPosition(marketId);
  const { data: wallet, isLoading: isWalletLoading } =
    useLendCollateralWallet(marketId);

  const isStEth = !!tokens && isStEthCollateralToken(token, tokens);
  const balance = isStEth
    ? wallet?.stEth?.balance
    : wallet?.balances.collateralToken;
  // No collateral and no debt without a wallet. With one, no figure until
  // the position is read.
  const collateralNow = isWalletConnected ? position?.collateral : 0n;
  const debt = isWalletConnected ? position?.debtAssets : 0n;
  const preview = getSupplyPreview({
    amount,
    isStEth,
    balance,
    stEthRate: wallet?.stEth?.rate,
    collateral: collateralNow,
    debt,
    buckets: position?.buckets,
    price: snapshot?.price,
    lltv: readArgs?.market.lltv ?? 0n,
    minDeposit: snapshot?.activation.minDepositAmount ?? 0n,
    minActivation: snapshot?.activation.minActivationAmount ?? 0n,
    hasInstantActivation: wallet?.hasInstantActivation ?? false,
  });

  // the USD value of the typed amount, by the oracle price of the market
  const typedValue =
    snapshot?.price && preview.typedCollateral !== undefined
      ? collateralValueInLoan(preview.typedCollateral, snapshot.price)
      : undefined;
  const { usdAmount, isLoading: isUsdLoading } = useLoanUsdAmount(
    marketId,
    typedValue,
  );

  if (!readArgs || !tokens) return null;
  const { collateralDecimals } = readArgs.market;

  return (
    <AmountCard
      control={control}
      name="amount"
      label="Supply collateral"
      symbol={token}
      decimals={collateralDecimals}
      // the whole balance: the gas is in ETH, not in this token
      maxAmount={isWalletConnected ? balance : undefined}
      isMaxLoading={isWalletConnected && isWalletLoading}
      amountInUsd={amount ? usdAmount : 0}
      isUsdLoading={!!amount && isUsdLoading}
      inputTestId="lend-supply-collateral-input"
      tokenSelector={
        <FormTokenSelect tokens={listLendCollateralTokens(tokens)} />
      }
    >
      {snapshot && (
        <MaturationThreshold
          progress={preview.maturation}
          symbol={token}
          decimals={collateralDecimals}
        />
      )}
      <SupplyRows
        collateralSymbol={tokens.collateral}
        collateralDecimals={collateralDecimals}
        collateralNow={collateralNow}
        debt={debt}
        preview={preview}
      />
    </AmountCard>
  );
};

const LendSupplyCollateralFormBody = ({
  marketId,
  onSubmittingChange,
}: LendSupplyCollateralFormProps) => {
  const token = useWatch<LendSupplyCollateralFormValues, 'token'>({
    name: 'token',
  });
  const tokens = useLendCollateralTokens(marketId);
  const { isSubmitting } = useFormState<LendSupplyCollateralFormValues>();
  useEffect(() => {
    onSubmittingChange?.(isSubmitting);
  }, [isSubmitting, onSubmittingChange]);

  return (
    <FormController data-testid="lend-supply-collateral-form">
      <Stack gap={16}>
        <LendSupplyCollateralInput marketId={marketId} />
        {tokens && isStEthCollateralToken(token, tokens) && (
          <MessageBox>
            Your stETH is wrapped to wstETH automatically as part of this
            transaction.
          </MessageBox>
        )}
        <FormSubmitButton<LendSupplyCollateralFormValues>
          errorFields={['amount']}
          chainId={config.defaultChain}
          operationLabel="supply collateral"
          data-testid="lend-supply-collateral-submit"
        >
          Supply collateral
        </FormSubmitButton>
      </Stack>
    </FormController>
  );
};

/** supplies collateral to the position of the borrower */
export const LendSupplyCollateralForm = (
  props: LendSupplyCollateralFormProps,
) => (
  <LendSupplyCollateralFormProvider marketId={props.marketId}>
    <LendSupplyCollateralFormBody {...props} />
  </LendSupplyCollateralFormProvider>
);
