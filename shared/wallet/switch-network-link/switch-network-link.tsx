import type { ReactNode } from 'react';
import { TextLink } from '@lidofinance/lido-app-ui';

import { useDappStatus } from 'modules/web3';

type SwitchNetworkLinkProps = { chainId: number; children: ReactNode };

/** moves the wallet to `chainId`, inline in a message; plain text for a wallet that cannot switch */
export const SwitchNetworkLink = ({
  chainId,
  children,
}: SwitchNetworkLinkProps) => {
  const { requestChangeChain, isSwitchChainPending, canSwitchChain } =
    useDappStatus();
  if (!canSwitchChain) return <>{children}</>;
  return (
    <TextLink
      size="inherit"
      disabled={isSwitchChainPending}
      onClick={() => void requestChangeChain(chainId)}
    >
      {children}
    </TextLink>
  );
};
