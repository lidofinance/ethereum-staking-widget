import { useConfig } from 'config';
import { TOKENS } from 'consts/tokens';

import { STAKE_PATH } from '../routing';
import { useStakeFeatureState } from '../utils';

type WrapPromoTokenIn = typeof TOKENS.steth | typeof TOKENS.wsteth;

/** Wrap as other features promote it: whether it is offered, its page for a token to convert */
export const useWrapPromo = () => {
  const isStakeOn = !useConfig().externalConfig.products.stake.disabled;
  const isWrapOn = !useStakeFeatureState('wrap').isDisabled;
  return {
    isAvailable: isStakeOn && isWrapOn,
    getHref: (chainId: number, tokenIn: WrapPromoTokenIn) =>
      `${STAKE_PATH.wrap}?chain=${chainId}&tokenIn=${tokenIn}`,
  };
};
