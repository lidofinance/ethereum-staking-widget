import { AccordionNavigatable } from 'shared/components/accordion-navigatable';

export const WhatAreMyOptions: React.FC = () => {
  return (
    <AccordionNavigatable
      summary="What are my options to exit staking?"
      id="whatAreMyOptions"
    >
      <p>You can exit your staked position in two ways:</p>
      <ol>
        <li>
          <b>Withdraw</b> — unstake via Lido Withdrawals and receive ETH 1:1
          (subject to protocol conditions) after the withdrawal waiting period.
        </li>
        <li>
          <b>Swap</b> — instantly swap your stETH or wstETH for other tokens
          with Instant Swap, powered by CoW Swap.
        </li>
      </ol>
    </AccordionNavigatable>
  );
};
