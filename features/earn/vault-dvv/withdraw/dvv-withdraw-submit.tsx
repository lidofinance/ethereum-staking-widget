import { VaultSubmitButton } from 'features/earn/shared/vault-form-ui';

export const DVVWithdrawSubmitButton = () => (
  <VaultSubmitButton action="withdraw" showSecurityNote={false}>
    Withdraw
  </VaultSubmitButton>
);
