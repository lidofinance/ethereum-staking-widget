import { FC } from 'react';
import { Accordion } from '@lidofinance/lido-ui';

export const ConvertWSTETHtoETH: FC = () => {
  return (
    <Accordion summary="Can I convert my wstETH to ETH?">
      <p>Yes, in two ways:</p>
      <ol>
        <li>
          Withdraw via Lido Withdrawals. Your wstETH is first unwrapped to
          stETH, so the withdrawal request is denominated in stETH.
        </li>
        <li>
          Swap wstETH for ETH instantly with Instant Swap, at the market rate.
        </li>
      </ol>
    </Accordion>
  );
};
