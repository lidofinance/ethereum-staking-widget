import { FC, useEffect, useMemo } from 'react';
import { useRouter } from 'next/router';
import { PageContent } from '@lidofinance/lido-app-ui';

import { SETTINGS_PATH } from 'consts/urls';
import { SettingsForm } from 'features/settings/settings-form';
import {
  STAKE_PATH,
  StakingRoute,
  parseStakeSegments,
  resolveLegacyRoute,
} from 'features/staking';
import NoSSRWrapper from 'shared/components/no-ssr-wrapper';
import { usePrefixedReplace } from 'shared/hooks/use-prefixed-history';

import { IPFSInfoBox } from './ipfs-info-box';

const asQuery = (query: Record<string, string | string[] | undefined>) =>
  Object.fromEntries(
    Object.entries(query).flatMap(([key, value]) =>
      typeof value === 'string' ? [[key, value]] : [],
    ),
  );

/**
 * IPFS serves one index.html, so the page comes from the hash: a staking
 * page, settings, or an old page sent to its staking page; anything else
 * goes to the index
 */
export const HomePageIpfs: FC = () => {
  const router = useRouter();
  const replace = usePrefixedReplace();

  const segments = useMemo(() => {
    const hashPath = router.asPath.split('#')[1] ?? '';
    return hashPath.split('/').filter(Boolean);
  }, [router.asPath]);

  const hashPath = `/${segments.join('/')}`;
  const isSettings = hashPath === SETTINGS_PATH;
  const stakePath = parseStakeSegments(segments);

  useEffect(() => {
    if (isSettings || stakePath) return;
    const legacy = resolveLegacyRoute(hashPath, router.query);
    void replace(
      legacy?.path ?? STAKE_PATH.stake,
      asQuery(legacy?.query ?? router.query),
    );
  }, [isSettings, stakePath, hashPath, router.query, replace]);

  // Fix for runtime of `dev:ipfs` (see: package.json scripts)
  return (
    <NoSSRWrapper>
      {isSettings ? (
        <PageContent variant="narrow">
          <IPFSInfoBox />
          <SettingsForm />
        </PageContent>
      ) : (
        <StakingRoute
          path={stakePath ?? STAKE_PATH.stake}
          notice={<IPFSInfoBox />}
        />
      )}
    </NoSSRWrapper>
  );
};
