import { TOKEN_SYMBOLS } from 'consts/tokens';
import {
  canUseStEthCollateral,
  type LendBundler,
  type LendMarket,
} from 'modules/lend';

/** shown when stETH is chosen and its balance or rate is not read */
export const STETH_DATA_UNAVAILABLE = 'stETH data unavailable';

/** the tokens of the collateral forms; the default is the collateral token */
export type LendCollateralTokens = {
  /** the symbol of the token the market holds as collateral */
  collateral: string;
  /** set when the bundler converts stETH for this market */
  stEth?: string;
};

type CollateralTokensArgs = {
  market: Pick<LendMarket, 'collateralToken'>;
  bundler: Pick<LendBundler, 'wstEth' | 'coreActions'> | undefined;
  /** how the page names the collateral of the market */
  collateralSymbol: string;
};

/**
 * What the collateral forms offer. Where the bundler converts stETH the
 * collateral is wstETH by the address of the bundler, whatever the market
 * is named.
 */
export const getLendCollateralTokens = ({
  market,
  bundler,
  collateralSymbol,
}: CollateralTokensArgs): LendCollateralTokens =>
  canUseStEthCollateral(market, bundler)
    ? { collateral: TOKEN_SYMBOLS.wsteth, stEth: TOKEN_SYMBOLS.steth }
    : { collateral: collateralSymbol };

/** the options of the token picker, the default first */
export const listLendCollateralTokens = ({
  collateral,
  stEth,
}: LendCollateralTokens) => (stEth ? [collateral, stEth] : [collateral]);

/** true for the stETH option: its amount is converted and goes through the bundler */
export const isStEthCollateralToken = (
  token: string,
  { stEth }: LendCollateralTokens,
) => stEth !== undefined && token === stEth;

export const STETH_UNWRAP_NOTICE =
  'You receive stETH: the wstETH is unwrapped for you as part of this transaction.';
