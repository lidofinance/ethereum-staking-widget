import { isRouteDisabled } from '../disabled-path';

type Off = {
  stake?: boolean;
  earn?: boolean;
  swap?: boolean;
  portfolio?: boolean;
};

const config = (off: Off) =>
  ({
    products: {
      stake: { disabled: !!off.stake },
      earn: { disabled: !!off.earn },
      swap: { disabled: !!off.swap },
      portfolio: { disabled: !!off.portfolio },
    },
  }) as unknown as Parameters<typeof isRouteDisabled>[1];

describe('isRouteDisabled', () => {
  it('reads stake for the index and every /stake page', () => {
    const off = config({ stake: true });
    expect(isRouteDisabled('/', off)).toBe(true);
    expect(isRouteDisabled('/?ref=x', off)).toBe(true);
    expect(isRouteDisabled('/stake/wrap', off)).toBe(true);
    expect(isRouteDisabled('/stake', off)).toBe(true);
    expect(isRouteDisabled('/earn', off)).toBe(false);
    expect(isRouteDisabled('/stakers', off)).toBe(false);
  });

  it('reads earn, swap and portfolio for their routes and children', () => {
    expect(isRouteDisabled('/earn/eth/deposit', config({ earn: true }))).toBe(
      true,
    );
    expect(isRouteDisabled('/swap', config({ swap: true }))).toBe(true);
    expect(isRouteDisabled('/portfolio/x', config({ portfolio: true }))).toBe(
      true,
    );
    expect(isRouteDisabled('/swap', config({ portfolio: true }))).toBe(false);
  });

  it('ignores the query, the hash and a trailing slash', () => {
    const off = config({ earn: true });
    expect(isRouteDisabled('/earn/?tab=deposit', off)).toBe(true);
    expect(isRouteDisabled('/earn#section', off)).toBe(true);
    expect(isRouteDisabled('/swap?next=/earn', off)).toBe(false);
    expect(isRouteDisabled('/swap#/earn', off)).toBe(false);
  });

  it('does not match a route that merely starts with the root text', () => {
    expect(isRouteDisabled('/earnings', config({ earn: true }))).toBe(false);
  });

  it('keeps routes no feature owns on', () => {
    expect(isRouteDisabled('/settings', config({ earn: true }))).toBe(false);
  });
});
