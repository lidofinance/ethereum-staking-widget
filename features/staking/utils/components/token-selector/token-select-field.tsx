import { useMemo } from 'react';
import {
  useController,
  type Control,
  type FieldPathByValue,
  type FieldValues,
} from 'react-hook-form';

import {
  useDappStatus,
  useTokenList,
  type PositionTokenList,
} from 'modules/web3';

import type { TokenOnChain } from '../../token';

import { TokenSelector } from './token-selector';

type TokenSelectFieldProps<T extends FieldValues> = {
  control: Control<T>;
  /** a TokenOnChain field */
  name: FieldPathByValue<T, TokenOnChain>;
  /** the tokens offered, on every supported chain, with balances */
  tokenList: PositionTokenList;
  /**
   * a pick on another chain asks the wallet for it; the value does not wait,
   * the submit shows "Switch Network" until the wallet follows
   */
  switchChainOnPick?: boolean;
  /** keeps only the tokens the form can take, e.g. the routable ones */
  filter?: (token: TokenOnChain) => boolean;
};

/** a form's token picker: the tokens of a list, with the user's balances */
export const TokenSelectField = <T extends FieldValues>({
  control,
  name,
  tokenList,
  switchChainOnPick = false,
  filter,
}: TokenSelectFieldProps<T>) => {
  const {
    isWalletConnected,
    chainId: dappChainId,
    requestChangeChain,
  } = useDappStatus();
  const { tokens: listed, isLoading } = useTokenList({ tokenList });
  const tokens = useMemo(
    () => (filter ? listed.filter(filter) : listed),
    [listed, filter],
  );
  const { field } = useController({ control, name });

  return (
    <TokenSelector
      value={field.value}
      onChange={(next) => {
        if (switchChainOnPick && next.chainId !== dappChainId) {
          void requestChangeChain(next.chainId);
        }
        field.onChange(next);
      }}
      options={tokens}
      isLoading={isLoading}
      label={isWalletConnected ? 'My tokens' : 'Available tokens'}
    />
  );
};
