import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  type FC,
  type PropsWithChildren,
} from 'react';
import { useRouter } from 'next/router';
import type { UseFormReturn } from 'react-hook-form';

import { config } from 'config';
import { TOKENS } from 'consts/tokens';
import { useDappStatus, useTokenList } from 'modules/web3';
import {
  useQueryParamsAmountForm,
  useQueryParamsReferralForm,
} from 'shared/hooks/use-query-values-form';

import {
  createRoutedFormContext,
  isOneOf,
  useFormRouting,
  useNormalizeOnChange,
  useRoutedForm,
  useTokenFollowsChain,
} from '../../utils';
import {
  WRAP_TOKENS_IN,
  getWrapTokenOut,
  isWrapRoutable,
  wrapRouting,
  type WrapRouteSpec,
} from '../wrap-routes';

import { resolveQueryTokenIn } from './query-token-in';
import type {
  WrapFormInputValues,
  WrapFormValidatedInputValues,
  WrapFormValidationContext,
} from './types';
import { wrapFormResolver } from './validation';

const DEFAULT_VALUES: WrapFormInputValues = {
  amount: null,
  tokenIn: { token: TOKENS.steth, chainId: config.defaultChain },
  referral: null,
};

// an unroutable token (ETH without a referral staker) drops to stETH on
// its chain; the same object when unchanged, so normalization settles
const routableTokenIn = ({ tokenIn }: WrapFormInputValues) =>
  isWrapRoutable({ tokenIn }) || tokenIn.token === TOKENS.steth
    ? tokenIn
    : { token: TOKENS.steth, chainId: tokenIn.chainId };

const isWrapTokenIn = isOneOf(WRAP_TOKENS_IN);

const asParam = (value: string | string[] | undefined) =>
  typeof value === 'string' ? value : undefined;

type WrapForm = Pick<
  UseFormReturn<WrapFormInputValues>,
  'getValues' | 'setValue'
>;

/** `?chain=&tokenIn=` (e.g. `tokenIn=wsteth` for unwrap), applied once, then dropped */
const useQueryParamsTokenInForm = ({ getValues, setValue }: WrapForm) => {
  const { isReady, query, pathname, replace } = useRouter();
  const { supportedChainIds } = useDappStatus();
  const { tokens: listed } = useTokenList({ tokenList: 'wrappable' });
  const tokens = useMemo(
    () =>
      listed.flatMap(({ token, chainId }) =>
        isWrapTokenIn(token) ? [{ token, chainId }] : [],
      ),
    [listed],
  );
  const isAppliedRef = useRef(false);

  useEffect(() => {
    if (!isReady || isAppliedRef.current) return;
    isAppliedRef.current = true;

    const { chain, tokenIn, ...rest } = query;
    const params = { chain: asParam(chain), tokenIn: asParam(tokenIn) };
    if (!params.chain && !params.tokenIn) return;

    // shallow: the page data does not change; a cancelled route is no error
    replace({ pathname, query: rest }, undefined, {
      shallow: true,
      scroll: false,
    }).catch(() => {});

    setValue(
      'tokenIn',
      resolveQueryTokenIn(params, {
        current: getValues('tokenIn'),
        chainIds: supportedChainIds,
        tokens,
      }),
      { shouldValidate: true },
    );
  }, [
    isReady,
    query,
    pathname,
    replace,
    supportedChainIds,
    tokens,
    getValues,
    setValue,
  ]);
};

const { RoutedFormProvider, useRouteState, useRoutedFormContext } =
  createRoutedFormContext<
    WrapRouteSpec,
    WrapFormInputValues,
    WrapFormValidationContext,
    WrapFormValidatedInputValues
  >(wrapRouting);

/** the route state of the current values: route, max, quote, info... */
export const useWrapRouteState = useRouteState;

/** the wrap form, typed */
export const useWrapFormContext = useRoutedFormContext;

/** what comes out becomes what goes in, on the same chain */
export const useFlipWrapDirection = () => {
  const { getValues, setValue } = useWrapFormContext();
  return useCallback(() => {
    setValue('tokenIn', getWrapTokenOut(getValues('tokenIn')), {
      shouldValidate: true,
    });
  }, [getValues, setValue]);
};

/**
 * Wrap & unwrap form: tokenIn picks the route, what comes out follows from
 * it. It spans every wrap chain: the token carries its own `chainId`
 */
export const WrapFormContext: FC<PropsWithChildren> = ({ children }) => {
  const routing = useFormRouting(wrapRouting);

  const routedForm = useRoutedForm({
    routing,
    defaultValues: DEFAULT_VALUES,
    resolver: wrapFormResolver,
  });
  const { form } = routedForm;

  useTokenFollowsChain({ form, name: 'tokenIn', tokenList: 'wrappable' });
  useNormalizeOnChange({
    form,
    sources: ['tokenIn'],
    field: 'tokenIn',
    normalize: routableTokenIn,
  });
  useQueryParamsTokenInForm(form);
  useQueryParamsReferralForm(form);
  useQueryParamsAmountForm(form);

  return <RoutedFormProvider {...routedForm}>{children}</RoutedFormProvider>;
};
