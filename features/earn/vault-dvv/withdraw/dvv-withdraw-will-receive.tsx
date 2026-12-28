import { useWatch } from 'react-hook-form';
import { DataListRow } from '@lidofinance/lido-app-ui';

import { TOKEN_SYMBOLS } from 'consts/tokens';
import { VaultFormTokenValue } from 'features/earn/shared/vault-form-ui';

import { useDVVPreviewWithdrawal } from './hooks/use-dvv-preview-withdrawal';
import type { DVVWithdrawalFormValues } from './types';

export const DVVWithdrawWillReceive = () => {
  const { amount } = useWatch<DVVWithdrawalFormValues>();
  const { data, isLoading } = useDVVPreviewWithdrawal(amount);

  return (
    <DataListRow
      label="Receive"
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
