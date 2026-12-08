import { Button } from '@lidofinance/lido-app-ui';

import { useConnectWallet } from 'shared/wallet/connect/use-connect-wallet';

export const ConnectButton = () => {
  const { isWalletConnectionAllowed, handleConnect } = useConnectWallet();

  return (
    <Button
      type="button"
      size="big"
      fullWidth
      disabled={!isWalletConnectionAllowed}
      onClick={handleConnect}
      dataTestId={{ root: 'connectBtn' }}
    >
      Connect wallet
    </Button>
  );
};
