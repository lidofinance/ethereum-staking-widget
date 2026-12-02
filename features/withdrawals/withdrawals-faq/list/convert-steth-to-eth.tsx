import { FC } from 'react';
import { Accordion } from '@lidofinance/lido-ui';

export const ConvertSTETHtoETH: FC = () => {
  return (
    <Accordion summary="Can I convert my stETH to ETH?">
      <p>Yes, in two ways:</p>
      <ol>
        <li>
          Withdraw via Lido Withdrawals and receive ETH 1:1 (subject to protocol
          conditions) after the waiting period.
        </li>
        <li>
          Swap stETH for ETH instantly with Instant Swap, at the market rate.
        </li>
      </ol>
    </Accordion>
  );
};
