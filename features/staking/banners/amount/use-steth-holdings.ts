import {
  useStETHByWstETH,
  useStethBalance,
  useWstethBalance,
} from 'modules/web3';

/**
 * The wallet's stETH with its wstETH at the stETH it unwraps to, on the dapp
 * chain; a token the chain does not have counts as none. Undefined until read
 */
export const useStethHoldings = (): bigint | undefined => {
  const steth = useStethBalance();
  const wsteth = useWstethBalance();
  const { data: wstethAsSteth } = useStETHByWstETH(wsteth.data);

  const stethPart = steth.tokenAddress ? steth.data : 0n;
  const wstethPart = wsteth.tokenAddress ? wstethAsSteth : 0n;
  return stethPart === undefined || wstethPart === undefined
    ? undefined
    : stethPart + wstethPart;
};
