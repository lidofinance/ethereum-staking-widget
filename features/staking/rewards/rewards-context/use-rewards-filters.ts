import { useCallback, useEffect, useState } from 'react';

import { MATOMO_CLICK_EVENTS_TYPES } from 'consts/matomo';
import { trackMatomoEvent } from 'utils/track-matomo-event';

import {
  DEFAULT_CURRENCY,
  findCurrency,
  readCurrencyCookie,
  writeCurrencyCookie,
  type Currency,
  type CurrencyId,
} from './currencies';
import type { RewardsSort } from './backend';

const CURRENCY_EVENTS = {
  usd: MATOMO_CLICK_EVENTS_TYPES.rewardsHistoricalCurrencyUSD,
  eur: MATOMO_CLICK_EVENTS_TYPES.rewardsHistoricalCurrencyEUR,
  gbp: MATOMO_CLICK_EVENTS_TYPES.rewardsHistoricalCurrencyGBP,
} as const satisfies Record<CurrencyId, MATOMO_CLICK_EVENTS_TYPES>;

type RewardsFilters = {
  /** transfers, stakes and withdrawals too, not only rewards */
  isIncludeTransfers: boolean;
  toggleIncludeTransfers: () => void;
  /** fiat at each event's day's price, not today's */
  isHistoricalPrice: boolean;
  toggleHistoricalPrice: () => void;
  currency: Currency;
  setCurrency: (id: string) => void;
  /** newest first by default */
  dateSort: RewardsSort;
  setDateSort: (sort: RewardsSort) => void;
};

/** the currency is remembered in a cookie */
export const useRewardsFilters = (): RewardsFilters => {
  const [isIncludeTransfers, setIsIncludeTransfers] = useState(false);
  const [isHistoricalPrice, setIsHistoricalPrice] = useState(true);
  const [currency, setCurrencyState] = useState<Currency>(DEFAULT_CURRENCY);
  const [dateSort, setDateSort] = useState<RewardsSort>('desc');

  // read after mount: the cookie is not there when the page is prerendered
  useEffect(() => {
    const saved = readCurrencyCookie();
    if (saved) setCurrencyState(saved);
  }, []);

  const toggleIncludeTransfers = useCallback(() => {
    trackMatomoEvent(
      isIncludeTransfers
        ? MATOMO_CLICK_EVENTS_TYPES.rewardsIncludeTransfersUncheck
        : MATOMO_CLICK_EVENTS_TYPES.rewardsIncludeTransfersCheck,
    );
    setIsIncludeTransfers(!isIncludeTransfers);
  }, [isIncludeTransfers]);

  const toggleHistoricalPrice = useCallback(() => {
    trackMatomoEvent(
      isHistoricalPrice
        ? MATOMO_CLICK_EVENTS_TYPES.rewardsHistoricalStethPriceUncheck
        : MATOMO_CLICK_EVENTS_TYPES.rewardsHistoricalStethPriceCheck,
    );
    setIsHistoricalPrice(!isHistoricalPrice);
  }, [isHistoricalPrice]);

  const setCurrency = useCallback((id: string) => {
    const next = findCurrency(id);
    if (!next) return;
    trackMatomoEvent(CURRENCY_EVENTS[next.id]);
    writeCurrencyCookie(next.id);
    setCurrencyState(next);
  }, []);

  return {
    isIncludeTransfers,
    toggleIncludeTransfers,
    isHistoricalPrice,
    toggleHistoricalPrice,
    currency,
    setCurrency,
    dateSort,
    setDateSort,
  };
};
