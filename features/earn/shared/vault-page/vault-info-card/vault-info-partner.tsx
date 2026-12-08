import type { ReactNode } from 'react';
import { IconLink } from '@lidofinance/lido-app-ui';

import { PartnerLink, PartnerValue } from './styles';

type VaultInfoPartnerProps = {
  icon: ReactNode;
  name: string;
  href: string;
};

// a partner (curator, auditor) with its logo and an external link
export const VaultInfoPartner = ({
  icon,
  name,
  href,
}: VaultInfoPartnerProps) => (
  <PartnerValue>
    {icon}
    <PartnerLink href={href} icon={<IconLink />}>
      {name}
    </PartnerLink>
  </PartnerValue>
);
