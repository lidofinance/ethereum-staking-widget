import { TokenDropdown } from './token-dropdown';
import { TokenSelectorPopover } from './token-selector-popover';

import type { ReactNode } from 'react';
import type { TokenOnChain } from 'utils/token-on-chain';

/** a token to pick; the balance columns show only when it has a balance */
export type TokenSelectorOption = TokenOnChain & {
  tokenLabel: string;
  balance?: bigint;
  decimals?: number;
  usdValue?: number;
};

type TokenSelectorProps = {
  value: TokenOnChain;
  onChange: (value: TokenOnChain) => void;
  /** e.g. `tokens` of useTokenList */
  options: readonly TokenSelectorOption[];
  /** `isLoading` of useTokenList: balances show as skeletons */
  isLoading?: boolean;
  /** caption above the list, e.g. "Your tokens"; none when omitted */
  label?: ReactNode;
  disabled?: boolean;
};

/** token + chain picker; a plain chip when there is nothing to pick */
export const TokenSelector = ({
  value,
  onChange,
  options,
  isLoading = false,
  label,
  disabled,
}: TokenSelectorProps) => (
  <TokenDropdown
    value={value}
    isStatic={options.length === 1}
    disabled={disabled}
    popoverLabel="Select token"
    data-testid="drop-down"
    popoverTestId="tokenSelectorPopover"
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
