import { ReactNode } from 'react';
import { X_URL } from 'consts/external-links';
import { VaultWarning } from 'features/earn/shared/vault-warning';

type VaultListWarningProps = {
  warningText?: ReactNode;
};

export const VaultListWarning = ({ warningText }: VaultListWarningProps) => {
  if (!warningText) return null;

  return (
    <VaultWarning>
      {warningText} Follow{' '}
      <a href={X_URL} target="_blank" rel="noreferrer">
        Lido on X
      </a>{' '}
      for the latest updates.
    </VaultWarning>
  );
};
