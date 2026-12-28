import { Skeleton, Stack, Typography } from '@lidofinance/lido-app-ui';

import { FormatLargeAmount } from 'shared/formatters/format-large-amount';

import { DEFAULT_APX_LABEL, type VaultApx, type VaultTvl } from '../types';
import { HeroStat } from './styles';
import { VaultApxValue } from './vault-apx-value';

type HeroStatsProps = {
  apx: VaultApx;
  tvl: VaultTvl;
};

export const HeroStats = ({ apx, tvl }: HeroStatsProps) => (
  <Stack direction="row" gap={32}>
    <HeroStat
      align="left"
      size="small"
      label={apx.label ?? DEFAULT_APX_LABEL}
      info={apx.hint}
      aria-busy={apx.isLoading || undefined}
      dataTestId={{ root: 'apx', label: 'apx-label' }}
      value={
        <Typography
          as="div"
          variant="h3"
          weight="bold"
          color={apx.isStale ? 'secondary' : 'success'}
          data-testid={apx.isLoading ? undefined : 'apx-value'}
        >
          {apx.isLoading ? (
            <Skeleton variant="text" width="4em" />
          ) : (
            <VaultApxValue apx={apx} />
          )}
        </Typography>
      }
    />
    <HeroStat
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
  </Stack>
);
