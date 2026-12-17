import type { ParsedUrlQuery } from 'querystring';

import { canViewLendCatalog } from 'features/lend';
import { HOME_PATH } from 'consts/urls';

import type { RouteConfig } from './disabled-path';
import {
  OPTIONAL_PRODUCTS,
  PRODUCT_PATHS,
  PRODUCTS,
  ROUTED_PRODUCTS,
  type OptionalProduct,
  type Product,
} from './product-names';

export { PRODUCT_PATHS, PRODUCTS, type Product };

const PRODUCT_PARAM = 'product';
const PRODUCT_DISABLED = 'disabled';

// URL params that control products, kept on internal links
export const PRODUCT_QUERY_KEYS = [PRODUCT_PARAM, ...PRODUCTS] as const;
type ProductQueryKey = (typeof PRODUCT_QUERY_KEYS)[number];

export type ProductUrlState = {
  enabled: boolean;
  // product configuration, e.g. vault list in `earn=eth,usd`
  value?: string;
};

export type ProductsUrlState = {
  products: Record<Product, ProductUrlState>;
  // products in preference order: `product` params first, then the default order
  order: Product[];
};

// A shared link may narrow internal Lend access even under a product allowlist.
const isLendVeto = (key: string, value: string) =>
  PRODUCT_PATHS.lend !== null && key === 'lend' && value === PRODUCT_DISABLED;

const isProduct = (value: string): value is Product =>
  PRODUCTS.some((product) => product === value);

export const isProductQueryKey = (key: string): key is ProductQueryKey =>
  PRODUCT_QUERY_KEYS.some((queryKey) => queryKey === key);

const splitProducts = (value: string): Product[] =>
  value
    .split(',')
    .map((item) => item.trim())
    .filter(isProduct);

// products with pages listed in `product` params, in URL order; a link
// product (Lend) alone would leave the app without a page
const getAllowlist = (
  entries: readonly (readonly [string, string])[],
): Product[] =>
  entries
    .filter(([key]) => key === PRODUCT_PARAM)
    .flatMap(([, value]) => splitProducts(value))
    .filter((product) => PRODUCT_PATHS[product] !== null);

/**
 * Products state from URL params.
 *
 * - `?product=earn&product=stake` enables only the listed products and wins over the other params.
 * - Without `product`, `?swap=disabled` disables a product, `?earn=eth` enables it with a configuration.
 * - A configuration (`earn=eth`) applies only to an enabled product.
 * - Repeated params of one product: the first one wins.
 * - Products not mentioned stay enabled; if all with pages are disabled, stake stays enabled.
 */
export const parseProductsUrlState = (
  entries: readonly (readonly [string, string])[],
): ProductsUrlState => {
  const allowlist = getAllowlist(entries);
  const hasAllowlist = allowlist.length > 0;
  const isAllowed = (product: Product) =>
    !hasAllowlist || allowlist.includes(product);

  const products = Object.fromEntries(
    PRODUCTS.map((product) => [product, { enabled: isAllowed(product) }]),
  ) as Record<Product, ProductUrlState>;

  const seen = new Set<Product>();
  for (const [key, value] of entries) {
    if (!isProduct(key)) continue;
    const isDisabledValue = value === PRODUCT_DISABLED;

    if (isLendVeto(key, value)) {
      products.lend = { enabled: false };
      seen.add(key);
      continue;
    }

    if (hasAllowlist) {
      // `product` decides what is enabled, a product param only configures it
      if (products[key].enabled && !isDisabledValue)
        products[key].value ??= value;
      continue;
    }

    if (seen.has(key)) continue;
    seen.add(key);
    products[key] = isDisabledValue
      ? { enabled: false }
      : { enabled: true, value };
  }

  if (ROUTED_PRODUCTS.every((product) => !products[product].enabled)) {
    products.stake = { enabled: true };
  }

  const order = [
    ...new Set<Product>([...allowlist, ...ROUTED_PRODUCTS]),
  ].filter((product) => products[product].enabled);

  return { products, order };
};

