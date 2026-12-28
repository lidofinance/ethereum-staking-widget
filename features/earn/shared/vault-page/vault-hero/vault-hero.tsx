import { Stack } from '@lidofinance/lido-app-ui';

import { ProtectedBadge } from '../../protected-badge';
import { ICON_SIZE, ICON_SIZE_MOBILE } from './consts';
import { HeroStats } from './hero-stats';
import {
  HeroBody,
  HeroCard,
  HeroContent,
  HeroDescription,
  HeroTitle,
  HeroVisual,
} from './styles';

import type { ReactNode } from 'react';
import type { VaultVisualVariant } from '../../vault-visual';
import type { VaultApx, VaultTvl } from '../types';

type VaultHeroProps = {
  title: string;
  description: string;
  variant: VaultVisualVariant;
  illustration: ReactNode;
  protectedBadgeTooltip?: ReactNode;
  apx: VaultApx;
  tvl: VaultTvl;
};

export const VaultHero = ({
  title,
  description,
  variant,
  illustration,
  protectedBadgeTooltip,
  apx,
  tvl,
}: VaultHeroProps) => (
  <HeroCard padding={0} gap={0} clip data-testid="vault-hero">
    <HeroBody
      direction={{ base: 'row', smDown: 'column-reverse' }}
      align={{ base: 'center', lgDown: 'stretch' }}
      gap={{ base: 32, smDown: 0 }}
    >
      <HeroContent gap={{ base: 20, smDown: 24 }} grow>
        <Stack gap={8}>
          <Stack direction="row" align="center" rowGap={8} columnGap={16} wrap>
            <HeroTitle data-testid="vault-title">{title}</HeroTitle>
            {protectedBadgeTooltip && (
              <ProtectedBadge tooltip={protectedBadgeTooltip} />
            )}
          </Stack>
          <HeroDescription data-testid="vault-description">
            {description}
          </HeroDescription>
        </Stack>

        <HeroStats apx={apx} tvl={tvl} />
      </HeroContent>

      <HeroVisual
        variant={variant}
        iconSize={ICON_SIZE}
        iconSizeMobile={ICON_SIZE_MOBILE}
      >
        {illustration}
      </HeroVisual>
    </HeroBody>
  </HeroCard>
);
