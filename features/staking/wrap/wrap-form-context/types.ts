import type { z } from 'zod';

import type { RoutedValidationContext } from '../../utils';
import type { WrapRouteSpec } from '../wrap-routes';

import type { wrapFormSchema } from './validation';

/** what the fields hold, e.g. `amount: bigint | null` */
export type WrapFormInputValues = z.input<typeof wrapFormSchema>;

/** what submit gets after validation, e.g. `amount: bigint` */
export type WrapFormValidatedInputValues = z.output<typeof wrapFormSchema>;

export type WrapFormValidationContext = RoutedValidationContext<WrapRouteSpec>;
