import { useConnect } from 'wagmi';
import { interceptLedgerError, useConnectorInfo } from 'reef-knot';

import { LIDO_MULTICHAIN_CHAINS } from 'consts/chains';
import { getPrettyChainName, useDappStatus } from 'modules/web3';
import { joinWithOr } from 'utils/join-with-or';

import { SwapErrorBox } from './styles';

// what keeps the wallet from swapping: its network, or a failed connect
const useSwapWalletError = () => {
  const { isLedger } = useConnectorInfo();
  const { error } = useConnect();
  const {
    chainId,
    walletChainId,
    isAccountActive,
    isChainMatched,
    isSupportedChain,
    supportedChainLabels,
  } = useDappStatus();

  if (isAccountActive && !isChainMatched) {
    return `Wrong network. Please switch to ${getPrettyChainName(chainId)} in your wallet to swap.`;
  }
  if (!isSupportedChain) {
    const multichainName =
      walletChainId && LIDO_MULTICHAIN_CHAINS[walletChainId];
    return multichainName
      ? `Swap isn't available on ${multichainName}. Please switch to a supported network.`
      : `Unsupported chain. Please switch to ${joinWithOr(supportedChainLabels)} in your wallet.`;
  }
  if (!error) return undefined;
  return isLedger ? interceptLedgerError(error).message : error.message;
};

export const SwapWalletError = () => {
  const error = useSwapWalletError();
  if (!error) return null;
  return <SwapErrorBox variant="warning">{error}</SwapErrorBox>;
};
