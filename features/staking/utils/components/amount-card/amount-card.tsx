import type { ReactNode } from 'react';
import type { Control, FieldPathByValue, FieldValues } from 'react-hook-form';

import { FormatPrice, FormatToken } from 'shared/formatters';
import type { MATOMO_EVENT_TYPE } from 'consts/matomo';
import { trackMatomoEvent } from 'utils/track-matomo-event';

import { useAmountField } from '../../hook-form';
import { Loader } from '../loader';

import {
  AmountCardBanner,
  AmountCardFooter,
  AmountCardStyled,
  FullWidthInput,
} from './styles';

type AmountCardProps<T extends FieldValues> = {
  control: Control<T>;
  /** a `bigint | null` field */
  name: FieldPathByValue<T, bigint | null>;
  label: string;
  /** the amount's token, a display symbol (ETH, stETH) */
  symbol: string;
  /** what Max fills in, shown as the balance; none disables Max */
  maxAmount?: bigint;
  /** tracked on a Max click */
  maxEvent?: MATOMO_EVENT_TYPE;
  isMaxLoading?: boolean;
  amountInUsd?: number;
  tokenSelector: ReactNode;
  /** the input's test id */
  inputTestId?: string;
  /** rows under the input, e.g. what the user receives */
  children?: ReactNode;
  /** across the card's bottom edge, e.g. a promo strip */
  banner?: ReactNode;
};

/** a form's amount: input, token picker, Max, USD, rows below; 18 decimals only. An error turns it red, its text is on the submit */
export const AmountCard = <T extends FieldValues>({
  control,
  name,
  label,
  symbol,
  maxAmount,
  maxEvent,
  isMaxLoading = false,
  amountInUsd,
  tokenSelector,
  inputTestId,
  children,
  banner,
}: AmountCardProps<T>) => {
  const { inputProps, error, setAmount } = useAmountField({ control, name });

  // nothing while disconnected: there is nothing to spend
  const maxLabel = isMaxLoading ? (
    <Loader isLoading width={96} />
  ) : maxAmount !== undefined ? (
    <FormatToken amount={maxAmount} symbol={symbol} />
  ) : undefined;

  return (
    <AmountCardStyled padding={0} gap={0} clip>
      <FullWidthInput
        label={label}
        secondaryValue={<FormatPrice amount={amountInUsd} />}
        balance={maxLabel}
        showMaxButton
        maxDisabled={maxAmount === undefined}
        onMaxClick={() => {
          if (maxAmount === undefined) return;
          setAmount(maxAmount);
          if (maxEvent) trackMatomoEvent(maxEvent);
        }}
        placeholder="0"
        tokenSelector={tokenSelector}
        dataTestId={{ input: inputTestId, maxButton: 'maxBtn' }}
        {...inputProps}
        error={!!error}
      />
      {children && <AmountCardFooter>{children}</AmountCardFooter>}
      {banner && <AmountCardBanner>{banner}</AmountCardBanner>}
    </AmountCardStyled>
  );
};
