import {
  CowSwapWidget,
  CowSwapWidgetParams,
  CowSwapWidgetProps,
  TradeType,
} from '@cowprotocol/widget-react';
import { useMemo, useRef, useState } from 'react';
import { ethAddress, isAddress, isAddressEqual } from 'viem';
import { mainnet, sepolia } from 'viem/chains';
// eslint-disable-next-line import/no-extraneous-dependencies
import { CowWidgetEvents, OnTradeParamsPayload } from '@cowprotocol/events';
import { debounce } from 'lodash';
import { Spinner, useThemeToggle } from '@lidofinance/lido-app-ui';

import { useDappStatus } from 'modules/web3';
import { LOCALE } from 'config/groups/locale';
import { trackMatomoEvent } from 'utils/track-matomo-event';

import {
  MAX_SLIPPAGE,
  PARTNER_FEE_BPS,
  MAX_PRICE_IMPACT_PERCENT,
  COWSWAP_BASE_URL,
  MAX_ORDER_AGE_MINUTES,
  TRADE_REPORT_EVENT_DEBOUNCE_MS,
  COWSWAP_WIDGET_DEFAULT_HEIGHT_PX,
} from './consts';
import {
  useCowSwapEthereumProvider,
  useCspBlocked,
  useIsGhAvailable,
  useLoadingStates,
  useRefetchBalances,
} from './hooks';
import { useTradeGuard, TradeGuardModal } from './guards/trade';
import type {
  CowswapDefaultPair,
  CowswapProfile,
  CowswapTokenList,
} from './profile';
import { createTokenPairTracker, shouldRefreshForSellToken } from './utils';
import { DexWrapper, LoaderCover } from './styles';
import { COWSWAP_WIDGET_STYLE } from './theme';

// the published list while GitHub answers, the self-hosted copy otherwise
const tokenListUrl = (list: CowswapTokenList, isGithubAvailable: boolean) =>
  isGithubAvailable && list.url
    ? list.url
    : `${window.location.origin}/${list.fallback}`;

// a widget asset: 'ETH' for native ETH, else the token address
const toWidgetAsset = (address: string) =>
  isAddress(address, { strict: false }) && isAddressEqual(address, ethAddress)
    ? 'ETH'
    : address;

// the tokens picked in the widget, as it reports them
export type CowswapTokenPair = {
  chainId?: number;
  sellToken?: string;
  buyToken?: string;
};

export type CowswapFrameProps = {
  profile: CowswapProfile;
  // subset of profile.chainIds still enabled, e.g. by the manifest
  chainIds?: readonly number[];
  // px, when the widget card is narrower than its iframe
  loaderMaxWidth?: number;
  // CSS box-shadow of the widget card, when the host block does not draw its own
  cardShadow?: string;
  // every change of the picked tokens; keep the reference stable
  onTokenPairChange?: (pair: CowswapTokenPair) => void;
};

