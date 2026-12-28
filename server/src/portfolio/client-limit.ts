import { LRUCache } from 'lru-cache';

import {
  getClientKey,
  getNetworkKey,
  NETWORK_LIMIT_FACTOR,
} from '../utils/client-key.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const MAX_CLIENTS = 20_000;

export type ClientLimitScope = 'positions' | 'rewards' | 'history';
export type ClientLimitName = 'addresses' | ClientLimitScope;
// per client and window: distinct wallets, and upstream calls per scope
export type ClientLimits = Record<ClientLimitName, number>;

export class ClientLimitError extends Error {
  constructor(
    readonly limit: ClientLimitName,
    readonly retryAfterSec: number,
  ) {
    super(`Portfolio client limit exceeded: ${limit}`);
  }
}

type ClientUsage = {
  resetAt: number;
  addresses: Set<string>;
  upstreamCalls: Record<ClientLimitScope, number>;
};

export type ClientLimiterOptions = {
  limits: ClientLimits;
  windowMs?: number;
  maxClients?: number;
  onLimit?: (limit: ClientLimitName) => void;
  now?: () => number;
};

export type ClientLimiter = {
  // throws ClientLimitError; a request without a client IP is not limited
  // returns a function that takes the counted call back when it was not made
  countRequest: (
    ip: string | undefined,
    address: string,
    scope: ClientLimitScope,
    isUpstreamCallNeeded: boolean,
  ) => () => void;
};

const nothingToUncount = () => undefined;

const scaleLimits = (limits: ClientLimits, factor: number): ClientLimits => ({
  addresses: limits.addresses * factor,
  positions: limits.positions * factor,
  history: limits.history * factor,
  rewards: limits.rewards * factor,
});

// in memory and per process, so a restart or another pod starts from zero
export const createClientLimiter = ({
  limits,
  windowMs = DAY_MS,
  maxClients = MAX_CLIENTS,
  onLimit,
  now = Date.now,
}: ClientLimiterOptions): ClientLimiter => {
  const usageByClient = new LRUCache<string, ClientUsage>({ max: maxClients });

  const getUsage = (usageKey: string, currentTime: number): ClientUsage => {
    const knownUsage = usageByClient.get(usageKey);
    if (knownUsage && currentTime < knownUsage.resetAt) return knownUsage;
    const usage: ClientUsage = {
      resetAt: currentTime + windowMs,
      addresses: new Set(),
      upstreamCalls: { positions: 0, rewards: 0, history: 0 },
    };
    usageByClient.set(usageKey, usage);
    return usage;
  };

  const networkLimits = scaleLimits(limits, NETWORK_LIMIT_FACTOR);

  return {
    countRequest: (ip, address, scope, isUpstreamCallNeeded) => {
      if (!ip) return nothingToUncount;
      const currentTime = now();
      const networkKey = getNetworkKey(ip);
      // the client itself, then its network: both must have room
      const counters = [
        {
          usage: getUsage(getClientKey(ip), currentTime),
          counterLimits: limits,
        },
        ...(networkKey
          ? [
              {
                usage: getUsage(networkKey, currentTime),
                counterLimits: networkLimits,
              },
            ]
          : []),
      ];

      for (const { usage, counterLimits } of counters) {
        const rejectOverLimit = (limit: ClientLimitName): never => {
          onLimit?.(limit);
          throw new ClientLimitError(
            limit,
            Math.max(1, Math.ceil((usage.resetAt - currentTime) / 1000)),
          );
        };

        const isNewAddress = !usage.addresses.has(address);
        if (isNewAddress && usage.addresses.size >= counterLimits.addresses) {
          rejectOverLimit('addresses');
        }
        if (
          isUpstreamCallNeeded &&
          usage.upstreamCalls[scope] >= counterLimits[scope]
        )
          rejectOverLimit(scope);
      }

      // a rejected request spends nothing
      for (const { usage } of counters) {
        usage.addresses.add(address);
        if (isUpstreamCallNeeded) usage.upstreamCalls[scope] += 1;
      }
      if (!isUpstreamCallNeeded) return nothingToUncount;

      let isCallUncounted = false;
      return () => {
        if (isCallUncounted) return;
        isCallUncounted = true;
        for (const { usage } of counters) {
          usage.upstreamCalls[scope] = Math.max(
            0,
            usage.upstreamCalls[scope] - 1,
          );
        }
      };
    },
  };
};
