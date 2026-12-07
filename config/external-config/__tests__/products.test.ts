import {
  applyDisabledProducts,
  getDisabledProducts,
  getHomePath,
  getRedirectQuery,
  parseProductsUrlState,
  toProductQuery,
  withProductQuery,
} from '../products';

const parse = (search: string) =>
  parseProductsUrlState([...new URLSearchParams(search).entries()]);

const enabledProducts = (search: string) => {
  const { products } = parse(search);
  return Object.entries(products)
    .filter(([, state]) => state.enabled)
    .map(([product]) => product);
};

const noRuntime = { earn: false, swap: false, portfolio: false, lend: false };

describe('parseProductsUrlState', () => {
  it('enables every product without params', () => {
    expect(enabledProducts('')).toEqual([
      'stake',
      'earn',
      'swap',
      'portfolio',
      'lend',
    ]);
    expect(parse('').order).toEqual(['stake', 'earn', 'swap', 'portfolio']);
  });

  it('disables a product with `disabled`', () => {
    expect(enabledProducts('?swap=disabled')).toEqual([
      'stake',
      'earn',
      'portfolio',
      'lend',
    ]);
    expect(enabledProducts('?stake=disabled&earn=disabled')).toEqual([
      'swap',
      'portfolio',
      'lend',
    ]);
    expect(enabledProducts('?portfolio=disabled')).toEqual([
      'stake',
      'earn',
      'swap',
      'lend',
    ]);
  });

  it('keeps a configuration value', () => {
    expect(parse('?earn=eth,usd').products.earn).toEqual({
      enabled: true,
      value: 'eth,usd',
    });
  });

  it('enables only listed products with `product`', () => {
    expect(enabledProducts('?product=earn&product=stake')).toEqual([
      'stake',
      'earn',
    ]);
    expect(enabledProducts('?product=swap,earn')).toEqual(['earn', 'swap']);
  });

  it('orders products by `product` params', () => {
    expect(parse('?product=swap&product=earn').order).toEqual(['swap', 'earn']);
  });

  it('ignores unknown products and an empty allowlist', () => {
    expect(enabledProducts('?product=foo')).toEqual([
      'stake',
      'earn',
      'swap',
      'portfolio',
      'lend',
    ]);
    expect(enabledProducts('?product=foo&product=earn')).toEqual(['earn']);
    expect(enabledProducts('?foo=disabled')).toEqual([
      'stake',
      'earn',
      'swap',
      'portfolio',
      'lend',
    ]);
  });

  it('lets `product` win over product params in any order', () => {
    expect(enabledProducts('?earn=disabled&product=earn')).toEqual(['earn']);
    expect(enabledProducts('?product=earn&earn=disabled')).toEqual(['earn']);
    expect(enabledProducts('?earn=eth&product=stake')).toEqual(['stake']);
    expect(enabledProducts('?product=stake&earn=eth')).toEqual(['stake']);
    expect(enabledProducts('?swap=enabled&product=earn')).toEqual(['earn']);
  });

  it('keeps the first param of a repeated product', () => {
    expect(enabledProducts('?swap=disabled&swap=enabled')).toEqual([
      'stake',
      'earn',
      'portfolio',
      'lend',
    ]);
    expect(parse('?earn=eth&earn=usd').products.earn.value).toBe('eth');
  });

  it('ignores the configuration of a product left out by `product`', () => {
    expect(parse('?product=stake&earn=eth').products.earn).toEqual({
      enabled: false,
    });
  });

  it('adds a configuration to a product enabled by `product`', () => {
    expect(parse('?product=earn&earn=eth').products.earn).toEqual({
      enabled: true,
      value: 'eth',
    });
    expect(parse('?earn=eth&product=earn').products.earn).toEqual({
      enabled: true,
      value: 'eth',
    });
    expect(parse('?product=earn&earn=disabled&earn=eth').products.earn).toEqual(
      {
        enabled: true,
        value: 'eth',
      },
    );
  });

  it('keeps stake when every product is disabled', () => {
    expect(
      enabledProducts(
        '?stake=disabled&earn=disabled&swap=disabled&portfolio=disabled&lend=disabled',
      ),
    ).toEqual(['stake']);
  });

  it('keeps stake when only the Lend link is left', () => {
    expect(
      enabledProducts(
        '?stake=disabled&earn=disabled&swap=disabled&portfolio=disabled',
      ),
    ).toEqual(['stake', 'lend']);
  });

  it('ignores Lend in `product`, it has no page', () => {
    expect(enabledProducts('?product=lend')).toEqual([
      'stake',
      'earn',
      'swap',
      'portfolio',
      'lend',
    ]);
    expect(enabledProducts('?product=lend&product=earn')).toEqual(['earn']);
    expect(parse('?product=lend&product=earn').order).toEqual(['earn']);
  });
});

