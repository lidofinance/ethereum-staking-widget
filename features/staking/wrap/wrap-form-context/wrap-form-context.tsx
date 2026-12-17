import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  type FC,
  type PropsWithChildren,
} from 'react';
import { useSearchParams } from 'react-router';

import { config } from 'config';
import { TOKENS } from 'consts/tokens';
import { useDappStatus, useTokenList } from 'modules/web3';
import {
  useQueryParamsAmountForm,
  useQueryParamsReferralForm,
  editQueryParams,
} from 'shared/hooks/use-query-values-form';
import { getSingleQueryParam } from 'utils/get-single-query-param';
import { isOneOf } from 'utils/is-one-of';
import {
  useNormalizeOnChange,
  useTokenFollowsChain,
  type FormTokens,
} from 'shared/hook-form';

import {
  createRoutedFormContext,
  useFormRouting,
  useRoutedForm,
} from '../../utils';
import {
  WRAP_TOKENS_IN,
  getWrapTokenOut,
  isWrapRoutable,
  wrapRouting,
  type WrapRouteSpec,
} from '../wrap-routes';
import { resolveQueryTokenIn } from './query-token-in';
import { wrapFormResolver } from './validation';

import type { UseFormReturn } from 'react-hook-form';
import type {
  WrapFormInputValues,
  WrapFormValidatedInputValues,
  WrapFormValidationContext,
} from './types';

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

/** what the form takes in: every token on L1, stETH and wstETH on the wrap L2s */
export const WRAP_FORM_TOKENS: FormTokens = {
  tokenList: 'wrappable',
  filter: (tokenIn) => isWrapRoutable({ tokenIn }),
};

type WrapForm = Pick<
  UseFormReturn<WrapFormInputValues>,
  'getValues' | 'setValue'
>;

/** `?chain=&tokenIn=` (e.g. `tokenIn=wsteth` for unwrap), applied once, then dropped */
const useQueryParamsTokenInForm = ({ getValues, setValue }: WrapForm) => {
  const [searchParams, setSearchParams] = useSearchParams();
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
    if (isAppliedRef.current) return;
    isAppliedRef.current = true;

    const params = {
      chain: getSingleQueryParam(searchParams, 'chain'),
      tokenIn: getSingleQueryParam(searchParams, 'tokenIn'),
    };
    if (!params.chain && !params.tokenIn) return;

    editQueryParams(setSearchParams, { drop: ['chain', 'tokenIn'] });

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
    searchParams,
    setSearchParams,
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

  useTokenFollowsChain({ form, name: 'tokenIn', ...WRAP_FORM_TOKENS });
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
