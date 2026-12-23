import { ErrorBoundary } from 'react-error-boundary';
import { MessageBox, Stack } from '@lidofinance/lido-app-ui';

import { config } from 'config';
import { useLendMarket, useLendPosition } from 'modules/lend';
import { useDappStatus } from 'modules/web3';
import { BackLink } from 'shared/components/back-link';
import { ConnectButton, useConnectWallet } from 'shared/wallet';

import { LendGeoNotice } from './components/lend-geo-notice';
import { LoadError } from './components/load-status';
import { RatesDisclaimer } from './components/rates-disclaimer';
import { LEND_MARKET_CONTENT } from './consts';
import { InterestRateModel } from './irm/interest-rate-model';
import { Liquidations } from './overview/liquidations';
import { MarketOverview } from './overview/market-overview';
import { Position } from './overview/position';
import { MarketPromo } from './promo/market-promo';
import { lendPath } from './routing/pages';

import type { LendMarketId } from './routing/pages';

type MarketPageProps = { marketId: LendMarketId };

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
              <LendGeoNotice>{walletButton}</LendGeoNotice>
            ) : (
              walletButton
            )
          }
          bottom={
            snapshot && (
              <ErrorBoundary fallback={sectionFallback}>
                <Position marketId={marketId} snapshot={snapshot} />
              </ErrorBoundary>
            )
          }
        />
        {marketError && !snapshot ? (
          <LoadError onRetry={() => void refetch()} />
        ) : (
          <ErrorBoundary fallback={sectionFallback}>
            <MarketOverview marketId={marketId} snapshot={snapshot} />
          </ErrorBoundary>
        )}
      </Stack>
      {snapshot && (
        <>
          <ErrorBoundary fallback={sectionFallback}>
            <InterestRateModel marketId={marketId} snapshot={snapshot} />
          </ErrorBoundary>
          <Liquidations snapshot={snapshot} />
        </>
      )}
      <RatesDisclaimer />
    </Stack>
  );
};
