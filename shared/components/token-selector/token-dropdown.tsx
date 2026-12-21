import { useRef, useState, type ReactNode } from 'react';

import { getPrettyChainName } from 'modules/web3';
import { getTokenSymbol } from 'utils/get-token-symbol';

import { Chevron, SelectorPopover, Trigger } from './styles';
import { TokenChip, TokenChipContent } from './token-chip';

import type { TokenOnChain } from 'utils/token-on-chain';

type TokenDropdownProps = {
  value: TokenOnChain;
  /** chip text; the token symbol when omitted */
  label?: ReactNode;
  /** accessible name of the chip; "<symbol> on <chain>" when omitted */
  ariaLabel?: string;
  /** nothing to pick: plain chip content, no button, no popover */
  isStatic?: boolean;
  disabled?: boolean;
  /** accessible name of the popover */
  popoverLabel: string;
  /** popover content; it owns its padding, the panel has none */
  children: (close: () => void) => ReactNode;
  'data-testid'?: string;
  /** test id of the popover */
  popoverTestId?: string;
};

/** the token pickers' chip and popover; the content mounts only while open */
export const TokenDropdown = ({
  value,
  label,
  ariaLabel,
  isStatic = false,
  disabled = false,
  popoverLabel,
  children,
  'data-testid': testId,
  popoverTestId,
}: TokenDropdownProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);

  if (isStatic) {
    return <TokenChip value={value} label={label} data-testid={testId} />;
  }

  return (
    <>
      <Trigger
        ref={triggerRef}
        type="button"
        disabled={disabled}
        aria-expanded={isOpen}
        data-testid={testId}
        aria-label={
          ariaLabel ??
          `${getTokenSymbol(value.token)} on ${getPrettyChainName(value.chainId)}`
        }
        onClick={() => setIsOpen(!isOpen)}
      >
        <TokenChipContent value={value} label={label} />
        <Chevron data-open={isOpen} />
      </Trigger>
      <SelectorPopover
        aria-label={popoverLabel}
        dataTestId={{ root: popoverTestId }}
        open={isOpen}
        onClose={() => setIsOpen(false)}
        anchorRef={triggerRef}
        align="end"
      >
        {children(() => setIsOpen(false))}
      </SelectorPopover>
    </>
  );
};
