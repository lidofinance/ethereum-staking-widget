import type { Query } from '@tanstack/react-query';

import type { RewardsHistoryFilter } from './backend';
import {
  rewardsHistoryQueryOptions,
  type RewardsHistoryPaging,
} from './queries';

const FILTER: RewardsHistoryFilter = {
  address: '0x0000000000000000000000000000000000000001',
  currency: 'usd',
  onlyRewards: true,
  archiveRate: true,
  sort: 'desc',
};
const FIRST_PAGE: RewardsHistoryPaging = { page: 0, pageSize: 10 };

const PREVIOUS_DATA = { events: [] } as never;

// the placeholder the query would show, coming from the previous one
const placeholderFrom = (
  previous: [RewardsHistoryFilter | null, RewardsHistoryPaging],
  next: [RewardsHistoryFilter | null, RewardsHistoryPaging],
) => {
  const { placeholderData } = rewardsHistoryQueryOptions(...next);
  const previousQuery = {
    queryKey: rewardsHistoryQueryOptions(...previous).queryKey,
  } as unknown as Query;
  return (
    placeholderData as unknown as (data: unknown, query: Query) => unknown
  )(PREVIOUS_DATA, previousQuery);
};

describe('rewardsHistoryQueryOptions placeholder', () => {
  it('keeps the page on screen while another page of it loads', () => {
    expect(
      placeholderFrom(
        [FILTER, FIRST_PAGE],
        [FILTER, { page: 1, pageSize: 10 }],
      ),
    ).toBe(PREVIOUS_DATA);
    expect(
      placeholderFrom(
        [FILTER, FIRST_PAGE],
        [FILTER, { page: 0, pageSize: 50 }],
      ),
    ).toBe(PREVIOUS_DATA);
  });

  it('shows no stale rows for another address, filter or currency', () => {
    const others: Partial<RewardsHistoryFilter>[] = [
      { address: '0x0000000000000000000000000000000000000002' },
      { onlyRewards: false },
      { archiveRate: false },
      { sort: 'asc' },
      { currency: 'eur' },
    ];
    others.forEach((change) => {
      expect(
        placeholderFrom(
          [FILTER, FIRST_PAGE],
          [{ ...FILTER, ...change }, FIRST_PAGE],
        ),
      ).toBeUndefined();
    });
  });

  it('has nothing to keep without an address', () => {
    expect(
      placeholderFrom([null, FIRST_PAGE], [FILTER, FIRST_PAGE]),
    ).toBeUndefined();
    expect(
      placeholderFrom([FILTER, FIRST_PAGE], [null, FIRST_PAGE]),
    ).toBeUndefined();
  });
});