type Features = Parameters<typeof getHomePath>[1]['products'];
const products = (
  off: {
    stake?: boolean;
    earn?: boolean;
    swap?: boolean;
    portfolio?: boolean;
    lend?: boolean;
  } = {},
) =>
  ({
    stake: { disabled: !!off.stake },
    earn: { disabled: !!off.earn },
    swap: { disabled: !!off.swap, perChain: {} },
    portfolio: { disabled: !!off.portfolio },
    lend: { disabled: !!off.lend, showNew: false },
  }) as unknown as Features;
const stakeOff = products({ stake: true });
const config = (productsConfig = products()) => ({
  products: productsConfig,
});

describe('getDisabledProducts', () => {
  it('disables stake by URL params', () => {
    expect(
      getDisabledProducts(parse('?stake=disabled'), config(), noRuntime),
    ).toEqual({
      stake: true,
      earn: false,
      swap: false,
      portfolio: false,
      lend: false,
    });
  });

  it('disables stake remotely', () => {
    expect(
      getDisabledProducts(parse(''), config(stakeOff), noRuntime).stake,
    ).toBe(true);
  });

  it('disables earn at runtime and swap remotely', () => {
    expect(
      getDisabledProducts(parse(''), config(products({ swap: true })), {
        earn: true,
        swap: false,
        portfolio: false,
        lend: false,
      }),
    ).toEqual({
      stake: false,
      earn: true,
      swap: true,
      portfolio: false,
      lend: false,
    });
  });

  it('disables earn remotely', () => {
    expect(
      getDisabledProducts(
        parse(''),
        config(products({ earn: true })),
        noRuntime,
      ).earn,
    ).toBe(true);
  });

  it('keeps stake when every other product is off', () => {
    expect(
      getDisabledProducts(
        parse('?product=swap'),
        config(products({ stake: true, swap: true })),
        noRuntime,
      ).stake,
    ).toBe(false);
  });

  it('keeps stake when Ledger Live disables earn and swap is off', () => {
    expect(
      getDisabledProducts(parse('?product=earn'), config(), {
        earn: true,
        swap: false,
        portfolio: false,
        lend: false,
      }).stake,
    ).toBe(false);
  });
});

describe('getDisabledProducts: lend', () => {
  it('disables Lend by URL params, at runtime and remotely', () => {
    expect(
      getDisabledProducts(parse('?lend=disabled'), config(), noRuntime).lend,
    ).toBe(true);
    expect(
      getDisabledProducts(parse(''), config(), { ...noRuntime, lend: true })
        .lend,
    ).toBe(true);
    expect(
      getDisabledProducts(
        parse(''),
        config(products({ lend: true })),
        noRuntime,
      ).lend,
    ).toBe(true);
  });

  it('turns stake back on when only Lend is left', () => {
    expect(
      getDisabledProducts(
        parse(''),
        config(
          products({ stake: true, earn: true, swap: true, portfolio: true }),
        ),
        noRuntime,
      ),
    ).toEqual({
      stake: false,
      earn: true,
      swap: true,
      portfolio: true,
      lend: false,
    });
  });
});

