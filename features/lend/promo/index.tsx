import type { ReactNode } from 'react';
import { DarkThemeProvider, Stack, TokenIcon } from '@lidofinance/lido-app-ui';

import { ethCoins, treasuryCoins, TreasuryIcon } from 'assets/lend';

import { marketTokens } from '../display';
import type { LendMarketId } from '../routing/pages';
import { MaxLtv } from './max-ltv';
import {
  Actions,
  Artwork,
  Banner,
  Bottom,
  Caption,
  Content,
  Exposure,
  Headline,
  Label,
} from './styles';

type PromoProps = {
  id: LendMarketId;
  children?: ReactNode;
  catalog?: boolean;
  actions?: ReactNode;
  bottom?: ReactNode;
};

export const MarketPromo = ({
  id,
  children,
  catalog = false,
  actions,
  bottom,
}: PromoProps) => {
  const { loan, wrappedLoan, collateral } = marketTokens(id);
  const isEth = id === 'eth';
  const buttons = catalog ? actions : children;
  return (
    <DarkThemeProvider>
      <Banner $eth={isEth} $catalog={catalog}>
        <Artwork $eth={isEth} $catalog={catalog}>
          <img src={isEth ? ethCoins : treasuryCoins} alt="" />
        </Artwork>
        <Content $catalog={catalog}>
          <Caption $eth={isEth} $catalog={catalog}>
            <Label>
              <Stack as="span" direction="row" gap={0} aria-hidden="true">
                <TokenIcon token={loan} width={24} height={24} />
                {isEth ? (
                  <TokenIcon token="wstETH" width={24} height={24} />
                ) : (
                  <TreasuryIcon width={24} height={24} />
                )}
              </Stack>
              <span>
                {wrappedLoan}
                <span> | </span>
                {collateral}
              </span>
              <MaxLtv id={id} />
            </Label>
            {isEth && (
              <Headline $catalog={catalog}>
                <b>Lend (w)ETH, backed exclusively by Lido stETH.</b> Withdraw
                anytime as (w)ETH or wstETH, depending on available liquidity.
              </Headline>
            )}
            {buttons && <Actions>{buttons}</Actions>}
            {isEth && (
              <Exposure $catalog={catalog}>
                <span>Asset risk exposure:</span>
                {(['stETH', 'wstETH'] as const).map((token) => (
                  <Stack
                    key={token}
                    as="span"
                    direction="row"
                    gap={6}
                    align="center"
                  >
                    <TokenIcon token={token} width={20} height={20} />
                    <span>
                      {token}
                      {token === 'stETH' && ','}
                    </span>
                  </Stack>
                ))}
              </Exposure>
            )}
          </Caption>
          {catalog && children}
        </Content>
        {bottom && <Bottom>{bottom}</Bottom>}
      </Banner>
    </DarkThemeProvider>
  );
};
