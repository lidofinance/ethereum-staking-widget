import type { PublicQuery } from './public-query';

/** for a 1:1 quote: nothing to read */
export const NO_RATE: PublicQuery<null> = {
  queryKey: ['none'],
  queryFn: async () => null,
};
