import { useMemo } from 'react';

import { overrideWithQAMockEther } from 'utils/qa';

import { useAmountBannerABVariant } from './use-amount-banner-ab-variant';
import {
  AMOUNT_BANNER_THRESHOLD_1,
  AMOUNT_BANNER_THRESHOLD_2,
  AMOUNT_BANNER_LINKS,
  AMOUNT_BANNER_BODY_TEXT,
  AMOUNT_BANNER_HEADINGS,
} from './consts';
import type { AmountBannerConfig, AmountBannerCta } from './types';

const QA_AMOUNT_MOCK_KEY = 'mockAmountBannerStethBalance';
const QA_AMOUNT_THRESHOLD_1_MOCK_KEY = 'mockAmountBannerStethBalanceThreshold1';
const QA_AMOUNT_THRESHOLD_2_MOCK_KEY = 'mockAmountBannerStethBalanceThreshold2';

// from the first threshold an offer to get in touch, from the second a call
const CTAS_FROM_THRESHOLD_1: AmountBannerCta[] = [
  { text: 'Get in touch', href: AMOUNT_BANNER_LINKS.GET_IN_TOUCH },
];
const CTAS_FROM_THRESHOLD_2: AmountBannerCta[] = [
  { text: 'Contact me', href: AMOUNT_BANNER_LINKS.CONTACT_ME },
  { text: 'Book a call', href: AMOUNT_BANNER_LINKS.BOOK_A_CALL },
];

export const useAmountBanner = (
  amount: bigint | undefined,
  initialBalance?: bigint,
): AmountBannerConfig | null => {
  const variant = useAmountBannerABVariant();
  const effectiveAmount = overrideWithQAMockEther(
    amount ?? 0n,
    QA_AMOUNT_MOCK_KEY,
  );
  const threshold1 = overrideWithQAMockEther(
    AMOUNT_BANNER_THRESHOLD_1,
    QA_AMOUNT_THRESHOLD_1_MOCK_KEY,
  );
  const threshold2 = overrideWithQAMockEther(
    AMOUNT_BANNER_THRESHOLD_2,
    QA_AMOUNT_THRESHOLD_2_MOCK_KEY,
  );

  return useMemo(() => {
    if (effectiveAmount < threshold1) return null;
    // already over it before a stake: nothing new to offer
    if (initialBalance !== undefined && initialBalance >= threshold1) {
      return null;
    }
    return {
      variant,
      heading: AMOUNT_BANNER_HEADINGS[variant],
      body: AMOUNT_BANNER_BODY_TEXT,
      ctas:
        effectiveAmount >= threshold2
          ? CTAS_FROM_THRESHOLD_2
          : CTAS_FROM_THRESHOLD_1,
    };
  }, [effectiveAmount, initialBalance, threshold1, threshold2, variant]);
};
