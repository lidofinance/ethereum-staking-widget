import { AccordionNavigatable } from 'shared/components/accordion-navigatable';
import { PARTNER_FEE_PCT } from 'modules/dexes/cowswap/consts';

export const WhatIsTheDifference: React.FC = () => {
  return (
    <AccordionNavigatable
      summary="What is the difference between withdrawal and swap?"
      id="whatIsTheDifference"
    >
      <p>
        <b>Withdrawal via Lido Withdrawals:</b>
      </p>
      <ul>
        <li>Receive ETH 1:1 for stETH (subject to protocol conditions)</li>
        <li>Two steps: request, then claim</li>
        <li>Waiting time, typically 1–5 days</li>
        <li>No protocol fees (network costs only)</li>
      </ul>
      <p>
        <b>Swap powered by CoW Swap:</b>
      </p>
      <ul>
        <li>Market rate, which may differ from 1:1</li>
        <li>Instant execution</li>
        <li>Swap for a range of tokens</li>
        <li>{PARTNER_FEE_PCT}% Lido fee, plus network costs</li>
      </ul>
    </AccordionNavigatable>
  );
};
