import type { ReactNode } from 'react';
import {
  Body,
  IconLoaderCircle,
  Stack,
  TextLink,
} from '@lidofinance/lido-app-ui';

import { RegionIcon, RegionWarningIcon } from 'assets/lend';
import { config } from 'config';
import { useDelayedShow } from 'shared/hooks/use-delayed-show';

import { Icon } from './styles';
import { useLendRegion } from './use-lend-checks';

const Checking = () => {
  const slow = useDelayedShow([true], 5000);
  return (
    <>
      {slow
        ? 'Still checking. This is taking longer than usual.'
        : 'Checking availability in your region. This usually takes a moment.'}
    </>
  );
};

export const GeoNotice = ({ children }: { children?: ReactNode }) => {
  const region = useLendRegion(true);
  if (region.isSuccess && region.data && !region.isStale) return children;
  return (
    <Stack direction="row" align="center" gap={12} role="status">
      <Icon $loading={region.isFetching} aria-hidden="true">
        {region.isFetching ? (
          <IconLoaderCircle width={24} height={24} />
        ) : (
          <>
            <RegionIcon />
            <RegionWarningIcon />
          </>
        )}
      </Icon>
      <Body as="span">
        {region.isFetching ? (
          <Checking />
        ) : (
          <>
            {region.isSuccess && region.data === false
              ? 'This market isn’t available in your region.'
              : 'We couldn’t verify your region, so this market is unavailable for now.'}{' '}
            See the{' '}
            <TextLink href={`${config.rootOrigin}/lend/terms-of-use`}>
              Terms of Use
            </TextLink>{' '}
            for more information.
          </>
        )}
      </Body>
    </Stack>
  );
};
