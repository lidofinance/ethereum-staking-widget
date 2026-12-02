import { FC } from 'react';
import { Accordion } from '@lidofinance/lido-ui';
import { WITHDRAW_PATH } from 'consts/urls';
import { LocalLink } from 'shared/components/local-link';

export const CanITransformWstethToEth: FC = () => {
  return (
    <Accordion summary="Can I transform my wstETH to ETH?">
      <p>
        Yes. You can transform your wstETH to ETH using the{' '}
        <LocalLink href={WITHDRAW_PATH}>Request</LocalLink> and{' '}
        <LocalLink href={WITHDRAW_PATH}>Claim</LocalLink> tabs, trading
        platforms on{' '}
        <LocalLink href={WITHDRAW_PATH}>Lido Withdrawal tab</LocalLink>, or any
        other aggregator.
      </p>
    </Accordion>
  );
};
