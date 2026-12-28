import { formatUnits } from 'viem';

// the oracle scales its price by 1e36 and by the decimals of the two tokens
const ORACLE_PRICE_SCALE_DECIMALS = 36;
const PRICE_FRACTION_DIGITS = 5;

/** a decimal number cut, not rounded, to the digits: a price is not shown above itself */
export const truncateDecimal = (value: string, fractionDigits: number) => {
  const [whole, fraction = ''] = value.split('.');
  return `${whole}.${fraction.padEnd(fractionDigits, '0').slice(0, fractionDigits)}`;
};

type OraclePriceArgs = {
  /** the answer of `oracle.price()` */
  price: bigint;
  loanDecimals: number;
  collateralDecimals: number;
};

/** loan tokens for one collateral token, as a decimal number */
export const getOraclePriceRate = ({
  price,
  loanDecimals,
  collateralDecimals,
}: OraclePriceArgs) =>
  formatUnits(
    price,
    ORACLE_PRICE_SCALE_DECIMALS + loanDecimals - collateralDecimals,
  );

type PriceLineArgs = {
  collateralSymbol: string;
  /** a decimal number in plain notation */
  rate: string;
  unitSymbol: string;
};

/** `1 wstETH = 1.23456 stETH` */
export const formatPriceLine = ({
  collateralSymbol,
  rate,
  unitSymbol,
}: PriceLineArgs) =>
  `1 ${collateralSymbol} = ${truncateDecimal(rate, PRICE_FRACTION_DIGITS)} ${unitSymbol}`;
