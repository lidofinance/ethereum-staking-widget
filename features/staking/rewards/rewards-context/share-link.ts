import { config } from 'config';
import { getBasedHashHref } from 'utils/get-based-hash-href';

/** this page's link with `address`; on IPFS it goes into the hash route */
export const getRewardsShareLink = (address: string) => {
  const { origin, pathname, hash } = window.location;
  if (!config.ipfsMode) return `${origin}${pathname}?address=${address}`;
  const route = hash.slice(1).split('?')[0] ?? '';
  // the based href starts with "/": the gateway path drops its own
  const base = `${origin}${pathname}`.replace(/\/$/u, '');
  return `${base}${getBasedHashHref(route, { address })}`;
};
