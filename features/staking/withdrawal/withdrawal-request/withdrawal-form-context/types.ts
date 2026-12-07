import type { z } from 'zod';

import type { RoutedValidationContext } from '../../../utils';
import type { WithdrawalRouteSpec } from '../withdrawal-routes';

import type { withdrawalFormSchema } from './validation';

/** what the fields hold, e.g. `amount: bigint | null` */
export type WithdrawalFormInputValues = z.input<typeof withdrawalFormSchema>;

/** what submit gets after validation, e.g. `amount: bigint` */
export type WithdrawalFormValidatedInputValues = z.output<
  typeof withdrawalFormSchema
>;

export type WithdrawalFormValidationContext =
  RoutedValidationContext<WithdrawalRouteSpec>;