describe('applyDisabledProducts', () => {
  it('writes the effective state into products', () => {
    const applied = applyDisabledProducts(config(), {
      stake: true,
      earn: true,
      swap: true,
      portfolio: true,
      lend: true,
    });
    expect(applied.products.stake.disabled).toBe(true);
    expect(applied.products.swap.disabled).toBe(true);
    expect(applied.products.earn.disabled).toBe(true);
  });

  it('turns a remotely off product back on when it must stay', () => {
    const applied = applyDisabledProducts(config(stakeOff), {
      stake: false,
      earn: true,
      swap: true,
      portfolio: true,
      lend: true,
    });
    expect(applied.products.stake.disabled).toBe(false);
  });
});

describe('getHomePath', () => {
  it('is `/` while stake is enabled', () => {
    expect(getHomePath(parse(''), config())).toBe('/');
  });

  it('is the first enabled product without stake', () => {
    expect(getHomePath(parse('?stake=disabled'), config(stakeOff))).toBe(
      '/earn',
    );
    expect(
      getHomePath(parse('?product=swap&product=earn'), config(stakeOff)),
    ).toBe('/swap');
  });

  it('skips a product disabled by config', () => {
    expect(
      getHomePath(
        parse('?stake=disabled'),
        config(products({ stake: true, earn: true })),
      ),
    ).toBe('/swap');
  });
});

describe('toProductQuery', () => {
  const toQuery = (search: string) =>
    toProductQuery([...new URLSearchParams(search).entries()]);

  it('keeps only product params', () => {
    expect(toQuery('?ref=0x1&earn=eth&theme=dark')).toEqual({ earn: 'eth' });
  });

  it('joins repeated `product` params', () => {
    expect(toQuery('?product=swap&product=earn')).toEqual({
      product: 'swap,earn',
    });
  });

  it('keeps the value the parser uses under `product`', () => {
    expect(toQuery('?product=earn&earn=disabled&earn=eth')).toEqual({
      product: 'earn',
      earn: 'eth',
    });
    expect(toQuery('?product=earn&earn=disabled')).toEqual({ product: 'earn' });
  });

  it('keeps the first value of other repeated params', () => {
    expect(toQuery('?swap=disabled&swap=enabled')).toEqual({
      swap: 'disabled',
    });
  });

  it.each([
    '',
    '?swap=disabled',
    '?earn=eth,usd',
    '?product=swap&product=earn',
    '?product=foo&product=earn',
    '?earn=disabled&product=earn',
    '?product=earn&earn=disabled',
    '?product=earn&swap=enabled&product=swap',
    '?swap=disabled&swap=enabled',
    '?earn=eth&earn=disabled',
    '?product=earn&earn=eth&earn=usd',
    '?product=earn&earn=disabled&earn=eth',
    '?earn=disabled&product=earn&earn=eth',
    '?earn=eth&product=stake',
    '?stake=disabled&earn=disabled&swap=disabled',
  ])('parses to the same state: %s', (search) => {
    const query = new URLSearchParams(toQuery(search));
    expect(parse(`?${query}`)).toEqual(parse(search));
  });
});

describe('withProductQuery', () => {
  it('replaces product params and keeps the rest', () => {
    expect(
      withProductQuery(
        { ref: '0x1', earn: 'disabled', product: ['swap', 'earn'] },
        { swap: 'disabled' },
      ),
    ).toEqual({ ref: '0x1', swap: 'disabled' });
  });

  it('restores product params lost by the URL', () => {
    expect(withProductQuery({ ref: '0x1' }, { product: 'earn' })).toEqual({
      ref: '0x1',
      product: 'earn',
    });
  });
});

describe('getRedirectQuery', () => {
  it('drops the dynamic route params of every kind', () => {
    const query = {
      vault: 'eth',
      action: 'deposit',
      slug: ['stake'],
      ref: 'x',
    };
    expect(getRedirectQuery('/earn/[vault]/[action]', query, {})).toEqual({
      slug: ['stake'],
      ref: 'x',
    });
    expect(getRedirectQuery('/[[...slug]]', query, {})).toEqual({
      vault: 'eth',
      action: 'deposit',
      ref: 'x',
    });
    expect(
      getRedirectQuery('/wrap/[...mode]', { mode: ['unwrap'] }, {}),
    ).toEqual({});
  });
});
