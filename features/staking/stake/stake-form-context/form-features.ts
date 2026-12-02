import { useCallback, useEffect, useRef } from 'react';
import type { UseFormReturn } from 'react-hook-form';
import { useRouter } from 'next/router';

import { config } from 'config';
import { TOKENS } from 'consts/tokens';
import { useDappStatus, useTokenList } from 'modules/web3';

import { useNormalizeOnChange } from '../../utils';

import { resolveQueryTokenPair } from './query-token-pair';
import { DEFAULT_TOKEN_IN, routableTokenIn } from './token-in';
import { routableTokenOut } from './token-out';
import type {
  StakeFormInputValues,
  StakeFormValidatedInputValues,
  StakeFormValidationContext,
  StakeTokenOutValue,
} from './types';

// TODO: lift into staking/utils once another form needs them

type StakeForm = UseFormReturn<
  StakeFormInputValues,
  StakeFormValidationContext,
  StakeFormValidatedInputValues
>;

/** ETH in on the default chain, stETH out when it can stake into it */
export const getStakeDefaultValues = (
  tokensOut: readonly StakeTokenOutValue[],
): StakeFormInputValues => ({
  amount: null,
  tokenIn: DEFAULT_TOKEN_IN,
  tokenOut: routableTokenOut(
    {
      tokenIn: DEFAULT_TOKEN_IN,
      tokenOut: { token: TOKENS.steth, chainId: config.defaultChain },
    },
    tokensOut,
  ),
  referral: null,
});

/**
 * tokenIn stays one some route takes: a chain switch or a link can bring an
 * unroutable one (ETH on a wrap-only L2); the resolver fixes it too
 */
export const useKeepTokenInRoutable = (
  form: StakeForm,
  tokensOut: readonly StakeTokenOutValue[],
) => {
  const normalize = useCallback(
    (values: StakeFormInputValues) =>
      routableTokenIn(values.tokenIn, tokensOut),
    [tokensOut],
  );
  useNormalizeOnChange({
    form,
    sources: ['tokenIn'],
    field: 'tokenIn',
    normalize,
  });
};

/** tokenOut stays one tokenIn can stake into; the resolver fixes it too */
export const useKeepTokenOutRoutable = (
  form: StakeForm,
  tokensOut: readonly StakeTokenOutValue[],
) => {
  const normalize = useCallback(
    (values: StakeFormInputValues) => routableTokenOut(values, tokensOut),
    [tokensOut],
  );
  useNormalizeOnChange({
    form,
    sources: ['tokenIn'],
    field: 'tokenOut',
    normalize,
  });
};

const asParam = (value: string | string[] | undefined) =>
  typeof value === 'string' ? value : undefined;

/**
 * Applies a `?chain=&tokenIn=&tokenOut=` link once, then drops the params so
 * a reload keeps the user's picks. Sets the form only, never the chain
 */
export const useQueryParamsTokenPairForm = (
  { getValues, setValue }: StakeForm,
  tokensOut: readonly StakeTokenOutValue[],
) => {
  const { isReady, query, pathname, replace } = useRouter();
  const { supportedChainIds } = useDappStatus();
  const { tokens: tokensIn } = useTokenList({ tokenList: 'stakable' });
  const isAppliedRef = useRef(false);

  useEffect(() => {
    if (!isReady || isAppliedRef.current) return;
    isAppliedRef.current = true;

    const { chain, tokenIn, tokenOut, ...rest } = query;
    const params = {
      chain: asParam(chain),
      tokenIn: asParam(tokenIn),
      tokenOut: asParam(tokenOut),
    };
    if (!params.chain && !params.tokenIn && !params.tokenOut) return;

    // shallow: the page data does not change; a cancelled route is no error
    replace({ pathname, query: rest }, undefined, {
      shallow: true,
      scroll: false,
    }).catch(() => {});

    const pair = resolveQueryTokenPair(params, {
      current: {
        tokenIn: getValues('tokenIn'),
        tokenOut: getValues('tokenOut'),
      },
      chainIds: supportedChainIds,
      tokensIn,
      tokensOut,
    });
    setValue('tokenIn', pair.tokenIn, { shouldValidate: true });
    setValue('tokenOut', pair.tokenOut, { shouldValidate: true });
  }, [
    isReady,
    query,
    pathname,
    replace,
    supportedChainIds,
    tokensIn,
    tokensOut,
    getValues,
    setValue,
  ]);
};
