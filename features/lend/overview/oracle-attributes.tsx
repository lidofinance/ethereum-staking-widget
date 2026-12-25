import {
  Address as HexLabel,
  DataListRow,
  IconArrowNarrowUpRight,
  Skeleton,
  Stack,
  TextLink,
} from '@lidofinance/lido-app-ui';

import { TOKEN_SYMBOLS } from 'consts/tokens';
import {
  canUseStEthCollateral,
  useLendMarketReadArgs,
  useLendOracleCreatedAt,
  useLendStEthRate,
} from 'modules/lend';
import { getEtherscanAddressLink, getEtherscanTxLink } from 'utils/etherscan';

import { LEND_MARKET_CONTENT } from '../consts';
import { canUseNativeLoan } from '../manage-position/loan-tokens';
import { LEND_DATA_UNAVAILABLE, formatUtcDay } from '../utils/format';
import { formatPriceLine, getOraclePriceRate } from '../utils/oracle-price';
import { RiskGroup } from './risk-group';

import type { ReactNode } from 'react';
import type { LendMarketSnapshot } from 'modules/lend';
import type { LendMarketId } from '../routing/pages';

const HEX_SYMBOLS = 4;
const IDENTICON_SIZE = 16;
const MS_PER_SECOND = 1000;
// plain notation with more digits than the line shows
const OUTSIDE_RATE_DIGITS = 12;

const DEFILLAMA_PRICE_INFO =
  'This price is sourced from DefiLlama for informational purposes only. It does not affect your position. The oracle price determines liquidations and health factor for this market.';

const formatCreationDay = (seconds: number) =>
  formatUtcDay(new Date(seconds * MS_PER_SECOND));

type ExplorerHexProps = {
  value: string;
  href: string;
  /** names the link and the copy button: "oracle address", "oracle creation transaction" */
  name: string;
};

const ExplorerHex = ({ value, href, name }: ExplorerHexProps) => (
  <Stack as="span" direction="row" inline align="center" gap={8}>
    <HexLabel
      address={value}
      symbols={HEX_SYMBOLS}
      identicon={IDENTICON_SIZE}
      copy
      labels={{ copy: `Copy ${name}` }}
    />
    <TextLink
      href={href}
      variant="secondary"
      aria-label={`View ${name} on explorer`}
      icon={<IconArrowNarrowUpRight />}
    />
  </Stack>
);

type OracleAttributesProps = {
  marketId: LendMarketId;
  snapshot: LendMarketSnapshot;
};

/** the oracle that prices the collateral of the market, and what it answers now */
export const OracleAttributes = ({
  marketId,
  snapshot,
}: OracleAttributesProps) => {
  const { chainId, market, price } = snapshot;
  const { oracle, oracleCreationTx, loanDecimals, collateralDecimals } = market;
  const bundler = useLendMarketReadArgs(marketId)?.deployment.bundler;
  const createdAt = useLendOracleCreatedAt(marketId);
  const stEthRate = useLendStEthRate(marketId);

  const { collateralSymbol, marketLoanSymbol } = LEND_MARKET_CONTENT[marketId];
  // the oracle of the market with wstETH against wrapped ETH answers in stETH
  const unitSymbol =
    canUseStEthCollateral(market, bundler) && canUseNativeLoan(market, bundler)
      ? TOKEN_SYMBOLS.steth
      : marketLoanSymbol;
  const toPriceLine = (rate: string) =>
    formatPriceLine({ collateralSymbol, rate, unitSymbol });

  const renderLoaded = (
    isPending: boolean,
    skeletonWidth: number,
    value: ReactNode,
  ) =>
    isPending ? (
      <Skeleton width={skeletonWidth} />
    ) : (
      (value ?? LEND_DATA_UNAVAILABLE)
    );

  return (
    <RiskGroup title="Oracle attributes" dataTestId="lend-risks-oracle">
      <Stack gap={12}>
        <DataListRow
          label="Oracle address"
          value={
            <ExplorerHex
              value={oracle}
              href={getEtherscanAddressLink(chainId, oracle)}
              name="oracle address"
            />
          }
        />
        <DataListRow
          label="Oracle creation"
          value={
            oracleCreationTx ? (
              <ExplorerHex
                value={oracleCreationTx}
                href={getEtherscanTxLink(chainId, oracleCreationTx)}
                name="oracle creation transaction"
              />
            ) : (
              LEND_DATA_UNAVAILABLE
            )
          }
        />
        <DataListRow
          label="Created on"
          value={renderLoaded(
            !!oracleCreationTx && createdAt.isPending,
            88,
            createdAt.data === undefined
              ? undefined
              : formatCreationDay(createdAt.data),
          )}
        />
      </Stack>
      <Stack gap={12}>
        <DataListRow
          label="Oracle price"
          value={
            price === undefined
              ? LEND_DATA_UNAVAILABLE
              : toPriceLine(
                  getOraclePriceRate({
                    price,
                    loanDecimals,
                    collateralDecimals,
                  }),
                )
          }
        />
        {stEthRate.isAvailable && (
          <DataListRow
            label="DefiLlama price"
            info={DEFILLAMA_PRICE_INFO}
            value={renderLoaded(
              stEthRate.isPending,
              168,
              stEthRate.data === undefined
                ? undefined
                : toPriceLine(stEthRate.data.toFixed(OUTSIDE_RATE_DIGITS)),
            )}
          />
        )}
      </Stack>
    </RiskGroup>
  );
};
