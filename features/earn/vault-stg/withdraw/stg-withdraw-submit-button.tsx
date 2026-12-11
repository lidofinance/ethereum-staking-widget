import { VaultSubmitButton } from 'features/earn/shared/vault-form-ui';

export const STGWithdrawSubmitButton = () => (
  <VaultSubmitButton action="withdraw" showSecurityNote={false}>
    Request withdrawal
  </VaultSubmitButton>
);
