import { test, expect, Page } from '@playwright/test';

const NAV_ITEMS = ['navStake', 'navEarn', 'navSwap', 'navPortfolio'] as const;
type NavItem = (typeof NAV_ITEMS)[number];

const nav = (page: Page, item: NavItem) => page.getByTestId(item);

const expectNav = async (page: Page, visible: NavItem[], hidden: NavItem[]) => {
  for (const item of visible)
    await expect(nav(page, item).first()).toBeAttached();
  for (const item of hidden) await expect(nav(page, item)).toHaveCount(0);
};

const othersThan = (...visible: NavItem[]) =>
  NAV_ITEMS.filter((item) => !visible.includes(item));

// products can be disabled by the stand manifest; tests adapt or skip
const getBaseline = async (page: Page) => {
  await page.goto('/');
  await expect(nav(page, 'navStake').first()).toBeAttached();
  const shown = new Set<NavItem>();
  for (const item of NAV_ITEMS)
    if ((await nav(page, item).count()) > 0) shown.add(item);
  return shown;
};

const pathOf = (page: Page) => new URL(page.url()).pathname;

test.describe('products via URL params', () => {
  let baseline: Awaited<ReturnType<typeof getBaseline>>;

  test.beforeEach(async ({ page }) => {
    baseline = await getBaseline(page);
  });

  test('?swap=disabled hides swap and guards /swap', async ({ page }) => {
    test.skip(!baseline.has('navSwap'), 'swap is disabled on this stand');
    await page.goto('/?swap=disabled');
    await expectNav(page, ['navStake'], ['navSwap']);

    await page.goto('/swap?swap=disabled');
    await expect.poll(() => pathOf(page)).toBe('/');
  });

  test('?earn=disabled hides earn and guards /earn', async ({ page }) => {
    test.skip(!baseline.has('navEarn'), 'earn is disabled on this stand');
    await page.goto('/?earn=disabled');
    await expectNav(page, ['navStake'], ['navEarn']);

    await page.goto('/earn?earn=disabled');
    await expect.poll(() => pathOf(page)).toBe('/');
  });

  test('?portfolio=disabled hides portfolio and guards /portfolio', async ({
    page,
  }) => {
    test.skip(
      !baseline.has('navPortfolio'),
      'portfolio is disabled on this stand',
    );
    await page.goto('/?portfolio=disabled');
    await expectNav(page, ['navStake'], ['navPortfolio']);

    await page.goto('/portfolio?portfolio=disabled');
    await expect.poll(() => pathOf(page)).toBe('/');
  });

  test('?product=earn keeps only earn and redirects stake pages', async ({
    page,
  }) => {
    test.skip(!baseline.has('navEarn'), 'earn is disabled on this stand');
    for (const path of [
      '/',
      '/stake/withdraw',
      '/stake/wrap',
      '/stake/rewards',
    ]) {
      await page.goto(`${path}?product=earn`);
      await expect.poll(() => pathOf(page)).toBe('/earn');
    }
    await expectNav(page, ['navEarn'], othersThan('navEarn'));
  });

  test('repeated and comma-separated product params are equal', async ({
    page,
  }) => {
    test.skip(
      !baseline.has('navEarn') || !baseline.has('navSwap'),
      'earn or swap is disabled',
    );
    for (const query of ['product=swap&product=earn', 'product=swap,earn']) {
      await page.goto(`/?${query}`);
      // first product in the list wins the redirect from `/`
      await expect.poll(() => pathOf(page)).toBe('/swap');
      await expectNav(
        page,
        ['navSwap', 'navEarn'],
        othersThan('navSwap', 'navEarn'),
      );
    }
  });

  test('stake stays enabled when the other products are disabled', async ({
    page,
  }) => {
    await page.goto('/?swap=disabled&earn=disabled&portfolio=disabled');
    await expect.poll(() => pathOf(page)).toBe('/');
    await expectNav(page, ['navStake'], othersThan('navStake'));
  });

  test('a repeated product param: the first one wins', async ({ page }) => {
    test.skip(!baseline.has('navSwap'), 'swap is disabled on this stand');
    await page.goto('/?swap=disabled&swap=enabled');
    await expectNav(page, ['navStake'], ['navSwap']);
  });

  test('`product` wins over other product params in any order', async ({
    page,
  }) => {
    test.skip(!baseline.has('navEarn'), 'earn is disabled on this stand');
    // earn is left out of `product`, its configuration is ignored
    for (const query of ['earn=eth&product=stake', 'product=stake&earn=eth']) {
      await page.goto(`/earn?${query}`);
      await expect.poll(() => pathOf(page)).toBe('/');
      await expectNav(page, ['navStake'], othersThan('navStake'));
    }
  });

  test('`product` turns on a product its own param disables', async ({
    page,
  }) => {
    test.skip(!baseline.has('navSwap'), 'swap is disabled on this stand');
    for (const query of [
      'swap=disabled&product=swap',
      'product=swap&swap=disabled',
    ]) {
      await page.goto(`/?${query}`);
      await expect.poll(() => pathOf(page)).toBe('/swap');
      await expectNav(page, ['navSwap'], othersThan('navSwap'));
    }
  });

  test('stake only: the mobile menu keeps only Stake', async ({ page }) => {
    await page.setViewportSize({ width: 400, height: 800 });
    const openMenu = async () => {
      await page.getByRole('button', { name: 'Menu' }).click();
      const menu = page.getByRole('dialog', { name: 'Main navigation' });
      await expect(menu).toBeVisible();
      return menu;
    };

    await page.goto('/');
    let menu = await openMenu();
    for (const item of baseline)
      await expect(menu.getByTestId(item)).toBeVisible();

    const hiddenByQuery = {
      'product=stake': othersThan('navStake'),
      'app=ledger-live': ['navEarn', 'navSwap'],
    } satisfies Record<string, NavItem[]>;
    for (const [query, hidden] of Object.entries(hiddenByQuery)) {
      await page.goto(`/?${query}`);
      menu = await openMenu();
      await expect(menu.getByTestId('navStake')).toBeVisible();
      for (const item of hidden)
        await expect(menu.getByTestId(item)).toHaveCount(0);
    }
  });

  test('Ledger Live: earn is off, stake is forced on', async ({ page }) => {
    await page.goto('/?app=ledger-live&product=earn');
    await expect.poll(() => pathOf(page)).toBe('/');
    await expectNav(page, ['navStake'], ['navEarn', 'navSwap']);
  });

  test('Ledger Live: swap is hidden and guarded', async ({ page }) => {
    await page.goto('/?app=ledger-live');
    await expectNav(page, ['navStake'], ['navSwap']);

    await page.goto('/swap?app=ledger-live');
    await expect.poll(() => pathOf(page)).toBe('/');

    // URL params cannot turn it back on
    await page.goto('/swap?app=ledger-live&swap=enabled');
    await expect.poll(() => pathOf(page)).toBe('/');
  });

  test('unknown earn vault hides nothing', async ({ page }) => {
    test.skip(!baseline.has('navEarn'), 'earn is disabled on this stand');
    const vaultLinks = async () =>
      new Set(
        await page
          .locator('main a[href^="/earn/"]')
          .evaluateAll((links) =>
            links.map(
              (link) =>
                new URL(link.getAttribute('href') ?? '', location.origin)
                  .pathname,
            ),
          ),
      ).size;

    await page.goto('/earn');
    await expect.poll(vaultLinks).toBeGreaterThan(1);
    const allVaults = await vaultLinks();

    await page.goto('/earn?earn=foo');
    await expect.poll(vaultLinks).toBe(allVaults);

    await page.goto('/earn?earn=foo,eth');
    await expect.poll(vaultLinks).toBe(1);
  });

  test('internal links keep product params in order', async ({ page }) => {
    test.skip(
      !baseline.has('navEarn') || !baseline.has('navSwap'),
      'earn or swap is disabled',
    );
    await page.goto('/swap?product=swap&product=earn');
    await nav(page, 'navEarn').first().click();
    await expect.poll(() => pathOf(page)).toBe('/earn');
    // repeated `product` params are kept as a comma-separated one
    const params = new URL(page.url()).searchParams;
    expect(params.get('product')).toBe('swap,earn');
  });

  test('a navigation that lost params keeps limits and restores the URL', async ({
    page,
  }) => {
    test.skip(!baseline.has('navEarn'), 'earn is disabled on this stand');
    await page.goto('/earn?product=earn');
    await expectNav(page, ['navEarn'], othersThan('navEarn'));

    // client-side transition without params, like a link rendered without the shared Link
    await page.evaluate(() => {
      window.history.pushState({}, '', '/');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    await expect.poll(() => pathOf(page)).toBe('/earn');
    await expect
      .poll(() => new URL(page.url()).searchParams.get('product'))
      .toBe('earn');
    await expectNav(page, ['navEarn'], othersThan('navEarn'));

    // a reload keeps the same products
    await page.reload();
    await expectNav(page, ['navEarn'], othersThan('navEarn'));
  });
});
