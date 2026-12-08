import { useWatch } from 'react-hook-form';

import { TOKEN_SYMBOLS } from 'consts/tokens';
import {
  VaultFormSummaryRow,
  VaultFormTokenValue,
} from 'features/earn/shared/vault-form-ui';

import { EthVaultWithdrawFormValues } from './form-context/types';
import { useEthVaultPreviewWithdraw } from './hooks/use-preview-withdraw';

export const EthVaultWithdrawWillReceive = () => {
  const { amount } = useWatch<EthVaultWithdrawFormValues>();
  const { data, isLoading } = useEthVaultPreviewWithdraw({ shares: amount });

  return (
    <VaultFormSummaryRow
      label="Receive"
      tooltip="The final claimable wstETH may differ slightly, since your request continues earning until processing is complete."
      testId="will-receive"
    >
      <VaultFormTokenValue
        symbol={TOKEN_SYMBOLS.wsteth}
        amount={amount ? data.assets : undefined}
        isLoading={!!amount && isLoading}
        testId="amount-receive"
      />
    </VaultFormSummaryRow>
  );
};
