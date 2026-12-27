import { isIPv6 } from 'node:net';

const IPV6_GROUPS = 8;
const PREFIX_GROUPS = 4;
const NETWORK_GROUPS = 3;

// a /48 is one site with many /64, so it gets this many times a client's limit
export const NETWORK_LIMIT_FACTOR = 16;

// one home network rotates addresses inside its /64
const toIpv6Prefix = (ip: string, groupCount = PREFIX_GROUPS): string => {
  const [leadingPart, trailingPart] = ip.toLowerCase().split('::');
  const leadingGroups = leadingPart ? leadingPart.split(':') : [];
  let allGroups = leadingGroups;
  if (trailingPart !== undefined) {
    const trailingGroups = trailingPart ? trailingPart.split(':') : [];
    // a dotted IPv4 tail stands for two groups
    const trailingGroupCount =
      trailingGroups.length + (trailingPart.includes('.') ? 1 : 0);
    const zeroGroups = Array.from(
      {
        length: Math.max(
          0,
          IPV6_GROUPS - leadingGroups.length - trailingGroupCount,
        ),
      },
      () => '0',
    );
    allGroups = [...leadingGroups, ...zeroGroups, ...trailingGroups];
  }
  return allGroups
    .slice(0, groupCount)
    .map((group) => group.replace(/^0+(?=.)/, ''))
    .join(':');
};

export const getClientKey = (ip: string): string =>
  isIPv6(ip) ? `${toIpv6Prefix(ip)}::/64` : ip;

// the /48 around an IPv6 client; IPv4 has no wider key
export const getNetworkKey = (ip: string): string | null =>
  isIPv6(ip) ? `${toIpv6Prefix(ip, NETWORK_GROUPS)}::/48` : null;
