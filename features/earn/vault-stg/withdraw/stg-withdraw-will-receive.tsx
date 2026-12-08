import { useWatch } from 'react-hook-form';

import { TOKEN_SYMBOLS } from 'consts/tokens';
import {
  VaultFormSummaryRow,
  VaultFormTokenValue,
} from 'features/earn/shared/vault-form-ui';

import { STGWithdrawFormValues } from './form-context/types';
import { useSTGPreviewWithdraw } from './hooks/use-stg-preview-withdraw';

export const STGWithdrawWillReceive = () => {
  const { amount } = useWatch<STGWithdrawFormValues>();
  const { data, isLoading } = useSTGPreviewWithdraw({ shares: amount });

  return (
    <VaultFormSummaryRow
      label="Receive"
      tooltip="The final claimable wstETH may differ slightly, since your request continues earning until processing is complete."
      testId="will-receive"
    >
      <VaultFormTokenValue
        symbol={TOKEN_SYMBOLS.wsteth}
        amount={amount ? data.wsteth : undefined}
        isLoading={!!amount && isLoading}
        testId="amount-receive"
      />
    </VaultFormSummaryRow>
  );
};
