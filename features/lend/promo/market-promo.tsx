import { DarkThemeProvider, Stack, TokenIcon } from '@lidofinance/lido-app-ui';

import { ethCoins, treasuryCoins, TreasuryIcon } from 'assets/lend';

import { LEND_MARKET_CONTENT } from '../consts';
import { MaxLtv } from './max-ltv';

import styles from './promo.module.css';

import type { ReactNode } from 'react';
import type { LendMarketId } from '../routing/pages';

const TOKEN_ICON_SIZE = 24;
const EXPOSURE_TOKENS = ['stETH', 'wstETH'] as const;

type MarketPromoProps = {
  marketId: LendMarketId;
  // the catalog card links to the market; the market page is its hero
  layout: 'catalog' | 'market';
  // next to the headline: the wallet button or the region notice
  actions?: ReactNode;
  // under the caption of a catalog card
  children?: ReactNode;
  // the account's position, under the hero
  bottom?: ReactNode;
};

export const MarketPromo = ({
  marketId,
  layout,
  actions,
  children,
  bottom,
}: MarketPromoProps) => {
  const { loanSymbol, marketLoanSymbol, collateralSymbol } =
    LEND_MARKET_CONTENT[marketId];
  const isEthMarket = marketId === 'eth';

  return (
    <DarkThemeProvider>
      <article
        className={styles.banner}
        data-collateral={isEthMarket ? 'eth' : 'treasury'}
        data-layout={layout}
      >
        <div className={styles.artwork}>
          <img src={isEthMarket ? ethCoins : treasuryCoins} alt="" />
        </div>
        <div className={styles.content}>
          <div className={styles.caption}>
            <div className={styles.label}>
              <Stack
                as="span"
                direction="row"
                gap={0}
                className={styles.tokenIcons}
                aria-hidden="true"
              >
                <TokenIcon
                  token={loanSymbol}
                  width={TOKEN_ICON_SIZE}
                  height={TOKEN_ICON_SIZE}
                />
                {isEthMarket ? (
                  <TokenIcon
                    token="wstETH"
                    width={TOKEN_ICON_SIZE}
                    height={TOKEN_ICON_SIZE}
                  />
                ) : (
                  <TreasuryIcon
                    width={TOKEN_ICON_SIZE}
                    height={TOKEN_ICON_SIZE}
                  />
                )}
              </Stack>
              <span className={styles.tokenNames}>
                {marketLoanSymbol}
                <span className={styles.tokenSeparator}> | </span>
                {collateralSymbol}
              </span>
              <MaxLtv marketId={marketId} />
            </div>
            {isEthMarket && (
              <h2 className={styles.headline}>
                <b>Lend (w)ETH, backed exclusively by Lido stETH.</b> Withdraw
                anytime as (w)ETH or wstETH, depending on available liquidity.
              </h2>
            )}
            {actions && <div className={styles.actions}>{actions}</div>}
            {isEthMarket && (
              <div className={styles.exposure}>
                <span className={styles.exposureTitle}>
                  Asset risk exposure:
                </span>
                {EXPOSURE_TOKENS.map((token, index) => (
                  <Stack
                    key={token}
                    as="span"
                    direction="row"
                    gap={6}
                    align="center"
                    className={styles.exposureToken}
                  >
                    <TokenIcon token={token} width={20} height={20} />
                    <span className={styles.exposureTokenName}>
                      {token}
                      {index < EXPOSURE_TOKENS.length - 1 && ','}
                    </span>
                  </Stack>
                ))}
              </div>
            )}
          </div>
          {children}
        </div>
        {bottom && <div className={styles.bottom}>{bottom}</div>}
      </article>
    </DarkThemeProvider>
  );
};
