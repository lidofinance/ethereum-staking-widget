import type { ReactNode } from 'react';
import {
  MessageBox,
  Skeleton,
  Tag,
  Tooltip,
  Typography,
} from '@lidofinance/lido-app-ui';

import { FormatLargeAmount } from 'shared/formatters/format-large-amount';

import { LEGACY_VAULT_UPGRADING_TOOLTIP } from '../../../consts';
import { EarnCard } from '../../earn-card';
import { HeroTitle } from '../vault-hero/styles';
import type { VaultTvl } from '../types';
import {
  Identity,
  Illustration,
  TitleRow,
  TooltipTrigger,
  TvlStat,
} from './styles';

const DEPRECATED_NOTICE = 'This vault is no longer accepting new deposits.';

type LegacyVaultHeroProps = {
  title: string;
  description: string;
  illustration: ReactNode;
  tvl: VaultTvl;
  // false when EarnETH does not accept the vault token
  isUpgradable: boolean;
  isDeprecated?: boolean;
};

export const LegacyVaultHero = ({
  title,
  description,
  illustration,
  tvl,
  isUpgradable,
  isDeprecated,
}: LegacyVaultHeroProps) => (
  <EarnCard align="stretch" gap={16} data-testid="vault-hero">
    <Identity>
      <Illustration aria-hidden="true">{illustration}</Illustration>
      <TitleRow>
        <HeroTitle data-testid="vault-title">{title}</HeroTitle>
        {isUpgradable && (
          <Tooltip content={LEGACY_VAULT_UPGRADING_TOOLTIP} width={300}>
            <TooltipTrigger tabIndex={0}>
              <Tag data-testid="upgrading-badge">Upgrading</Tag>
            </TooltipTrigger>
          </Tooltip>
        )}
      </TitleRow>
    </Identity>

    {isDeprecated && (
      <MessageBox
        variant="warning"
        icon
        headline={DEPRECATED_NOTICE}
        dataTestId={{ root: 'deprecated-notice' }}
      />
    )}

    <Typography variant="body" data-testid="vault-description">
      {description}
    </Typography>

    <TvlStat
      align="left"
      size="small"
      label="TVL"
      aria-busy={tvl.isLoading || undefined}
      dataTestId={{ root: 'tvl', label: 'tvl-label' }}
      value={
        <Typography
          as="div"
          variant="h3"
          data-testid={tvl.isLoading ? undefined : 'tvl-amount'}
        >
          {tvl.isLoading ? (
            <Skeleton variant="text" width="4em" />
          ) : (
            <FormatLargeAmount amount={tvl.value} />
          )}
        </Typography>
      }
    />
  </EarnCard>
);
