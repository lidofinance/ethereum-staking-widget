import { useFormState } from 'react-hook-form';

import { FormatPrice, FormatToken } from 'shared/formatters';
import { useAmountField } from 'shared/hook-form';
import { Loader } from 'shared/components/loader';
import { trackMatomoEvent } from 'utils/track-matomo-event';

import {
  AmountCardBanner,
  AmountCardFooter,
  AmountCardStyled,
  ErrorBalance,
  FullWidthInput,
} from './styles';

import type { ReactNode } from 'react';
import type { Control, FieldPathByValue, FieldValues } from 'react-hook-form';
import type { MATOMO_EVENT_TYPE } from 'consts/matomo';

type AmountCardProps<T extends FieldValues> = {
  control: Control<T>;
  /** a `bigint | null` field */
  name: FieldPathByValue<T, bigint | null>;
  label: string;
  /** the amount's token, a display symbol (ETH, stETH) */
  symbol: string;
  /** the token's decimals, 18 by default */
  decimals?: number;
  /** what Max fills in, shown as the balance; none or 0 disables Max */
  maxAmount?: bigint;
  /** tracked on a Max click */
  maxEvent?: MATOMO_EVENT_TYPE;
  isMaxLoading?: boolean;
  /** undefined when unknown, shown as "-" */
  amountInUsd?: number;
  isUsdLoading?: boolean;
  /** false for a token without a USD price */
  showUsd?: boolean;
  tokenSelector: ReactNode;
  /** the input's test id */
  inputTestId?: string;
  /** rows under the input, e.g. what the user receives */
  children?: ReactNode;
  /** across the card's bottom edge, e.g. a promo strip */
  banner?: ReactNode;
};

/** a form's amount: input, token picker, Max, USD, rows below. An error turns it red, its text is on the submit */
export const AmountCard = <T extends FieldValues>({
  control,
  name,
  label,
  symbol,
  decimals,
  maxAmount,
  maxEvent,
  isMaxLoading = false,
  amountInUsd,
  isUsdLoading = false,
  showUsd = true,
  tokenSelector,
  inputTestId,
  children,
  banner,
}: AmountCardProps<T>) => {
  const { inputProps, error, isBalanceError, setAmount } = useAmountField({
    control,
    name,
    decimals,
  });
  const { isSubmitting } = useFormState({ control });

  // nothing while disconnected: there is nothing to spend
  const balance = maxAmount !== undefined && (
    <FormatToken amount={maxAmount} symbol={symbol} decimals={decimals} />
  );
  const maxLabel = isMaxLoading ? (
    <Loader isLoading width={96} />
  ) : balance && isBalanceError ? (
    <ErrorBalance>{balance}</ErrorBalance>
  ) : (
    balance || undefined
  );
  const usd = isUsdLoading ? (
    <Loader isLoading width={64} />
  ) : (
    <FormatPrice amount={amountInUsd} fallback="-" />
  );

  return (
    <AmountCardStyled padding={0} gap={0} clip>
      <FullWidthInput
        label={label}
        secondaryValue={showUsd && usd}
        balance={maxLabel}
        showMaxButton
        maxDisabled={!maxAmount}
        onMaxClick={() => {
          if (!maxAmount) return;
          setAmount(maxAmount);
          if (maxEvent) trackMatomoEvent(maxEvent);
        }}
        placeholder="0"
        autoComplete="off"
        // keep the values of a pending transaction on screen
        disabled={isSubmitting}
        tokenSelector={tokenSelector}
        dataTestId={{
          input: inputTestId,
          maxButton: 'maxBtn',
          balance: 'availableAmount',
          secondaryValue: 'amountInUsd',
        }}
        {...inputProps}
        error={!!error}
      />
      {children && <AmountCardFooter>{children}</AmountCardFooter>}
      {banner && <AmountCardBanner>{banner}</AmountCardBanner>}
    </AmountCardStyled>
  );
};