export type ProductQuery = Record<string, string>;

/**
 * Product params as a query object that parses to the same state:
 * repeated `product` values are joined, other repeated keys keep the value the parser uses:
 * the first one, or under `product` the first one that is not `disabled`.
 */
export const toProductQuery = (
  entries: readonly (readonly [string, string])[],
): ProductQuery => {
  const hasAllowlist = getAllowlist(entries).length > 0;
  const query: ProductQuery = {};
  for (const [key, value] of entries) {
    if (!isProductQueryKey(key)) continue;
    if (key === PRODUCT_PARAM) {
      query[PRODUCT_PARAM] =
        query[PRODUCT_PARAM] === undefined
          ? value
          : `${query[PRODUCT_PARAM]},${value}`;
      continue;
    }
    if (isLendVeto(key, value)) {
      query.lend = PRODUCT_DISABLED;
      continue;
    }
    // the parser ignores `disabled` under `product`
    if (hasAllowlist && value === PRODUCT_DISABLED) continue;
    query[key] ??= value;
  }
  return query;
};

// replaces product params of a query with the given ones
export const withProductQuery = (
  query: ParsedUrlQuery,
  productQuery: ProductQuery,
): ParsedUrlQuery => {
  const rest = Object.fromEntries(
    Object.entries(query).filter(([key]) => !isProductQueryKey(key)),
  );
  return { ...rest, ...productQuery };
};

// every product but stake can be off at runtime regardless of URL params,
// e.g. by Ledger Live or in IPFS builds
export type RuntimeDisabledProducts = Record<OptionalProduct, boolean>;

export type DisabledProducts = Record<Product, boolean>;

// the products with pages but stake: when all are off, stake stays
const ROUTED_OPTIONAL_PRODUCTS = OPTIONAL_PRODUCTS.filter((product) =>
  ROUTED_PRODUCTS.includes(product),
);

/**
 * Products off by URL params, at runtime or remotely (`products`). Stake
 * stays available when every other product with pages is off, so the app is
 * never empty.
 */
export const getDisabledProducts = (
  { products }: ProductsUrlState,
  config: RouteConfig,
  runtimeDisabled: RuntimeDisabledProducts,
): DisabledProducts => {
  const isDisabled = Object.fromEntries(
    PRODUCTS.map((product) => [
      product,
      !products[product].enabled ||
        (product !== 'stake' && runtimeDisabled[product]) ||
        config.products[product].disabled,
    ]),
  ) as DisabledProducts;
  if (
    ROUTED_OPTIONAL_PRODUCTS.every(
      (product) =>
        isDisabled[product] ||
        (product === 'lend' && !canViewLendCatalog(config.products.lend)),
    )
  ) {
    isDisabled.stake = false;
  }
  return isDisabled;
};

/** the config with every product's effective state in `products` */
export const applyDisabledProducts = <T extends RouteConfig>(
  config: T,
  isDisabled: DisabledProducts,
): T => ({
  ...config,
  products: Object.fromEntries(
    PRODUCTS.map((product) => [
      product,
      { ...config.products[product], disabled: isDisabled[product] },
    ]),
  ) as T['products'],
});

/** whether a product is off in an effective config (overrides applied) */
export const isProductDisabled = (
  product: Product,
  config: RouteConfig,
): boolean => config.products[product].disabled;

// first available product page, used instead of `/` when stake is disabled
export const getHomePath = (
  { order }: ProductsUrlState,
  config: RouteConfig,
): string => {
  const path = order
    .filter((item) => !isProductDisabled(item, config))
    .filter(
      (item) =>
        item !== 'lend' ||
        config.fetchMeta?.isPending ||
        canViewLendCatalog(config.products.lend),
    )
    .map((item) => PRODUCT_PATHS[item])
    .find((item) => item !== null);
  return path ?? HOME_PATH;
};
