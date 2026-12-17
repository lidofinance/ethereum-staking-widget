import { skipToken, useQuery } from '@tanstack/react-query';

import { STRATEGY_CONSTANT } from 'modules/query';
import { web3Keys } from 'modules/web3/query-keys';

import { useLidoSDK } from '../web3-provider/lido-sdk';
import { useLidoSDKL2 } from '../web3-provider/lido-sdk-l2';

export const useStETHByWstETH = (wsteth?: bigint | null) => {
  const { wrap } = useLidoSDK();
  const { l2, isL2, chainId } = useLidoSDKL2();

  return useQuery({
    queryKey:
      wsteth != null
        ? web3Keys.wrap.stethByWsteth({ chainId, wsteth })
        : web3Keys.wrap.stethByWsteth.all,
    ...STRATEGY_CONSTANT,
    queryFn:
      wsteth != null
        ? () => {
            if (wsteth === 0n) return 0n;

            return isL2
              ? l2.steth.convertToSteth(wsteth)
              : wrap.convertWstethToSteth(wsteth);
          }
        : skipToken,
  });
};
