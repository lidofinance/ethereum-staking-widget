import type { MarketSnapshot } from 'modules/lend/reads';

import type { useLendMarket } from '../data/use-lend-market';
import type { useLoanPrice } from '../display';
import type { LendMarketId } from '../routing/pages';

export type PositionProps = {
  id: LendMarketId;
  snapshot: MarketSnapshot;
  position: ReturnType<typeof useLendMarket>['position'];
  price: ReturnType<typeof useLoanPrice>;
};

export type BalanceProps = Omit<PositionProps, 'position'> & {
  data: NonNullable<PositionProps['position']['data']>;
};
