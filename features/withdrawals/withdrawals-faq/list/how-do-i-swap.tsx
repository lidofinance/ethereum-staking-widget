import { AccordionNavigatable } from 'shared/components/accordion-navigatable';

export const HowDoISwap: React.FC = () => {
  return (
    <AccordionNavigatable
      summary="How do I swap my stETH or wstETH?"
      id="howDoISwap"
    >
      <p>
        In the Lido interface, open Instant Swap, enter the amount, choose the
        token you want to receive, and confirm in your wallet. There&apos;s no
        withdrawal waiting period.
      </p>
    </AccordionNavigatable>
  );
};
