import { useState } from 'react';
import { ErrorBoundary } from 'react-error-boundary';
import { Button, MessageBox, Stack } from '@lidofinance/lido-app-ui';

import { config } from 'config';
import { MATOMO_LEND_EVENTS_TYPES } from 'consts/matomo';
import { useLendMarket, useLendPosition } from 'modules/lend';
import { useDappStatus } from 'modules/web3';
import { BackLink } from 'shared/components/back-link';
import { lazyWithReload } from 'shared/missing-chunk';
import { Collapse } from 'shared/motion';
import { ConnectButton, useConnectWallet } from 'shared/wallet';
import { trackMatomoEvent } from 'utils/track-matomo-event';

import { FormModalBoundary } from './components/form-modal-boundary';
import { LendGeoNotice } from './components/lend-geo-notice';
import { LoadError } from './components/load-status';
import { RatesDisclaimer } from './components/rates-disclaimer';
import { LEND_MARKET_CONTENT, isLendMarketTracked } from './consts';
import { useLendGeoNoticeState } from './hooks/use-lend-geo-notice-state';

import { AmountHistory, RateHistory } from './history/market-history';
import { InterestRateModel } from './irm/interest-rate-model';
import { Risks } from './overview/risks';
import { MarketOverview } from './overview/market-overview';
import { Position, PositionPanel } from './overview/position';
import { MarketPromo } from './promo/market-promo';
import { lendPath } from './routing/pages';
import { Transactions } from './transactions/transactions';
import { useTransactionsFilter } from './transactions/use-transactions-filter';
import { getLendHeroAction } from './utils/hero-action';

import lendStyles from './lend.module.css';

import type { ManagePositionTab } from './manage-position';
import type { LendMarketId } from './routing/pages';

type MarketPageProps = { marketId: LendMarketId };

const ManagePositionModal = lazyWithReload(() => import('./manage-position'));

const ManageCollateralModal = lazyWithReload(
  () => import('./manage-collateral'),
);

const BorrowModal = lazyWithReload(() => import('./borrow'));

