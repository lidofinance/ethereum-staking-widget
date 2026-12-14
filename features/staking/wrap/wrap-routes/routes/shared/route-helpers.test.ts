import { l2UnavailableReason } from './route-helpers';

const OPTIMISM = 10;
const tokenIn = { token: 'steth', chainId: OPTIMISM } as const;

describe('l2UnavailableReason', () => {
  it('blocks an L2 conversion in Ledger Live without the L2 flag', () => {
    expect(l2UnavailableReason({ tokenIn, isLedgerLiveL2Blocked: true })).toBe(
      'Wrap is not available on Optimism',
    );
  });

  it('leaves it open otherwise', () => {
    expect(
      l2UnavailableReason({ tokenIn, isLedgerLiveL2Blocked: false }),
    ).toBeNull();
  });
});
