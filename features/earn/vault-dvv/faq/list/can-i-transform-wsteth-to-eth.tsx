import { FC } from 'react';
import { Body } from '@lidofinance/lido-app-ui';

import { FaqItem } from 'shared/faq';
import { WITHDRAW_PATH } from 'consts/urls';
import { LocalLink } from 'shared/components/local-link';

export const CanITransformWstethToEth: FC = () => {
  return (
    <FaqItem
      id="can-i-transform-wsteth-to-eth"
      title="Can I transform my wstETH to ETH?"
    >
      <Body>
        Yes. You can transform your wstETH to ETH using the{' '}
        <LocalLink href={WITHDRAW_PATH}>Request</LocalLink> and{' '}
        <LocalLink href={WITHDRAW_PATH}>Claim</LocalLink> tabs, trading
        platforms on{' '}
        <LocalLink href={WITHDRAW_PATH}>Lido Withdrawal tab</LocalLink>, or any
        other aggregator.
      </Body>
    </FaqItem>
  );
};
