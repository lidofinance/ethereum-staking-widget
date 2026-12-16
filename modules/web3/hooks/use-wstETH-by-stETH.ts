import { skipToken, useQuery } from '@tanstack/react-query';

import { STRATEGY_CONSTANT } from 'modules/query';
import { web3Keys } from 'modules/web3/query-keys';

import { useLidoSDK } from '../web3-provider/lido-sdk';
import { useLidoSDKL2 } from '../web3-provider/lido-sdk-l2';

export const useWstethBySteth = (steth?: bigint | null) => {
  const { wrap } = useLidoSDK();
  const { l2, isL2, chainId } = useLidoSDKL2();

  return useQuery({
    queryKey:
      steth != null
        ? web3Keys.wrap.wstethBySteth({ chainId, steth })
        : web3Keys.wrap.wstethBySteth.all,
    ...STRATEGY_CONSTANT,
    queryFn:
      steth != null
        ? () => {
            if (steth === 0n) return 0n;

            return isL2
              ? l2.steth.convertToShares(steth)
              : wrap.convertStethToWsteth(steth);
          }
        : skipToken,
  });
};
