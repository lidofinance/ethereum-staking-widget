import { SectionTitle, SegmentedControl } from '@lidofinance/lido-app-ui';

import { useIsTransacting } from 'modules/web3';

import { AprFootnote } from './apr-footnote';
import { EarnPromo } from './earn-promo';
import { Position } from './position';
import { PrivacyNote } from './privacy-note';
import { Rewards, RewardsLinkCard } from './rewards';
import {
  STAKE_PAGES,
  STAKE_PATH,
  useStakeNavigate,
  useStakePath,
} from './routing';
import { Stake } from './stake';
import { Stats } from './stats';
import { AnimatedCard, LiquidControls, isOneOf } from './utils';
import { ClaimProvider, WithdrawalRequest } from './withdrawal';
import { Wrap, WrapLinkCard } from './wrap';

import { CardBody, LinkCards, TabsSizer, TemporaryV2Layout } from './styles';

// the staking card's tabs are pages: each its own path
const TAB_PATHS = [STAKE_PATH.stake, STAKE_PATH.withdraw] as const;
const isTabPath = isOneOf(TAB_PATHS);

const Staking = () => {
  const path = useStakePath();
  const navigate = useStakeNavigate();
  // leaving the form mid-flow would drop its next step (stake after unwrap)
  const isTransacting = useIsTransacting();
  const tabs = [
    {
      value: STAKE_PATH.stake,
      label: 'Stake',
      disabled: isTransacting && path !== STAKE_PATH.stake,
    },
    {
      value: STAKE_PATH.withdraw,
      label: 'Withdraw',
      disabled: isTransacting && path !== STAKE_PATH.withdraw,
    },
  ];

  return (
    <>
      <Stats />
      <AnimatedCard gap={12} align="center">
        <SectionTitle
          size="large"
          titleAs="h1"
          title="Liquid staking"
          action={
            <TabsSizer>
              <SegmentedControl
                aria-label="Staking action"
                items={tabs}
                value={path}
                onChange={(value) => {
                  if (isTabPath(value)) navigate(value);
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
      <LinkCards>
        <WrapLinkCard />
        <RewardsLinkCard />
      </LinkCards>
      {/* tuning panel for the card background, on stands too */}
      <LiquidControls />
    </>
  );
};

// a new path fails to compile until it has a page
const StakePageContent = () => {
  switch (useStakePath()) {
    case STAKE_PATH.stake:
    case STAKE_PATH.withdraw:
      return <Staking />;
    case STAKE_PATH.wrap:
      return <Wrap />;
    case STAKE_PATH.rewards:
      return <Rewards />;
  }
};

/** the open /stake page; under the `StakePathProvider` */
export const StakingPage = () => {
  const path = useStakePath();
  return (
    <TemporaryV2Layout $wide={STAKE_PAGES[path].layout === 'wide'}>
      <StakePageContent />
      {STAKE_PAGES[path].hasAprFootnote && <AprFootnote />}
      <PrivacyNote />
      <EarnPromo />
    </TemporaryV2Layout>
  );
};
