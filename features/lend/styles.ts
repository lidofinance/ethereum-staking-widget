import styled from 'styled-components';
import { breakpointWidths, PageContent, Stack } from '@lidofinance/lido-app-ui';

export const tablet = `(width < ${breakpointWidths.md}px)`;
export const mobile = `(width < ${breakpointWidths.sm}px)`;

// The two-column catalog needs 688px for the market, 340px for features and a 32px gap.
export const stacked = '(width < 1064px)';

export const Content = styled(PageContent)<{ $catalog: boolean }>`
  && {
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
    box-sizing: border-box;
    width: 100%;
    max-width: ${({ $catalog }) => ($catalog ? 1124 : 1064)}px;
    margin: 0 auto;
    padding: ${({ $catalog }) => ($catalog ? 40 : 8)}px 32px 0;
    @media ${tablet} {
      padding-inline: 20px;
    }
    @media ${mobile} {
      padding-inline: 12px;
    }
  }
`;

export const MarketSections = styled(Stack)`
  && {
    gap: 44px;
  }
`;