export const CowswapFrame: React.FC<CowswapFrameProps> = ({
  profile,
  chainIds = profile.chainIds,
  loaderMaxWidth,
  cardShadow,
  onTokenPairChange,
}) => {
  const {
    appCode,
    getDefaultPair,
    tokenLists,
    analytics,
    getNetworkTxConfig,
    tokenDecimals,
    oracleFeeds,
  } = profile;

  const { address, chainId, isTestnet } = useDappStatus();
  // dapp chain if enabled, else mainnet (sepolia on testnets)
  const widgetChainId = chainIds.includes(chainId)
    ? chainId
    : isTestnet
      ? sepolia.id
      : mainnet.id;
  const networkTxConfig = getNetworkTxConfig(widgetChainId);
  // set for every enabled network by createCowswapProfile
  const defaultPair = getDefaultPair(widgetChainId);
  // shown as the error boundary fallback
  if (!networkTxConfig || !defaultPair)
    throw new Error('CoW Swap is not enabled on this network');
  const { sellTokens, feeRecipient, weth } = networkTxConfig;
  const { themeName } = useThemeToggle();
  // Fall back to self-hosted token lists if GitHub is unavailable
  const isGithubAvailable = useIsGhAvailable(tokenLists.sell.url);
  // throw on CSP violation
  useCspBlocked();

  const {
    modalState,
    handleModalClose,
    validateTrade,
    validateApproval,
    reportTradeParams,
    openTransactionGuardModal,
    openSigningErrorModal,
    rejectWrapOrUnwrap,
    startSession,
  } = useTradeGuard({
    chainId: widgetChainId,
    isTestnet,
    tokenDecimals,
    oracleFeeds,
    quoteErrorEvent: analytics.quoteError,
    weth,
  });

  // token pairs for the Matomo token dimension, kept for the order lifecycle events
  const [tokenPairs] = useState(createTokenPairTracker);

  const trackQuoteViewed = useMemo(
    () =>
      debounce(
        (payload: OnTradeParamsPayload) =>
          trackMatomoEvent(analytics.quoteViewed, {
            token: tokenPairs.pair(payload.sellToken, payload.buyToken),
          }),
        TRADE_REPORT_EVENT_DEBOUNCE_MS,
      ),
    [analytics.quoteViewed, tokenPairs],
  );

  const { provider, isProviderPending } = useCowSwapEthereumProvider({
    startSession,
    openTransactionGuardModal,
    openSigningErrorModal,
    getNetworkTxConfig,
    appCode,
  });

  // throws on loading timeout/onError; a new provider or a pending one recreates the widget
  const { isLoading, onLoaded, onError, triggerRefresh, refreshId } =
    useLoadingStates(provider ?? isProviderPending);

  const refetchBalances = useRefetchBalances();

  // a params update (theme, refresh) sets the widget's tokens: the picked ones stay;
  // a ref, so that picking a token is no params update itself
  const pickedPairRef = useRef<CowswapDefaultPair & { chainId: number }>();

  const widgetStyle =
    COWSWAP_WIDGET_STYLE[themeName === 'dark' ? 'dark' : 'light'];

  const params = useMemo<CowSwapWidgetParams>(() => {
    const picked = pickedPairRef.current;
    const pair = picked?.chainId === widgetChainId ? picked : defaultPair;
    return {
      //
      // Core options
      //
      appCode,
      standaloneMode: false,
      chainId: widgetChainId,
      baseUrl: COWSWAP_BASE_URL,

      //
      // Trading options
      //

      tradeType: TradeType.SWAP,
      enabledTradeTypes: [TradeType.SWAP],
      sell: {
        asset: pair.sell,
      },
      buy: {
        asset: pair.buy,
      },
      sellTokenLists: [tokenListUrl(tokenLists.sell, isGithubAvailable)],
      buyTokenLists: [tokenListUrl(tokenLists.buy, isGithubAvailable)],
      slippage: {
        max: MAX_SLIPPAGE,
      },
      partnerFee: {
        bps: PARTNER_FEE_BPS,
        recipient: feeRecipient,
      },
      disableTrade: {
        whenPriceImpactIsUnknown: true,
        whenPriceImpactIsHigherThan: MAX_PRICE_IMPACT_PERCENT,
      },
      disableCrossChainSwap: true,
      disableCustomRecipient: true,
      disableEIP2612Permits: true,
      disableInfiniteApprove: true,
      forcedOrderDeadline: MAX_ORDER_AGE_MINUTES,

      //
      // UI options
      //

      rootStyle: {
        width: '100%',
        height: `var(--dynamicHeight, ${COWSWAP_WIDGET_DEFAULT_HEIGHT_PX}px)`,
        // the CoW app declares no color scheme: an inherited dark one paints a white backdrop behind it
        colorScheme: 'normal',
      },

      theme: widgetStyle.palette,
      cardStyle: {
        boxShadow: cardShadow ?? 'none',
        background: widgetStyle.card,
      },
      // enables opening explorer and `powered by cowswap` links
      // ONLY safe when used with pinned IPFS cowswap UI,
      // otherwise prone to security risks during domain takeover
      // Kept enabled: the widget is expected to run a pinned build of the CoW UI, so its window-open
      // targets come from fixed content. The base URL is a configured hostname (COWSWAP_WIDGET_BASE_URL),
      // not a content-addressed one, so the pin is operational and not enforced in code.
      disableWindowOpen: false,
      disableSwitchingTokens: true,
      // wrapping ETH is blocked by the trade guard, so the banner offering it is hidden
      hideWrapBanner: true,
      hideWaitAndSave: true,
      disablePostedOrderConfirmationModal: true,
      disableTokenImport: true,
      disablePostTradeTips: true,
      hideRecentTokens: true,
      hideFavoriteTokens: true,
      disableToastMessages: true,
      disableProgressBar: false,
      // no scrollbar flash while the iframe height catches up after a remount
      disableScrollbars: true,
      sounds: {
        postOrder: null,
        orderExecuted: null,
        orderError: null,
      },
      hideBridgeInfo: false,
      hideOrdersTable: false,
      hideNetworkSelector: true,
      locale: LOCALE,

      hooks: {
        // the signer address is checked by the provider, right before each signature
        onBeforeApproval: validateApproval,
        // ETH ↔ WETH wrap/unwrap is not allowed; explain instead of failing silently
        onBeforeWrapOrUnwrap: rejectWrapOrUnwrap,
        onBeforeTrade: async (payload) => {
          if (!(await validateTrade(payload))) return false;

          trackMatomoEvent(analytics.swapStart, {
            token: tokenPairs.pair(payload.sellToken, payload.buyToken),
          });
          return true;
        },
      },
      //ignored by widget but triggers refresh
      __EXTERNAL_REFRESH_ID__: refreshId,
    };
  }, [
    appCode,
    defaultPair,
    tokenLists,
    analytics.swapStart,
    tokenPairs,
    widgetChainId,
    isGithubAvailable,
    feeRecipient,
    widgetStyle,
    cardShadow,
    refreshId,
    validateApproval,
    validateTrade,
    rejectWrapOrUnwrap,
  ]);

  const listeners: CowSwapWidgetProps['listeners'] = useMemo(() => {
    const handlers: CowSwapWidgetProps['listeners'] = [
      {
        event: CowWidgetEvents.ON_POSTED_ORDER,
        handler: ({ orderUid, inputToken, outputToken }) => {
          trackMatomoEvent(analytics.swapPosted, {
            token: tokenPairs.postedOrder(orderUid, inputToken, outputToken),
          });
        },
      },
      {
        event: CowWidgetEvents.ON_FULFILLED_ORDER,
        handler: ({ order }) => {
          void refetchBalances();
          trackMatomoEvent(analytics.swapFinish, {
            token: tokenPairs.order(order),
          });
        },
      },
      {
        event: CowWidgetEvents.ON_CANCELLED_ORDER,
        handler: ({ order }) => {
          trackMatomoEvent(analytics.swapCancel, {
            token: tokenPairs.order(order),
          });
        },
      },
      {
        event: CowWidgetEvents.ON_EXPIRED_ORDER,
        handler: ({ order }) => {
          trackMatomoEvent(analytics.swapCancel, {
            token: tokenPairs.order(order),
          });
        },
      },
      {
        event: CowWidgetEvents.ON_CHANGE_TRADE_PARAMS,
        handler: (payload: OnTradeParamsPayload) => {
          trackQuoteViewed(payload);
          // Force widget refresh to reset token selection outside the profile
          if (shouldRefreshForSellToken(payload, sellTokens)) {
            triggerRefresh();
            return;
          }
          const { chainId: pairChainId, sellToken, buyToken } = payload;
          if (pairChainId && sellToken && buyToken) {
            pickedPairRef.current = {
              chainId: pairChainId,
              sell: toWidgetAsset(sellToken.address),
              buy: toWidgetAsset(buyToken.address),
            };
          }
          onTokenPairChange?.({
            chainId: pairChainId,
            sellToken: sellToken?.address,
            buyToken: buyToken?.address,
          });
          reportTradeParams(payload);
        },
      },
    ];

    return handlers;
  }, [
    analytics,
    sellTokens,
    tokenPairs,
    trackQuoteViewed,
    refetchBalances,
    reportTradeParams,
    triggerRefresh,
    onTokenPairChange,
  ]);

  return (
    <>
      {/* the widget's height until it is ready, so the page does not grow when it mounts */}
      <DexWrapper $minHeight={isLoading ? COWSWAP_WIDGET_DEFAULT_HEIGHT_PX : 0}>
        {/* a widget created before the provider is recreated at once; that cuts its token list loading */}
        {!isProviderPending && (
          <CowSwapWidget
            // remount with the loader reset: READY fires once per widget, params updates don't recreate it
            key={`${chainId}:${address ?? ''}`}
            provider={provider}
            params={params}
            listeners={listeners}
            enableSafeSdkBridge={false}
            onLoadingError={() =>
              onError(new Error('Failed to load CoW Swap widget'))
            }
            onReady={onLoaded}
          />
        )}
        <LoaderCover $isVisible={isLoading} $maxWidth={loaderMaxWidth}>
          {isLoading && <Spinner size="lg" label="Loading the swap" />}
        </LoaderCover>
      </DexWrapper>
      <TradeGuardModal state={modalState} onClose={handleModalClose} />
    </>
  );
};
