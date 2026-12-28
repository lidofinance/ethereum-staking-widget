import { useCallback } from 'react';

import {
  useEthereumBalance,
  useStethBalance,
  useWstethBalance,
} from 'modules/web3';

export const useRefetchBalances = () => {
  const { refetch: refetchSteth } = useStethBalance();
  const { refetch: refetchWsteth } = useWstethBalance();
  const { refetch: refetchEth } = useEthereumBalance();

  return useCallback(() => {
    const options = { cancelRefetch: true, throwOnError: false };
    return Promise.all([
      refetchSteth(options),
      refetchWsteth(options),
      refetchEth(options),
    ]);
  }, [refetchEth, refetchSteth, refetchWsteth]);
};
