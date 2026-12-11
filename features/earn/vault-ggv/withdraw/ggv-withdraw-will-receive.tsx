import { useWatch } from 'react-hook-form';

import { TOKEN_SYMBOLS } from 'consts/tokens';
import {
  VaultFormSummaryRow,
  VaultFormTokenValue,
} from 'features/earn/shared/vault-form-ui';

import { useGGVPreviewWithdrawal } from './hooks/use-ggv-preview-withdrawal';
import type { GGVWithdrawalFormValues } from './types';

export const GGVWithdrawWillReceive = () => {
  const { amount } = useWatch<GGVWithdrawalFormValues>();
  const { data, isLoading } = useGGVPreviewWithdrawal(amount);

  return (
    <VaultFormSummaryRow label="Receive" testId="will-receive">
      <VaultFormTokenValue
        symbol={TOKEN_SYMBOLS.weth}
        amount={amount ? data.assets : undefined}
        isLoading={!!amount && isLoading}
        testId="amount-receive"
      />
    </VaultFormSummaryRow>
  );
};
