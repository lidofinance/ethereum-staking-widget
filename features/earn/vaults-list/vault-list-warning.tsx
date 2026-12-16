import { MessageBox, TextLink } from '@lidofinance/lido-app-ui';

import { X_URL } from 'consts/external-links';

import type { ReactNode } from 'react';

type VaultListWarningProps = {
  warningText?: ReactNode;
};

export const VaultListWarning = ({ warningText }: VaultListWarningProps) => {
  if (!warningText) return null;

  return (
    <MessageBox variant="warning" dataTestId={{ root: 'vault-warning' }}>
      {warningText} Follow{' '}
      <TextLink size="inherit" href={X_URL}>
        Lido on X
      </TextLink>{' '}
      for the latest updates.
    </MessageBox>
  );
};
