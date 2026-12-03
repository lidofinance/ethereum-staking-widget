import { AccordionNavigatable } from 'shared/components/accordion-navigatable';

export const WhichAssets: React.FC = () => {
  return (
    <AccordionNavigatable
      summary="Which assets can I receive when using swap?"
      id="whichAssets"
    >
      <p>
        With Instant Swap, you can swap your stETH or wstETH for a range of
        supported tokens.
      </p>
    </AccordionNavigatable>
  );
};
