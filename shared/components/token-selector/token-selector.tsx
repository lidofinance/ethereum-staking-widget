import { TokenDropdown } from './token-dropdown';
import { TokenSelectorPopover } from './token-selector-popover';

import type { ReactNode } from 'react';
import type { TokenListItem } from 'modules/web3';
import type { TokenOnChain } from 'utils/token-on-chain';

type TokenSelectorProps = {
  value: TokenOnChain;
  onChange: (value: TokenOnChain) => void;
  /** `tokens` of useTokenList */
  options: readonly TokenListItem[];
  /** `isLoading` of useTokenList: balances show as skeletons */
  isLoading?: boolean;
  /** caption above the list, e.g. "Your tokens"; none when omitted */
  label?: ReactNode;
};

/** token + chain picker; a plain chip when there is nothing to pick */
export const TokenSelector = ({
  value,
  onChange,
  options,
  isLoading = false,
  label,
}: TokenSelectorProps) => (
  <TokenDropdown
    value={value}
    isStatic={options.length === 1}
    popoverLabel="Select token"
    data-testid="drop-down"
  >
    {(close) => (
      <TokenSelectorPopover
        value={value}
        onSelect={(next) => {
          close();
          onChange(next);
        }}
        options={options}
        isLoading={isLoading}
        label={label}
      />
    )}
  </TokenDropdown>
);
