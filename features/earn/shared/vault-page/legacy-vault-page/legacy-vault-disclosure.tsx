import type { ReactNode } from 'react';

import { EarnCard, EarnCardTitle } from '../../earn-card';
import { DisclosureText } from './styles';

export const LegacyVaultDisclosure = ({
  children,
}: {
  children: ReactNode;
}) => (
  <EarnCard align="stretch" gap={12} data-testid="vault-legal">
    <EarnCardTitle>Disclosure</EarnCardTitle>
    <DisclosureText>{children}</DisclosureText>
  </EarnCard>
);
