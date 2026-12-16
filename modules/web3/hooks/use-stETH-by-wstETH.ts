import invariant from 'tiny-invariant';
import { useQuery } from '@tanstack/react-query';

import { STRATEGY_CONSTANT } from 'consts/react-query-strategies';

import { useLidoSDK } from '../web3-provider/lido-sdk';
import { useLidoSDKL2 } from '../web3-provider/lido-sdk-l2';

export const useStETHByWstETH = (wsteth?: bigint | null) => {
  const { wrap } = useLidoSDK();
  const { l2, isL2, chainId } = useLidoSDKL2();

  return useQuery({
    queryKey: ['use-steth-by-wsteth', { wsteth, chainId }],
    enabled: wsteth != null,
    ...STRATEGY_CONSTANT,
    queryFn: () => {
      if (wsteth === 0n) return 0n;
      invariant(wsteth);

      return isL2
        ? l2.steth.convertToSteth(wsteth)
        : wrap.convertWstethToSteth(wsteth);
    },
  });
};
