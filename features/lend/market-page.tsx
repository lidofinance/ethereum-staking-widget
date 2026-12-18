import { ErrorBoundary } from 'react-error-boundary';
import { MessageBox, Stack } from '@lidofinance/lido-app-ui';

import { useDappStatus } from 'modules/web3';
import { BackLink } from 'shared/components/back-link';
import { ConnectButton, useConnectWallet } from 'shared/wallet';
import { config } from 'config';

import { GeoNotice } from './access/geo-notice';
import { requiresRegionCheck } from './access/policy';
import { useLendMarket } from './data/use-lend-market';
import { useLoanPrice } from './display';
import { LoadError, StaleNotice } from './load-status';
import { InterestRateModel } from './irm';
import { MarketOverview } from './overview';
import { Liquidations } from './overview/liquidations';
import { MarketSections } from './styles';
import { Position } from './overview/position';
import { MarketPromo } from './promo';
import { lendPath, type LendMarketId } from './routing/pages';

type Props = { id: LendMarketId; showCatalog: boolean };
const fallback = <LoadError retry={() => window.location.reload()} />;

export const MarketPage = ({ id, showCatalog }: Props) => {
  const { market, position } = useLendMarket(id);
  const { isWalletConnected, walletChainId } = useDappStatus();
  const { isWalletConnectionAllowed } = useConnectWallet();
  const price = useLoanPrice(id);
  const snapshot = market.data;
  const needsWallet = isWalletConnected
    ? walletChainId !== config.defaultChain
    : isWalletConnectionAllowed;
  const wallet = needsWallet && (
    <ConnectButton fullWidth={false} chainId={config.defaultChain} />
  );
  return (
    <MarketSections>
      <Stack gap={16}>
        {showCatalog && (
          <BackLink href={lendPath('catalog')}>Back to all markets</BackLink>
        )}
        {position.data?.banned && (
          <MessageBox variant="error">
            Borrowing has been suspended for your account. Please contact
            Support for more information.
          </MessageBox>
        )}
        <MarketPromo
          id={id}
          bottom={
            snapshot && (
              <ErrorBoundary fallback={fallback}>
                <Position
                  id={id}
                  snapshot={snapshot}
                  position={position}
                  price={price}
                />
              </ErrorBoundary>
            )
          }
        >
          {requiresRegionCheck(id) ? <GeoNotice>{wallet}</GeoNotice> : wallet}
        </MarketPromo>
        {market.isStale && <StaleNotice retry={() => void market.refetch()} />}
        {market.error ? (
          <LoadError retry={() => void market.refetch()} />
        ) : (
          <ErrorBoundary fallback={fallback}>
            <MarketOverview id={id} snapshot={snapshot} />
          </ErrorBoundary>
        )}
      </Stack>
      {snapshot && (
        <>
          <ErrorBoundary fallback={fallback}>
            <InterestRateModel id={id} snapshot={snapshot} />
          </ErrorBoundary>
          <Liquidations snapshot={snapshot} />
        </>
      )}
    </MarketSections>
  );
};
