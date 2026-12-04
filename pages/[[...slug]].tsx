import type { FC } from 'react';
import type { GetStaticPaths } from 'next';

import { config } from 'config';
// deep import: the features/ipfs barrel loads with every page (_app, footer)
// and must not pull in the page routers
import { HomePageIpfs } from 'features/ipfs/home-page-ipfs';
import {
  LEGACY_SEGMENTS,
  LegacyStakingRoute,
  STAKE_PATHS,
  StakingRoute,
  parseStakeSegments,
  resolveLegacyRoute,
  toStakeSegments,
  type StakePath,
} from 'features/staking';
import { getStakingRedirect } from 'config/external-config';
import { getDefaultStaticProps } from 'utilsApi/get-default-static-props';

// a staking page, or an old page on its way to one
type RootPageProps = { path: StakePath } | { legacyFrom: string };

type RootPageParams = {
  slug: string[] | undefined;
};

const RootPage: FC<RootPageProps> = (props) =>
  'legacyFrom' in props ? (
    <LegacyStakingRoute from={props.legacyFrom} />
  ) : (
    <StakingRoute path={props.path} />
  );

// IPFS serves one index.html: the hash picks the page
export default config.ipfsMode ? HomePageIpfs : RootPage;

// the staking pages and the old ones; other routes (earn, swap, portfolio…)
// are their own pages and win over this catch-all
export const getStaticPaths: GetStaticPaths<RootPageParams> = async () => ({
  paths: [...STAKE_PATHS.map(toStakeSegments), ...LEGACY_SEGMENTS].map(
    (slug) => ({ params: { slug } }),
  ),
  fallback: false, // return 404 on non match
});

// staking's pages and the old ones with the defaults (validation file);
// while staking is off remotely they go to the first product left
const stakingStaticProps = (props: RootPageProps) =>
  getDefaultStaticProps<RootPageProps, RootPageParams>(
    null,
    async ({ previewData }) => {
      const destination =
        previewData && getStakingRedirect(previewData.manifest);
      return destination
        ? { props, redirect: { destination, permanent: false } }
        : { props };
    },
  );

export const getStaticProps: ReturnType<
  typeof getDefaultStaticProps<RootPageProps, RootPageParams>
> = async (context) => {
  const segments = context.params?.slug ?? [];
  const path = parseStakeSegments(segments);
  if (path) return stakingStaticProps({ path })(context);
  const legacyFrom = `/${segments.join('/')}`;
  if (!resolveLegacyRoute(legacyFrom)) return { notFound: true };
  return stakingStaticProps({ legacyFrom })(context);
};
