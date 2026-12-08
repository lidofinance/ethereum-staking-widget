import type { ReactNode } from 'react';

import { Requests } from './styles';

type VaultPositionRequestsProps = {
  children: ReactNode;
};

export const VaultPositionRequests = ({
  children,
}: VaultPositionRequestsProps) => (
  <Requests data-testid="vault-requests">{children}</Requests>
);
