import invariant from 'tiny-invariant';
import { useWatch } from 'react-hook-form';
import { DataListRow } from '@lidofinance/lido-app-ui';

import { VaultFormTokenValue } from 'features/earn/shared/vault-form-ui';

import { USD_VAULT_TOKEN_SYMBOL } from '../consts';
import { USDDepositFormValues } from './form-context/types';
import { useUsdVaultPreviewDeposit } from './hooks/use-preview-deposit';
import { asUsdDepositToken } from '../utils';

export const UsdVaultDepositWillReceive = () => {
  const { amount, token: tokenSymbol } = useWatch<USDDepositFormValues>();
  invariant(tokenSymbol, 'Token is required to preview deposit');

  const { data, isLoading } = useUsdVaultPreviewDeposit({
    amount,
    token: asUsdDepositToken(tokenSymbol),
  });

  return (
    <DataListRow
      label="Receive"
      info={`The estimated ${USD_VAULT_TOKEN_SYMBOL} amount may change with the vault share price.`}
      dataTestId={{ root: 'will-receive' }}
      value={
        <VaultFormTokenValue
          symbol={USD_VAULT_TOKEN_SYMBOL}
          amount={amount ? data.shares : undefined}
          isLoading={!!amount && isLoading}
          testId="amount-receive"
        />
      }
    />
  );
};
