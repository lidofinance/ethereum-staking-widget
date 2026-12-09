import { FC } from 'react';
import { Body, TextLink } from '@lidofinance/lido-app-ui';

import { FaqItem } from 'shared/faq';
import { WITHDRAW_PATH } from 'consts/urls';

export const CanITransformWstethToEth: FC = () => {
  return (
    <FaqItem
      id="can-i-transform-wsteth-to-eth"
      title="Can I transform my wstETH to ETH?"
    >
      <Body>
        Yes. You can transform your wstETH to ETH using the{' '}
        <TextLink size="inherit" href={WITHDRAW_PATH}>
          Request
        </TextLink>{' '}
        and{' '}
        <TextLink size="inherit" href={WITHDRAW_PATH}>
          Claim
        </TextLink>{' '}
        tabs, trading platforms{' '}
        <TextLink size="inherit" href={WITHDRAW_PATH}>
          on Lido Withdrawal tab
        </TextLink>
        , or any other aggregator.
      </Body>
    </FaqItem>
  );
};
