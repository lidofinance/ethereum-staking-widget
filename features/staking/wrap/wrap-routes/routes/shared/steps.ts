import { WETH_UNWRAP_STEP } from '../../../../utils';

/**
 * A preparation when needed (WETH unwrap or approval), then the conversion,
 * always last
 */
export const WRAP_STEP = {
  unwrap: WETH_UNWRAP_STEP,
  approve: 'approve',
  convert: 'convert',
} as const;
