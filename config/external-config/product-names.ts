import {
  EARN_PATH,
  HOME_PATH,
  LEND_PATH,
  PORTFOLIO_PATH,
  SWAP_PATH,
} from 'consts/urls';

/**
 * The products: the `?product=` / `?<product>=disabled` URL params and the
 * manifest's `products` entries share these names
 */
export const PRODUCTS = ['stake', 'earn', 'swap', 'portfolio', 'lend'] as const;
export type Product = (typeof PRODUCTS)[number];

// entry page of a product
export const PRODUCT_PATHS: Record<Product, string> = {
  stake: HOME_PATH,
  earn: EARN_PATH,
  swap: SWAP_PATH,
  portfolio: PORTFOLIO_PATH,
  lend: LEND_PATH,
};

export type OptionalProduct = Exclude<Product, 'stake'>;

/** every product but stake, which stays when the others are off */
export const OPTIONAL_PRODUCTS = PRODUCTS.filter(
  (product): product is OptionalProduct => product !== 'stake',
);
