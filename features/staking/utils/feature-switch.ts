import { useConfig } from 'config';
import type { StakeFeaturePart } from 'config/external-config';

import { errorTexts } from './error-texts';

export type StakeFeatureSwitch = {
  isDisabled: boolean;
  /** why it is off: the remote reason, or a default; none while on */
  disabledReason?: string;
};

/**
 * A part of staking switched off remotely (`products.stake.<part>`): its
 * page stays, its action is blocked with the reason
 */
export const useStakeFeatureState = (
  part: StakeFeaturePart,
): StakeFeatureSwitch => {
  const { disabled, disabledReason } =
    useConfig().externalConfig.products.stake[part];
  return disabled
    ? {
        isDisabled: true,
        disabledReason: disabledReason ?? errorTexts.general.form.unavailable(),
      }
    : { isDisabled: false };
};
