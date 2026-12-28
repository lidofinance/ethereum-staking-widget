import {
  CowSwapWidget,
  CowSwapWidgetParams,
  CowSwapWidgetProps,
  TradeType,
} from '@cowprotocol/widget-react';
import { useCallback, useMemo, useRef, useState } from 'react';
import { ethAddress, isAddress, isAddressEqual } from 'viem';
// eslint-disable-next-line import/no-extraneous-dependencies
import { CowWidgetEvents, OnTradeParamsPayload } from '@cowprotocol/events';
import debounce from 'lodash/debounce';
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
  COWSWAP_CARD_RADIUS_PX,
} from './consts';
import {
  useCowSwapEthereumProvider,
  useCspBlocked,
  useIsGhAvailable,
  useLoadingStates,
  useRefetchBalances,
} from './hooks';
import { useTradeGuard, TradeGuardModal } from './guards/trade';
import { SignedOrderModal, useSignedOrderModal } from './guards/signed-order';
import type {
  CowswapDefaultPair,
  CowswapProfile,
  CowswapTokenList,
} from './profile';
import {
  createTokenPairTracker,
  getWidgetChainId,
  resolveTradeParamsChange,
} from './utils';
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
  // CSS box-shadow of the widget card, when the host block does not draw its own; drawn around the iframe
  cardShadow?: string;
  // every change of the picked tokens; keep the reference stable
  onTokenPairChange?: (pair: CowswapTokenPair) => void;
  // the widget's network selector: switches the app's chain among `chainIds`
  canSwitchNetwork?: boolean;
};

export const CowswapFrame: React.FC<CowswapFrameProps> = ({
  profile,
  chainIds = profile.chainIds,
  loaderMaxWidth,
  cardShadow,
  onTokenPairChange,
  canSwitchNetwork = false,
}) => {
  const {
    appCode,
    getDefaultPair,
    tokenLists,
    analytics,
    getNetworkTxConfig,
    tokenDecimals,
    oracleFeeds,
    prioritizedTokens,
  } = profile;

  const { address, chainId, isTestnet, supportedChainIds, requestChangeChain } =
    useDappStatus();
  const widgetChainId = getWidgetChainId({ chainId, chainIds, isTestnet });
  const networkTxConfig = getNetworkTxConfig(widgetChainId);
  // set for every enabled network by createCowswapProfile
  const defaultPair = getDefaultPair(widgetChainId);
  // shown as the error boundary fallback
  if (!networkTxConfig || !defaultPair)
    throw new Error('CoW Swap is not enabled on this network');
  const { sellTokens, feeRecipient, weth } = networkTxConfig;
  // the chains the selector may switch to; a wallet that cannot switch keeps one
  const switchableChainIds = useMemo(
    () =>
      canSwitchNetwork
        ? chainIds.filter((id) => supportedChainIds.includes(id))
        : [],
    [canSwitchNetwork, chainIds, supportedChainIds],
  );
  const switchChain = useCallback(
    async (targetChainId: number) => {
      if (!switchableChainIds.includes(targetChainId)) {
        throw new Error(`Swap is not available on chain ${targetChainId}`);
      }
      // the app moves only with the wallet; the widget remounts on its new chain
      const isSwitched = await requestChangeChain(targetChainId, {
        forceChainStateChange: false,
      });
      if (!isSwitched) throw new Error('The wallet did not switch');
    },
    [switchableChainIds, requestChangeChain],
  );
  const hasNetworkSelector = switchableChainIds.length > 1;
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

  const signedOrderModal = useSignedOrderModal(analytics);

  const { provider, isProviderPending } = useCowSwapEthereumProvider({
    startSession,
    openTransactionGuardModal,
    openSigningErrorModal,
    signedOrderModal: signedOrderModal.controls,
    getNetworkTxConfig,
    appCode,
    switchChain: canSwitchNetwork ? switchChain : undefined,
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
  // one widget per chain and account
  const widgetKey = `${chainId}:${address ?? ''}`;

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
      prioritizedTokens,
      sellTokenLists: [tokenListUrl(tokenLists.sell, isGithubAvailable)],
      // the networks the token pickers list: ours to sell from, only the sell one to buy on (no bridge targets);
      // the CoW app needs to be v4.0.0 or later to read them
      ...(hasNetworkSelector && {
        sellTokensFilter: { selectableChainIds: switchableChainIds },
        buyTokensFilter: { selectableChainIds: [widgetChainId] },
      }),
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
      // the token picker lists networks only with bridging on; a bridged order fails the signing checks
      disableCrossChainSwap: !hasNetworkSelector,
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
        // the token and network lists cover the whole iframe with their own corners (20px, square): clipped to the card's
        borderRadius: `${COWSWAP_CARD_RADIUS_PX}px`,
        overflow: 'hidden',
        // inside the iframe the clip would cut it
        boxShadow: cardShadow ?? 'none',
      },
      // no space under the card (the app keeps it for the card's shadow): the iframe ends at the card
      bodyWrapperStyle: { paddingBottom: 0 },

      theme: widgetStyle.palette,
      cardStyle: {
        boxShadow: 'none',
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
      hideNetworkSelector: !hasNetworkSelector,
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
      // ignored by the widget: a change sends the params again; a new widget opens on the pair picked last
      __EXTERNAL_REFRESH_ID__: `${refreshId}:${widgetKey}`,
    };
  }, [
    appCode,
    defaultPair,
    tokenLists,
    prioritizedTokens,
    analytics.swapStart,
    tokenPairs,
    widgetChainId,
    isGithubAvailable,
    feeRecipient,
    widgetStyle,
    cardShadow,
    hasNetworkSelector,
    switchableChainIds,
    widgetKey,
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
          const { chainId: pairChainId, sellToken, buyToken } = payload;
          const action = resolveTradeParamsChange(payload, {
            widgetChainId,
            switchableChainIds,
            hasProvider: !!provider,
            sellTokens,
          });
          if (action === 'refresh') {
            triggerRefresh();
            return;
          }
          if (action === 'follow') {
            if (!pairChainId) return;
            // a connected wallet that declines the switch keeps the app's chain
            void requestChangeChain(pairChainId, {
              forceChainStateChange: !address,
            }).then((isSwitched) => {
              if (!isSwitched) triggerRefresh();
            });
            return;
          }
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
    provider,
    address,
    widgetChainId,
    switchableChainIds,
    requestChangeChain,
  ]);

  return (
    <>
      {/* the widget's height until it is ready, so the page does not grow when it mounts */}
      <DexWrapper $minHeight={isLoading ? COWSWAP_WIDGET_DEFAULT_HEIGHT_PX : 0}>
        {/* a widget created before the provider is recreated at once; that cuts its token list loading */}
        {!isProviderPending && (
          <CowSwapWidget
            // remount with the loader reset: READY fires once per widget, params updates don't recreate it
            key={widgetKey}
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
      <SignedOrderModal
        state={signedOrderModal.state}
        onClose={signedOrderModal.close}
        onRetry={signedOrderModal.retry}
        onSubmitAnyway={signedOrderModal.submitAnyway}
      />
    </>
  );
};
