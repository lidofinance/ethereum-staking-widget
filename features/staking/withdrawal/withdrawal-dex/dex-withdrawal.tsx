import { MessageBox } from '@lidofinance/lido-app-ui';

import { CowswapDex } from 'modules/dexes/cowswap';
import { getPrettyChainName, useDappStatus } from 'modules/web3';
import { SwitchNetworkLink } from 'shared/wallet';

import { WITHDRAWALS_COWSWAP_PROFILE } from './cowswap-profile';
import { useWithdrawalDex } from './use-withdrawal-dex';

// the swap signs only with the wallet on its network
const DexNetworkNotice = () => {
  const { isWalletConnected, walletChainId } = useDappStatus();
  const { swapChainId } = useWithdrawalDex();
  if (!isWalletConnected || !walletChainId || walletChainId === swapChainId) {
    return null;
  }
  return (
    <MessageBox variant="warning">
      Your wallet is on {getPrettyChainName(walletChainId)}.
      <br />
      Please{' '}
      <SwitchNetworkLink chainId={swapChainId}>
        switch to {getPrettyChainName(swapChainId)}
      </SwitchNetworkLink>{' '}
      to swap.
    </MessageBox>
  );
};

export const DexWithdrawal = () => {
  const { integration } = useWithdrawalDex();
  if (integration !== 'cowswap') return null;

  return (
    <>
      <DexNetworkNotice />
      <CowswapDex profile={WITHDRAWALS_COWSWAP_PROFILE} canSwitchNetwork />
    </>
  );
};
