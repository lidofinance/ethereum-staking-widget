import { useController, useFormContext, useFormState } from 'react-hook-form';
import { Checkbox, MessageBox, Stack } from '@lidofinance/lido-app-ui';

import type { LendDepositFormValues } from './types';

/** the warning of a market with bad debt and the consent to lend into it */
export const BadDebtNotice = () => {
  const { control } = useFormContext<LendDepositFormValues>();
  const { field } = useController({ control, name: 'isBadDebtAccepted' });
  const { isSubmitting } = useFormState({ control });

  return (
    <Stack gap={12}>
      <MessageBox variant="warning" data-testid="lend-bad-debt-notice">
        This market has bad debt. A borrower’s debt is currently higher than
        their collateral. If you lend now, you may share this loss with other
        lenders. While this lasts, fallback exit is unavailable, and you can
        only withdraw up to the market’s available liquidity.
      </MessageBox>
      <Checkbox
        label="I understand that this market has bad debt and still want to lend."
        checked={field.value}
        disabled={isSubmitting}
        onChange={(event) => field.onChange(event.target.checked)}
        data-testid="lend-bad-debt-consent"
      />
    </Stack>
  );
};
