import { CHAIN_LIST } from 'consts/chains';

import { wagmiChainMap } from '../chains';

describe('wagmiChainMap', () => {
  it('holds every app chain under its own id', () => {
    for (const chainId of CHAIN_LIST) {
      expect(wagmiChainMap[chainId]?.id).toBe(chainId);
    }
  });
});
