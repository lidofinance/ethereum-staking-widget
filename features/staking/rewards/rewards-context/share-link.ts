import { config } from 'config';

/** this page's link with `address`; on IPFS the hash router reads it from the hash */
export const getRewardsShareLink = (address: string) => {
  const { origin, pathname, hash } = window.location;
  const query = new URLSearchParams({ address }).toString();
  if (!config.ipfsMode) return `${origin}${pathname}?${query}`;
  const route = hash.slice(1).split('?')[0] || '/';
  return `${origin}${pathname}#${route}?${query}`;
};
