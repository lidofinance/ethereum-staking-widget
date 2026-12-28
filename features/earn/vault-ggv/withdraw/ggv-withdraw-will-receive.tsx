import { useWatch } from 'react-hook-form';
import { DataListRow } from '@lidofinance/lido-app-ui';

import { TOKEN_SYMBOLS } from 'consts/tokens';
import { VaultFormTokenValue } from 'features/earn/shared/vault-form-ui';

import { useGGVPreviewWithdrawal } from './hooks/use-ggv-preview-withdrawal';
import type { GGVWithdrawalFormValues } from './types';

export const GGVWithdrawWillReceive = () => {
  const { amount } = useWatch<GGVWithdrawalFormValues>();
  const { data, isLoading } = useGGVPreviewWithdrawal(amount);

  return (
    <DataListRow
      label="Receive"
      dataTestId={{ root: 'will-receive' }}
      value={
        <VaultFormTokenValue
          symbol={TOKEN_SYMBOLS.weth}
          amount={amount ? data.assets : undefined}
          isLoading={!!amount && isLoading}
          testId="amount-receive"
        />
      }
    />
  );
};