const RepayModal = lazyWithReload(() => import('./repay'));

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
  const { isWalletConnected, isWalletResolving, walletChainId } =
    useDappStatus();
  const { isWalletConnectionAllowed } = useConnectWallet();
  const { requiresRegionCheck } = LEND_MARKET_CONTENT[marketId];

  // the position and the forms are on the default chain
  const heroAction = getLendHeroAction({
    isWalletResolving,
    isWalletConnected,
    isOnMarketChain: walletChainId === config.defaultChain,
    isWalletConnectionAllowed,
  });

  const [managePositionTab, setManagePositionTab] =
    useState<ManagePositionTab>();
  // the forms are a chunk of their own, loaded on the first open
  const [hasOpenedManagePosition, setHasOpenedManagePosition] = useState(false);
  const openManagePosition = (tab: ManagePositionTab) => {
    if (isLendMarketTracked(marketId)) trackMatomoEvent(HERO_EVENTS[tab]);
    setHasOpenedManagePosition(true);
    setManagePositionTab(tab);
  };
  // loaded on the first open, as the forms of the lender
  const [hasOpenedCollateral, setHasOpenedCollateral] = useState(false);
  const [isCollateralOpen, setIsCollateralOpen] = useState(false);
  const showManageCollateral = () => {
    setHasOpenedCollateral(true);
    setIsCollateralOpen(true);
  };
  const openManageCollateral = () => {
    if (isLendMarketTracked(marketId))
      trackMatomoEvent(MATOMO_LEND_EVENTS_TYPES.lendEthHeroManageCollateral);
    showManageCollateral();
  };
  const [hasOpenedRepay, setHasOpenedRepay] = useState(false);
  const [isRepayOpen, setIsRepayOpen] = useState(false);
  const openRepay = () => {
    if (isLendMarketTracked(marketId))
      trackMatomoEvent(MATOMO_LEND_EVENTS_TYPES.lendEthHeroRepay);
    setHasOpenedRepay(true);
    setIsRepayOpen(true);
  };
  const [hasOpenedBorrow, setHasOpenedBorrow] = useState(false);
  const [isBorrowOpen, setIsBorrowOpen] = useState(false);
  const openBorrow = () => {
    if (isLendMarketTracked(marketId))
      trackMatomoEvent(MATOMO_LEND_EVENTS_TYPES.lendEthHeroBorrow);
    setHasOpenedBorrow(true);
    setIsBorrowOpen(true);
  };
  const {
    filter: transactionsFilter,
    setFilter: setTransactionsFilter,
    showAccountTransactions,
  } = useTransactionsFilter();
  const viewAccountTransactions = () => {
    if (isLendMarketTracked(marketId))
      trackMatomoEvent(MATOMO_LEND_EVENTS_TYPES.lendEthHeroTransactions);
    showAccountTransactions();
  };
  // the region check closes new deposits and new collateral; a withdrawal stays open
  const geoNoticeState = useLendGeoNoticeState();
  const isLendAvailable = !requiresRegionCheck || geoNoticeState === null;

  const canUseForms = heroAction === 'lend';
  const formButtons = (
    <Stack direction="row" gap={12} wrap>
      <Button
        onClick={() => openManagePosition('lend')}
        data-testid="lend-open-deposit"
      >
        Lend
      </Button>
      <Button
        variant="outline"
        onClick={openBorrow}
        data-testid="lend-open-borrow"
      >
        Borrow
      </Button>
    </Stack>
  );
  const heroActions = {
    wallet: <ConnectButton fullWidth={false} chainId={config.defaultChain} />,
    lend: formButtons,
    // keeps the place of the buttons, so the hero does not change its height
    pending: <div className={lendStyles.placeholder}>{formButtons}</div>,
    none: null,
  }[heroAction];

  return (
    <Stack gap={40}>
      <Stack gap={16}>
        <BackLink href={lendPath('catalog')}>Back to all markets</BackLink>
        <Collapse
          open={!!position?.banned}
          gapAfter="var(--lido-app-ui-space-16)"
        >
          <MessageBox variant="error">
            Borrowing has been suspended for your account. Please contact
            Support for more information.
          </MessageBox>
        </Collapse>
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
              <ErrorBoundary
                fallback={<PositionPanel>{sectionFallback}</PositionPanel>}
              >
                <Position
                  marketId={marketId}
                  snapshot={snapshot}
                  onWithdraw={
                    canUseForms
                      ? () => openManagePosition('withdraw')
                      : undefined
                  }
                  onManageCollateral={
                    canUseForms ? openManageCollateral : undefined
                  }
                  onRepay={canUseForms ? openRepay : undefined}
                  onViewTransactions={viewAccountTransactions}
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
              <div className={lendStyles.appear}>
                <ErrorBoundary fallback={sectionFallback}>
                  <AmountHistory marketId={marketId} snapshot={snapshot} />
                </ErrorBoundary>
              </div>
            )}
          </Stack>
        )}
      </Stack>
      {snapshot && (
        <Stack
          gap={40}
          className={`${lendStyles.sectionInset} ${lendStyles.appear}`}
        >
          <ErrorBoundary fallback={sectionFallback}>
            <RateHistory marketId={marketId} />
          </ErrorBoundary>
          <ErrorBoundary fallback={sectionFallback}>
            <InterestRateModel marketId={marketId} snapshot={snapshot} />
          </ErrorBoundary>
          <ErrorBoundary fallback={sectionFallback}>
            <Risks marketId={marketId} snapshot={snapshot} />
          </ErrorBoundary>
          <ErrorBoundary fallback={sectionFallback}>
            <Transactions
              marketId={marketId}
              snapshot={snapshot}
              filter={transactionsFilter}
              onFilterChange={setTransactionsFilter}
            />
          </ErrorBoundary>
        </Stack>
      )}
      <RatesDisclaimer />
      {hasOpenedCollateral && (
        <FormModalBoundary openingKey={isCollateralOpen}>
          <ManageCollateralModal
            marketId={marketId}
            // closes when the forms stop being available
            isOpen={isCollateralOpen && canUseForms}
            isSupplyAvailable={isLendAvailable}
            onClose={() => setIsCollateralOpen(false)}
          />
        </FormModalBoundary>
      )}
      {hasOpenedRepay && (
        <FormModalBoundary openingKey={isRepayOpen}>
          <RepayModal
            marketId={marketId}
            // closes when the forms stop being available
            isOpen={isRepayOpen && canUseForms}
            onClose={() => setIsRepayOpen(false)}
          />
        </FormModalBoundary>
      )}
      {hasOpenedBorrow && (
        <FormModalBoundary openingKey={isBorrowOpen}>
          <BorrowModal
            marketId={marketId}
            // closes when the forms or the market stop being available
            isOpen={isBorrowOpen && canUseForms && isLendAvailable}
            onClose={() => setIsBorrowOpen(false)}
            onSupplyCollateral={() => {
              setIsBorrowOpen(false);
              showManageCollateral();
            }}
          />
        </FormModalBoundary>
      )}
      {hasOpenedManagePosition && (
        <FormModalBoundary openingKey={managePositionTab !== undefined}>
          <ManagePositionModal
            marketId={marketId}
            tab={managePositionTab}
            onTabChange={setManagePositionTab}
            isLendAvailable={isLendAvailable}
            onClose={() => setManagePositionTab(undefined)}
          />
        </FormModalBoundary>
      )}
    </Stack>
  );
};
