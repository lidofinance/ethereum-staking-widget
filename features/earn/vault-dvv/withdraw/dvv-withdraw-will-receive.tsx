import { useWatch } from 'react-hook-form';

import { TOKEN_SYMBOLS } from 'consts/tokens';
import {
  VaultFormSummaryRow,
  VaultFormTokenValue,
} from 'features/earn/shared/vault-form-ui';

import { useDVVPreviewWithdrawal } from './hooks/use-dvv-preview-withdrawal';
import type { DVVWithdrawalFormValues } from './types';

export const DVVWithdrawWillReceive = () => {
  const { amount } = useWatch<DVVWithdrawalFormValues>();
  const { data, isLoading } = useDVVPreviewWithdrawal(amount);

  return (
    <VaultFormSummaryRow label="Receive" testId="will-receive">
      <VaultFormTokenValue
        symbol={TOKEN_SYMBOLS.wsteth}
        amount={amount ? data.wsteth : undefined}
        isLoading={!!amount && isLoading}
        testId="amount-receive"
      />
    </VaultFormSummaryRow>
  );
};
