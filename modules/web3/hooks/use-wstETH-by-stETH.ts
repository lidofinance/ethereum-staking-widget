import invariant from 'tiny-invariant';
import { useQuery } from '@tanstack/react-query';

import { STRATEGY_CONSTANT } from 'consts/react-query-strategies';

import { useLidoSDK } from '../web3-provider/lido-sdk';
import { useLidoSDKL2 } from '../web3-provider/lido-sdk-l2';

export const useWstethBySteth = (steth?: bigint | null) => {
  const { wrap } = useLidoSDK();
  const { l2, isL2, chainId } = useLidoSDKL2();

  return useQuery({
    queryKey: ['use-wsteth-by-steth', { steth, chainId }],
    enabled: steth != null,
    ...STRATEGY_CONSTANT,
    queryFn: () => {
      if (steth === 0n) return 0n;
      invariant(steth);

      return isL2
        ? l2.steth.convertToShares(steth)
        : wrap.convertStethToWsteth(steth);
    },
  });
};
