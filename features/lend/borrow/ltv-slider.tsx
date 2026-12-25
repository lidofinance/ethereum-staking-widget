import { Slider } from '@lidofinance/lido-app-ui';

import { formatWadPercent } from '../utils/format';
import { LTV_SLIDER_STEP, getSliderLtvSteps, toLtvSteps } from './borrow-ltv';

type LtvSliderProps = {
  /** the LTV of the position with the amount of the form */
  ltv: bigint;
  /** the highest LTV a loan can bring the position to */
  maxLtv: bigint;
  isDisabled: boolean;
  /** the LTV the slider is moved to, in the steps of `toLtvSteps` */
  onLtvChange: (ltvSteps: number) => void;
};

/** sets the loan by the LTV it brings the position to */
export const LtvSlider = ({
  ltv,
  maxLtv,
  isDisabled,
  onLtvChange,
}: LtvSliderProps) => {
  const maxSteps = toLtvSteps(maxLtv);

  return (
    <Slider
      label="Loan to Value (LTV)"
      tooltip="Ratio of borrowed value to collateral value"
      min={0}
      max={maxSteps}
      step={LTV_SLIDER_STEP}
      value={Math.min(toLtvSteps(ltv), maxSteps)}
      disabled={isDisabled}
      aria-valuetext={formatWadPercent(ltv)}
      onChange={(event) => {
        const value = Number(event.target.value);
        if (Number.isFinite(value))
          onLtvChange(getSliderLtvSteps(value, maxSteps));
      }}
      minLabel="0%"
      maxLabel={`Max ${formatWadPercent(maxLtv)}`}
      dataTestId={{ input: 'lend-borrow-ltv-slider' }}
    />
  );
};
