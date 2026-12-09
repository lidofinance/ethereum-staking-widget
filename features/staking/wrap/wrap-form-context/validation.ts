import { z } from 'zod';

import { requiredAmount, tokenOnChain } from 'shared/validation';

import { buildRoutedFormResolver } from '../../utils';
import {
  WRAP_TOKENS_IN,
  wrapRouting,
  type WrapRouteSpec,
} from '../wrap-routes';

import type {
  WrapFormInputValues,
  WrapFormValidatedInputValues,
} from './types';

/**
 * Shape of the form and the source of its types: `amount` is null while
 * the field is empty and a bigint once validated
 */
export const wrapFormSchema = z.object({
  amount: requiredAmount(),
  tokenIn: tokenOnChain(WRAP_TOKENS_IN),
  referral: z.string().nullable(),
});

export const wrapFormResolver = buildRoutedFormResolver<
  WrapFormInputValues,
  WrapFormValidatedInputValues,
  WrapRouteSpec
>({
  routing: wrapRouting,
  // hidden field for errors that belong to no field (wallet, network)
  fallbackField: 'referral',
  // the form's shape; the picked route's checks follow
  schema: wrapFormSchema,
});
