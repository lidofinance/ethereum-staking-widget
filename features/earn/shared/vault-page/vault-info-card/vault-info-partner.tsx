import { IconLink, Stack } from '@lidofinance/lido-app-ui';

import { PartnerLink } from './styles';

import type { ComponentType, SVGProps } from 'react';

type VaultInfoPartnerProps = {
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  name: string;
  href: string;
};

// a partner (curator, auditor) with its logo and an external link
export const VaultInfoPartner = ({
  icon: Icon,
  name,
  href,
}: VaultInfoPartnerProps) => (
  <Stack as="span" direction="row" align="center" gap={4} inline>
    <Icon width={20} height={20} aria-hidden="true" />
    <PartnerLink href={href} icon={<IconLink />}>
      {name}
    </PartnerLink>
  </Stack>
);
