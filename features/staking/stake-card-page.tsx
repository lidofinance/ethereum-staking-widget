import { useMatch } from 'react-router';
import { SegmentedControl } from '@lidofinance/lido-app-ui';

import { useLocalNavigate } from 'shared/components/local-link';
import { isOneOf } from 'utils/is-one-of';

import { Position } from './position';
import { RewardsLinkCard } from './rewards/link-card';
import { STAKE_PATH } from './routing';
import { ExploreEarnBanner } from './banners';
import { Stake } from './stake';
import { Stats } from './stats';
import { AnimatedCard } from './utils';
import { ClaimProvider, WithdrawalRequest } from './withdrawal';
import { WrapLinkCard } from './wrap/link-card';
import { StakingPage } from './staking-layout';
import { CardBody, CardTitle, LinkCards, TabsSizer } from './styles';

// the staking card's tabs are pages: each its own path
const TAB_PATHS = [STAKE_PATH.stake, STAKE_PATH.withdraw] as const;
const isTabPath = isOneOf(TAB_PATHS);
const TABS = [
  {
    value: STAKE_PATH.stake,
    label: 'Stake',
    dataTestId: { root: 'stakeTab' },
  },
  {
    value: STAKE_PATH.withdraw,
    label: 'Withdraw',
    dataTestId: { root: 'withdrawTab' },
  },
];

/** `/` and `/stake/withdraw`: the staking card, its tabs are the two paths */
export const StakeCardPage = () => {
  // the one page behind two paths: the path picks the tab
  const path = useMatch(STAKE_PATH.withdraw)
    ? STAKE_PATH.withdraw
    : STAKE_PATH.stake;
  const navigate = useLocalNavigate();

  return (
    <StakingPage title={path === STAKE_PATH.withdraw ? 'Withdraw' : 'Stake'}>
      <Stats />
      <AnimatedCard gap={12} align="center">
        <CardTitle
          size="large"
          titleAs="h1"
          title="Liquid staking"
          dataTestId={{ title: 'stakingTitle' }}
          action={
            <TabsSizer>
              <SegmentedControl
                aria-label="Staking action"
                items={TABS}
                value={path}
                onChange={(value) => {
                  if (isTabPath(value)) void navigate(value, { scroll: false });
                }}
              />
            </TabsSizer>
          }
        />
        {/* the claim state spans the card: the request's success opens its modal */}
        <ClaimProvider>
          <CardBody>
            <Position />
            {path === STAKE_PATH.withdraw ? <WithdrawalRequest /> : <Stake />}
          </CardBody>
        </ClaimProvider>
      </AnimatedCard>
      <ExploreEarnBanner />
      <LinkCards>
        <WrapLinkCard />
        <RewardsLinkCard />
      </LinkCards>
    </StakingPage>
  );
};
