import { Suspense, lazy, useState } from 'react';
import { ErrorBoundary } from 'react-error-boundary';
import { Button, MessageBox, Stack } from '@lidofinance/lido-app-ui';

import { config } from 'config';
import { MATOMO_LEND_EVENTS_TYPES } from 'consts/matomo';
import { useLendMarket, useLendPosition } from 'modules/lend';
import { useDappStatus } from 'modules/web3';
import { BackLink } from 'shared/components/back-link';
import { ConnectButton, useConnectWallet } from 'shared/wallet';
import { trackMatomoEvent } from 'utils/track-matomo-event';

import { LendGeoNotice } from './components/lend-geo-notice';
import { LoadError } from './components/load-status';
import { RatesDisclaimer } from './components/rates-disclaimer';
import { LEND_MARKET_CONTENT, isLendMarketTracked } from './consts';
import { useLendGeoNoticeState } from './hooks/use-lend-geo-notice-state';

import { AmountHistory, RateHistory } from './history/market-history';
import { InterestRateModel } from './irm/interest-rate-model';
import { Liquidations } from './overview/liquidations';
import { MarketOverview } from './overview/market-overview';
import { Position } from './overview/position';
import { MarketPromo } from './promo/market-promo';
import { lendPath } from './routing/pages';
import { Transactions } from './transactions/transactions';

import lendStyles from './lend.module.css';

import type { ManagePositionTab } from './manage-position';
import type { LendMarketId } from './routing/pages';

type MarketPageProps = { marketId: LendMarketId };

const ManagePositionModal = lazy(() => import('./manage-position'));

const HERO_EVENTS = {
  lend: MATOMO_LEND_EVENTS_TYPES.lendEthHeroLend,
  withdraw: MATOMO_LEND_EVENTS_TYPES.lendEthHeroWithdraw,
} as const satisfies Record<ManagePositionTab, string>;

const reloadPage = () => window.location.reload();
const sectionFallback = <LoadError onRetry={reloadPage} />;

/** `/lend/markets/:id`: the market's figures and the account's position */
export const MarketPage = ({ marketId }: MarketPageProps) => {
  const {
    data: snapshot,
    error: marketError,
    refetch,
  } = useLendMarket(marketId);
  const { data: position } = useLendPosition(marketId);
  const { isWalletConnected, walletChainId } = useDappStatus();
  const { isWalletConnectionAllowed } = useConnectWallet();
  const { requiresRegionCheck } = LEND_MARKET_CONTENT[marketId];

  // the position is read on the default chain
  const needsWallet = isWalletConnected
    ? walletChainId !== config.defaultChain
    : isWalletConnectionAllowed;
  const walletButton = needsWallet && (
    <ConnectButton fullWidth={false} chainId={config.defaultChain} />
  );

  const [managePositionTab, setManagePositionTab] =
    useState<ManagePositionTab>();
  // the forms are a chunk of their own, loaded on the first open
  const [hasOpenedManagePosition, setHasOpenedManagePosition] = useState(false);
  const openManagePosition = (tab: ManagePositionTab) => {
    if (isLendMarketTracked(marketId)) trackMatomoEvent(HERO_EVENTS[tab]);
    setHasOpenedManagePosition(true);
    setManagePositionTab(tab);
  };
  // the region check closes new deposits; a withdrawal stays open
  const geoNoticeState = useLendGeoNoticeState();
  const isLendAvailable = !requiresRegionCheck || geoNoticeState === null;

  // the forms need a wallet on the chain of the market
  const canUseForms = !needsWallet && isWalletConnected;
  const heroActions =
    walletButton ||
    (canUseForms && (
      <Button
        onClick={() => openManagePosition('lend')}
        data-testid="lend-open-deposit"
      >
        Lend
      </Button>
    ));

  return (
    <Stack gap={40}>
      <Stack gap={16}>
        <BackLink href={lendPath('catalog')}>Back to all markets</BackLink>
        {position?.banned && (
          <MessageBox variant="error">
            Borrowing has been suspended for your account. Please contact
            Support for more information.
          </MessageBox>
        )}
        <MarketPromo
          marketId={marketId}
          layout="market"
          actions={
            requiresRegionCheck ? (
              <LendGeoNotice>{heroActions}</LendGeoNotice>
            ) : (
              heroActions
            )
          }
          bottom={
            snapshot && (
              <ErrorBoundary fallback={sectionFallback}>
                <Position
                  marketId={marketId}
                  snapshot={snapshot}
                  onWithdraw={
                    canUseForms
                      ? () => openManagePosition('withdraw')
                      : undefined
                  }
                />
              </ErrorBoundary>
            )
          }
        />
        {marketError && !snapshot ? (
          <LoadError onRetry={() => void refetch()} />
        ) : (
          <Stack gap={16} className={lendStyles.sectionInset}>
            <ErrorBoundary fallback={sectionFallback}>
              <MarketOverview marketId={marketId} snapshot={snapshot} />
            </ErrorBoundary>
            {snapshot && (
              <ErrorBoundary fallback={sectionFallback}>
                <AmountHistory marketId={marketId} snapshot={snapshot} />
              </ErrorBoundary>
            )}
          </Stack>
        )}
      </Stack>
      {snapshot && (
        <Stack gap={40} className={lendStyles.sectionInset}>
          <ErrorBoundary fallback={sectionFallback}>
            <RateHistory marketId={marketId} />
          </ErrorBoundary>
          <ErrorBoundary fallback={sectionFallback}>
            <InterestRateModel marketId={marketId} snapshot={snapshot} />
          </ErrorBoundary>
          <Liquidations snapshot={snapshot} />
          <ErrorBoundary fallback={sectionFallback}>
            <Transactions marketId={marketId} snapshot={snapshot} />
          </ErrorBoundary>
        </Stack>
      )}
      <RatesDisclaimer />
      {hasOpenedManagePosition && (
        <Suspense fallback={null}>
          <ManagePositionModal
            marketId={marketId}
            tab={managePositionTab}
            onTabChange={setManagePositionTab}
            isLendAvailable={isLendAvailable}
            onClose={() => setManagePositionTab(undefined)}
          />
        </Suspense>
      )}
    </Stack>
  );
};
