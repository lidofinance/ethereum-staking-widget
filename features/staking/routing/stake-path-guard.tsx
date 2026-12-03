import type { FC, PropsWithChildren } from 'react';

import { useConfig } from 'config';
import { isDisabledPath } from 'config/external-config';
import { ForbiddenRouteGuard } from 'providers/external-forbidden-route';

import { STAKE_PAGES, type StakePath } from './stake-path';

/**
 * The page's manifest page is off (remotely or by an embed's product
 * params); the app-wide guard can't tell from a /stake URL
 */
export const useIsStakePageDisabled = (path: StakePath) => {
  const { pages } = useConfig().externalConfig;
  return !!pages && isDisabledPath(STAKE_PAGES[path].manifestPage, pages);
};

type StakePathGuardProps = PropsWithChildren<{
  path: StakePath;
}>;

/** a disabled /stake page renders nothing and sends the user home */
export const StakePathGuard: FC<StakePathGuardProps> = ({ path, children }) => (
  <ForbiddenRouteGuard path={STAKE_PAGES[path].manifestPage}>
    {children}
  </ForbiddenRouteGuard>
);
