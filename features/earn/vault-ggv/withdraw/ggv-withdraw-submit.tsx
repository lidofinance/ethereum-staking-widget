import { VaultSubmitButton } from 'features/earn/shared/vault-form-ui';

export const GGVWithdrawSubmitButton = () => (
  <VaultSubmitButton action="withdraw" showSecurityNote={false}>
    Withdraw
  </VaultSubmitButton>
);
