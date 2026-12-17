import type { ReactNode } from 'react';
import { useConnect } from 'wagmi';
import { interceptLedgerError, useConnectorInfo } from 'reef-knot';

import { LIDO_MULTICHAIN_CHAIN_NAMES } from 'consts/chains';
import { getPrettyChainName, useDappStatus } from 'modules/web3';
import { SwitchNetworkLink } from 'shared/wallet';
import { joinWithOr } from 'utils/join-with-or';

import { SwapErrorBox } from './styles';

// what keeps the wallet from swapping: its network, or a failed connect
const useSwapWalletError = (): ReactNode => {
  const { isLedger } = useConnectorInfo();
  const { error } = useConnect();
  const {
    chainId,
    defaultChainId,
    walletChainId,
    isAccountActive,
    isChainMatched,
    isSupportedChain,
    supportedChainLabels,
  } = useDappStatus();

  if (isAccountActive && !isChainMatched) {
    return (
      <>
        Wrong network.
        <br />
        Please{' '}
        <SwitchNetworkLink chainId={chainId}>
          switch to {getPrettyChainName(chainId)}
        </SwitchNetworkLink>{' '}
        in your wallet to swap.
      </>
    );
  }
  if (!isSupportedChain) {
    const multichainName =
      walletChainId && LIDO_MULTICHAIN_CHAIN_NAMES[walletChainId];
    return multichainName ? (
      <>
        Swap isn&apos;t available on {multichainName}.
        <br />
        Please{' '}
        <SwitchNetworkLink chainId={defaultChainId}>
          switch to a supported network
        </SwitchNetworkLink>
        .
      </>
    ) : (
      <>
        Unsupported chain.
        <br />
        Please{' '}
        <SwitchNetworkLink chainId={defaultChainId}>
          switch to {joinWithOr(supportedChainLabels)}
        </SwitchNetworkLink>{' '}
        in your wallet.
      </>
    );
  }
  if (!error) return undefined;
  return isLedger ? interceptLedgerError(error).message : error.message;
};

export const SwapWalletError = () => {
  const error = useSwapWalletError();
  if (!error) return null;
  return <SwapErrorBox variant="warning">{error}</SwapErrorBox>;
};
