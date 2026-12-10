import { downQuery } from '@lidofinance/lido-app-ui';

/** phones: lido-app-ui's `sm` and below */
export const MOBILE_QUERY = downQuery('sm');
export const MOBILE_MEDIA = `@media ${MOBILE_QUERY}`;
