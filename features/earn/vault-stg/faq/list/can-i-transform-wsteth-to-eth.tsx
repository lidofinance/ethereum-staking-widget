import { FC } from 'react';
import { Accordion, Link } from '@lidofinance/lido-ui';
import { WITHDRAW_PATH } from 'consts/urls';

export const CanITransformWstethToEth: FC = () => {
  return (
    <Accordion summary="Can I transform my wstETH to ETH?">
      <p>
        Yes. You can transform your wstETH to ETH using the{' '}
        <Link href={WITHDRAW_PATH}>Request</Link> and{' '}
        <Link href={WITHDRAW_PATH}>Claim</Link> tabs, trading platforms{' '}
        <Link href={WITHDRAW_PATH}>on Lido Withdrawal tab</Link>, or any other
        aggregator.
      </p>
    </Accordion>
  );
};
