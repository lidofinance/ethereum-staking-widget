import { CHAIN_LIST, LIDO_MULTICHAIN_CHAIN_NAMES } from 'consts/chains';

import { getPrettyChainName, wagmiChainMap } from '../chains';

describe('wagmiChainMap', () => {
  it('holds every app chain under its own id', () => {
    for (const chainId of CHAIN_LIST) {
      expect(wagmiChainMap[chainId]?.id).toBe(chainId);
    }
  });
});

describe('getPrettyChainName', () => {
  it('names every app chain', () => {
    for (const chainId of CHAIN_LIST) {
      expect(getPrettyChainName(chainId)).toEqual(expect.any(String));
    }
  });

  it('names a Lido multichain network outside the app chains', () => {
    const [id, name] = Object.entries(LIDO_MULTICHAIN_CHAIN_NAMES).find(
      ([chainId]) => !wagmiChainMap[Number(chainId)],
    ) as [string, string];

    expect(getPrettyChainName(Number(id))).toBe(name);
  });

  it('falls back to a plain label for an unknown chain', () => {
    const unknownChainId = 999_999_999;

    expect(getPrettyChainName(unknownChainId)).toBe(`chain ${unknownChainId}`);
  });
});
