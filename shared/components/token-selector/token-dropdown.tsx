import { useRef, useState, type ReactNode } from 'react';
import { Typography } from '@lidofinance/lido-app-ui';

import { getPrettyChainName } from 'modules/web3';
import { TokenChainIcon } from 'shared/components/token-chain-icon';
import { getTokenSymbol } from 'utils/get-token-symbol';

import { Chevron, SelectorPopover, SingleToken, Trigger } from './styles';

import type { TokenOnChain } from 'utils/token-on-chain';

type TokenDropdownProps = {
  value: TokenOnChain;
  /** chip text; the token symbol when omitted */
  label?: ReactNode;
  /** accessible name of the chip; "<symbol> on <chain>" when omitted */
  ariaLabel?: string;
  /** nothing to pick: plain chip content, no button, no popover */
  isStatic?: boolean;
  /** accessible name of the popover */
  popoverLabel: string;
  /** popover content; it owns its padding, the panel has none */
  children: (close: () => void) => ReactNode;
  'data-testid'?: string;
};

/** the token pickers' chip and popover; the content mounts only while open */
export const TokenDropdown = ({
  value,
  label,
  ariaLabel,
  isStatic = false,
  popoverLabel,
  children,
  'data-testid': testId,
}: TokenDropdownProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const tokenLabel = getTokenSymbol(value.token);
  const content = (
    <>
      <TokenChainIcon token={tokenLabel} chainId={value.chainId} size={24} />
      <Typography as="span" variant="bodyLarge" weight="semibold">
        {label ?? tokenLabel}
      </Typography>
    </>
  );

  if (isStatic) {
    return <SingleToken data-testid={testId}>{content}</SingleToken>;
  }

  return (
    <>
      <Trigger
        ref={triggerRef}
        type="button"
        aria-expanded={isOpen}
        data-testid={testId}
        aria-label={
          ariaLabel ?? `${tokenLabel} on ${getPrettyChainName(value.chainId)}`
        }
        onClick={() => setIsOpen(!isOpen)}
      >
        {content}
        <Chevron data-open={isOpen} />
      </Trigger>
      <SelectorPopover
        aria-label={popoverLabel}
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
