import invariant from 'tiny-invariant';
import { useWatch } from 'react-hook-form';

import {
  VaultFormSummaryRow,
  VaultFormTokenValue,
} from 'features/earn/shared/vault-form-ui';

import { ETH_VAULT_TOKEN_SYMBOL } from '../consts';
import { ETHDepositFormValues } from './form-context/types';
import { useEthVaultPreviewDeposit } from './hooks/use-preview-deposit';
import { asEthDepositToken } from '../utils';

export const EthVaultDepositWillReceive = () => {
  const { amount, token: tokenSymbol } = useWatch<ETHDepositFormValues>();
  invariant(tokenSymbol, 'Token is required to preview deposit');

  const { data, isLoading } = useEthVaultPreviewDeposit({
    amount,
    token: asEthDepositToken(tokenSymbol),
  });

  return (
    <VaultFormSummaryRow
      label="Receive"
      tooltip={`The final claimable ${ETH_VAULT_TOKEN_SYMBOL} amount may slightly differ based on the latest token price update`}
      testId="will-receive"
    >
      <VaultFormTokenValue
        symbol={ETH_VAULT_TOKEN_SYMBOL}
        amount={amount ? data.shares : undefined}
        isLoading={!!amount && isLoading}
        testId="amount-receive"
      />
    </VaultFormSummaryRow>
  );
};
