import { Description, Stack } from '@lidofinance/lido-app-ui';

const PARAGRAPHS = [
  '* APR/APY figures are indicative, variable, not guaranteed, and reflect current market conditions. Rates change continuously based on market utilization, i.e. the balance between supplied and borrowed assets. Capital is at risk. T&Cs apply.',
  'Lending returns and borrowing costs are indicative, may fluctuate and are influenced by both internal and external factors, including market utilization. Rates are not set, paid or guaranteed by any entity and do not create any contractual entitlement. Borrowing interest accrues continuously, and borrow positions may be liquidated or settled if the ratio of collateral to debt falls below required thresholds.',
  "Withdrawals of supplied assets are subject to available liquidity, and where it is insufficient, exits may be settled at the oracle price in borrowers' collateral, which may be of lower value than the supplied assets, reducing the borrowers' outstanding debt accordingly without any action on their part.",
  'Past performance does not guarantee future results. Users should conduct their own research, and ensure they understand the risks before participating. Capital is at risk. T&Cs apply.',
];

export const RatesDisclaimer = () => (
  <Stack gap={8}>
    {PARAGRAPHS.map((text) => (
      <Description key={text} color="secondary">
        {text}
      </Description>
    ))}
  </Stack>
);
