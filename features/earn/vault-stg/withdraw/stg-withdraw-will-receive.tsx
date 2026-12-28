import { useWatch } from 'react-hook-form';
import { DataListRow } from '@lidofinance/lido-app-ui';

import { TOKEN_SYMBOLS } from 'consts/tokens';
import { VaultFormTokenValue } from 'features/earn/shared/vault-form-ui';

import { useSTGPreviewWithdraw } from './hooks/use-stg-preview-withdraw';
import type { STGWithdrawFormValues } from './types';

export const STGWithdrawWillReceive = () => {
  const { amount } = useWatch<STGWithdrawFormValues>();
  const { data, isLoading } = useSTGPreviewWithdraw({ shares: amount });

  return (
    <DataListRow
      label="Receive"
      info="The final claimable wstETH may differ slightly, since your request continues earning until processing is complete."
      dataTestId={{ root: 'will-receive' }}
      value={
        <VaultFormTokenValue
          symbol={TOKEN_SYMBOLS.wsteth}
          amount={amount ? data.wsteth : undefined}
          isLoading={!!amount && isLoading}
          testId="amount-receive"
        />
      }
    />
  );
};
