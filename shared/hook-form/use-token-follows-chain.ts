import { useEffect, useRef } from 'react';

import {
  useDappStatus,
  useTokenList,
  type PositionTokenList,
} from 'modules/web3';
import { pickTokenOnChain, type TokenOnChain } from 'utils/token-on-chain';

import type {
  FieldPathByValue,
  FieldValues,
  PathValue,
  UseFormReturn,
} from 'react-hook-form';

type UseTokenFollowsChainArgs<T extends FieldValues> = {
  form: Pick<UseFormReturn<T>, 'getValues' | 'setValue'>;
  name: FieldPathByValue<T, TokenOnChain>;
  tokenList: PositionTokenList;
};

/**
 * A token field follows a chain change. It never requests a chain itself
 * (only user picks do), so the two cannot loop.
 */
export const useTokenFollowsChain = <T extends FieldValues>({
  form: { getValues, setValue },
  name,
  tokenList,
}: UseTokenFollowsChainArgs<T>) => {
  const { chainId } = useDappStatus();
  const { tokens } = useTokenList({ tokenList });
  // a ref: balance re-sorts alone do not rerun this
  const tokensRef = useRef(tokens);
  tokensRef.current = tokens;

  useEffect(() => {
    const current = getValues(name) as TokenOnChain;
    if (current.chainId === chainId) return;
    const next = pickTokenOnChain(tokensRef.current, current, chainId);
    if (next) {
      setValue(name, next as PathValue<T, typeof name>, {
        shouldValidate: true,
      });
    }
  }, [chainId, getValues, setValue, name]);
};
