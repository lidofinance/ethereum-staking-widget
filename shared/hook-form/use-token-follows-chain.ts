import { useEffect, useMemo, useRef } from 'react';

import { useDappStatus, useTokenList } from 'modules/web3';
import { followChain, type TokenOnChain } from 'utils/token-on-chain';

import type { FormTokens } from './use-unavailable-chain-name';
import type {
  FieldPathByValue,
  FieldValues,
  PathValue,
  UseFormReturn,
} from 'react-hook-form';

type UseTokenFollowsChainArgs<T extends FieldValues> = FormTokens & {
  form: Pick<UseFormReturn<T>, 'getValues' | 'setValue'>;
  name: FieldPathByValue<T, TokenOnChain>;
};

/**
 * A token field follows a chain change; on a chain the form takes none of
 * its tokens, the field goes to the default chain. It never requests a
 * chain itself (only user picks do), so the two cannot loop.
 */
export const useTokenFollowsChain = <T extends FieldValues>({
  form: { getValues, setValue },
  name,
  tokenList,
  filter,
}: UseTokenFollowsChainArgs<T>) => {
  const { chainId, defaultChainId } = useDappStatus();
  const { tokens: listed } = useTokenList({ tokenList });
  const tokens = useMemo(
    () => (filter ? listed.filter(filter) : listed),
    [listed, filter],
  );
  // a ref: balance re-sorts alone do not rerun this
  const tokensRef = useRef(tokens);
  tokensRef.current = tokens;

  useEffect(() => {
    const current = getValues(name) as TokenOnChain;
    const next = followChain(tokensRef.current, current, {
      chainId,
      defaultChainId,
    });
    if (next !== current) {
      setValue(name, next as PathValue<T, typeof name>, {
        shouldValidate: true,
      });
    }
  }, [chainId, defaultChainId, getValues, setValue, name]);
};
