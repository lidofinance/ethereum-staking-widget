import type { z } from 'zod';

import type { RoutedValidationContext } from '../../utils';
import type { StakeRouteSpec } from '../stake-routes';

import type { STAKE_TOKENS_OUT } from './consts';
import type { stakeFormSchema } from './validation';

/** what the fields hold, e.g. `amount: bigint | null` */
export type StakeFormInputValues = z.input<typeof stakeFormSchema>;

/** what submit gets after validation, e.g. `amount: bigint` */
export type StakeFormValidatedInputValues = z.output<typeof stakeFormSchema>;

export type StakeTokenOut = (typeof STAKE_TOKENS_OUT)[number];

export type StakeTokenOutValue = StakeFormInputValues['tokenOut'];

/** what the resolver reads besides the routing */
export type StakeFormExtraContext = {
  /** every stake-out token on the supported chains */
  tokensOut: readonly StakeTokenOutValue[];
};

export type StakeFormValidationContext = RoutedValidationContext<
  StakeRouteSpec,
  StakeFormExtraContext
>;
