import { FC } from 'react';
import { Link } from '@lidofinance/lido-ui';
import { FaqItem } from 'features/earn/shared/faq';
import { WITHDRAW_PATH } from 'consts/urls';

export const CanITransformWstethToEth: FC = () => {
  return (
    <FaqItem summary="Can I transform my wstETH to ETH?">
      <p>
        Yes. You can transform your wstETH to ETH using the{' '}
        <Link href={WITHDRAW_PATH}>Request</Link> and{' '}
        <Link href={WITHDRAW_PATH}>Claim</Link> tabs, trading platforms{' '}
        <Link href={WITHDRAW_PATH}>on Lido Withdrawal tab</Link>, or any other
        aggregator.
      </p>
    </FaqItem>
  );
};
