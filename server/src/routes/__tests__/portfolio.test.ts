import Fastify, { type FastifyInstance } from 'fastify';

import { LIDO_TOKEN_ADDRESSES } from '../../portfolio/positions.js';
import {
  CACHE_DEFAULT_ERROR_HEADERS,
  CACHE_PORTFOLIO_HEADERS,
} from '../../utils/cache-control.js';
import { portfolioRoute } from '../portfolio.js';

const configMock = vi.hoisted(() => ({
  P2P_LAMBDA_API_KEY: undefined as string | undefined,
  P2P_LAMBDA_DISABLED: undefined as string | undefined,
  REWARDS_BACKEND: undefined as string | undefined,
}));

vi.mock('../../config.js', () => ({
  config: configMock,
  rpcProvidersUrls: {},
}));

vi.mock('../../metrics/index.js', () => {
  const counter = { labels: () => ({ inc: () => undefined }) };
  return {
    default: {
      request: {
        portfolioUpstreamRejected: counter,
        portfolioUpstreamCalls: counter,
        portfolioClientLimited: counter,
        portfolioStaleServed: counter,
        portfolioRequests: counter,
      },
    },
  };
});

vi.mock('../../portfolio/external-call-metric.js', () => ({
  measureExternalCall: (_url: string, request: () => unknown) => request(),
}));

const POSITIONS = '/api/portfolio/positions';
const REWARDS = '/api/portfolio/rewards';
const TRANSACTIONS = '/api/portfolio/transactions';
const ALL_ROUTES = [POSITIONS, REWARDS, TRANSACTIONS];

const LIDO_ADDRESS = [...LIDO_TOKEN_ADDRESSES][0];
const KEY = 'Bearer secret-key';
const KEY_WITH_NEWLINE = 'a\nb';

const row = {
  type: 'token',
  id: 'r1',
  chain_id: 'ethereum',
  chain_id_numeric: 1,
  chain_name: 'Ethereum',
  value_usd: 10,
  attributes: {
    category: 'wallet',
    position_id: 'pos-1',
    token_symbol: 'stETH',
    token_name: 'Liquid staked Ether',
    contract_address: LIDO_ADDRESS,
    decimals: 18,
    amount_string: '1',
    amount: 1,
    price_usd: 10,
    is_spam: false,
    value_incomplete: false,
  },
};

const pnlPayload = {
  data: [
    {
      category: 'wallet',
      position_id: 'pos-1',
      pnl_history: [{ reward_usd: 3 }],
      reward_history: [{ symbol: 'stETH', amount: 1 }],
    },
  ],
};

const payloadFor = (url: string): unknown => {
  if (url.includes('aggregated-pnl-history')) return pnlPayload;
  if (url.includes('/history')) return { data: [], next_page_token: null };
  return { positions: [row] };
};

// per-address hex so no call is served from the service cache
const addr = (n: number) => `0x${n.toString(16).padStart(40, '0')}`;

type PortfolioEnv = {
  P2P_LAMBDA_API_KEY?: string;
  P2P_LAMBDA_DISABLED?: string;
};

const fetchMock = vi.fn();
// status per url substring, default 200
let failures: Record<string, number> = {};

const mockFetch = () => {
  fetchMock.mockImplementation(async (url: string) => {
    const failed = Object.entries(failures).find(([part]) =>
      url.includes(part),
    );
    const status = failed ? failed[1] : 200;
    return {
      ok: status === 200,
      status,
      json: async () => payloadFor(url),
    };
  });
};

let app: FastifyInstance | undefined;

const load = async (env: PortfolioEnv): Promise<FastifyInstance> => {
  configMock.P2P_LAMBDA_API_KEY = env.P2P_LAMBDA_API_KEY;
  configMock.P2P_LAMBDA_DISABLED = env.P2P_LAMBDA_DISABLED;
  app = Fastify({ logger: false });
  await app.register(portfolioRoute);
  return app;
};

const call = (instance: FastifyInstance, route: string, address: string) =>
  instance.inject({ method: 'GET', url: route, query: { address } });

const statusOf = async (
  instance: FastifyInstance,
  route: string,
  address: string,
) => (await call(instance, route, address)).statusCode;

beforeEach(() => {
  failures = {};
  fetchMock.mockReset();
  mockFetch();
  vi.stubGlobal('fetch', fetchMock);
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});
afterEach(async () => {
  await app?.close();
  app = undefined;
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('portfolio routes wiring', () => {
  it('valid key: sends it in Authorization and answers 200', async () => {
    const instance = await load({ P2P_LAMBDA_API_KEY: KEY });
    const res = await call(instance, POSITIONS, addr(1));
    expect(res.statusCode).toBe(200);
    expect(res.headers['cache-control']).toBe(CACHE_PORTFOLIO_HEADERS);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBe(KEY);
  });

  it('serves all three routes with a valid key', async () => {
    const instance = await load({ P2P_LAMBDA_API_KEY: KEY });
    for (const route of ALL_ROUTES) {
      expect(await statusOf(instance, route, addr(2))).toBe(200);
    }
  });

  it.each([
    ['missing', undefined],
    ['empty', ''],
    ['newline', 'Bearer abc\ndef'],
    ['tab', 'abc\tdef'],
    ['DEL', 'abc\u007Fdef'],
  ])('%s key: 404 on every route, no fetch', async (_label, key) => {
    const instance = await load({ P2P_LAMBDA_API_KEY: key });
    for (const route of ALL_ROUTES) {
      const res = await call(instance, route, addr(3));
      expect(res.statusCode).toBe(404);
      expect(res.headers['cache-control']).toBe(CACHE_DEFAULT_ERROR_HEADERS);
    }
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('malformed key logs a warning', async () => {
    await load({ P2P_LAMBDA_API_KEY: KEY_WITH_NEWLINE });
    expect(console.warn).toHaveBeenCalledWith(
      expect.stringContaining('API_KEY is malformed'),
    );
  });

  it('rewards disabled: only rewards answers 503', async () => {
    const instance = await load({
      P2P_LAMBDA_API_KEY: KEY,
      P2P_LAMBDA_DISABLED: 'rewards',
    });
    const address = addr(4);
    expect(await statusOf(instance, POSITIONS, address)).toBe(200);
    expect(await statusOf(instance, REWARDS, address)).toBe(503);
    expect(await statusOf(instance, TRANSACTIONS, address)).toBe(200);
    expect(
      fetchMock.mock.calls.some(([url]) =>
        String(url).includes('aggregated-pnl-history'),
      ),
    ).toBe(false);
  });

  it('history disabled: only transactions answers 503', async () => {
    const instance = await load({
      P2P_LAMBDA_API_KEY: KEY,
      P2P_LAMBDA_DISABLED: 'history',
    });
    const address = addr(5);
    expect(await statusOf(instance, POSITIONS, address)).toBe(200);
    expect(await statusOf(instance, TRANSACTIONS, address)).toBe(503);
  });

  it.each(['all', 'ALL', 'rewards, all', 'false', 'reward', 'rewards,typo'])(
    'P2P_LAMBDA_DISABLED=%s: every route 503, no fetch',
    async (value) => {
      const instance = await load({
        P2P_LAMBDA_API_KEY: KEY,
        P2P_LAMBDA_DISABLED: value,
      });
      for (const route of ALL_ROUTES) {
        expect(await statusOf(instance, route, addr(6))).toBe(503);
      }
      expect(fetchMock).not.toHaveBeenCalled();
    },
  );

  it('malformed disabled value logs a warning', async () => {
    await load({ P2P_LAMBDA_API_KEY: KEY, P2P_LAMBDA_DISABLED: 'false' });
    expect(console.warn).toHaveBeenCalledWith(
      expect.stringContaining('P2P_LAMBDA_DISABLED is malformed'),
    );
  });

  it.each([undefined, '', ' '])(
    'disabled=%j: every route is on',
    async (value) => {
      const instance = await load({
        P2P_LAMBDA_API_KEY: KEY,
        P2P_LAMBDA_DISABLED: value,
      });
      for (const route of ALL_ROUTES) {
        expect(await statusOf(instance, route, addr(7))).toBe(200);
      }
    },
  );

  it('429 from one scope pauses all scopes', async () => {
    const instance = await load({ P2P_LAMBDA_API_KEY: KEY });
    failures = { '/history': 429 };
    expect(await statusOf(instance, TRANSACTIONS, addr(8))).toBe(503);
    fetchMock.mockClear();
    expect(await statusOf(instance, POSITIONS, addr(9))).toBe(503);
    expect(await statusOf(instance, REWARDS, addr(10))).toBe(503);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('402 on positions pauses every kind of call: the quota is one', async () => {
    const instance = await load({ P2P_LAMBDA_API_KEY: KEY });
    const cached = addr(11);
    // positions for this address are cached before the quota runs out
    expect(await statusOf(instance, POSITIONS, cached)).toBe(200);
    failures = { '/portfolio/positions': 402 };
    expect(await statusOf(instance, POSITIONS, addr(12))).toBe(503);
    failures = {};
    fetchMock.mockClear();
    expect(await statusOf(instance, TRANSACTIONS, cached)).toBe(503);
    expect(await statusOf(instance, REWARDS, cached)).toBe(503);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('402 on rewards pauses positions and history too', async () => {
    const instance = await load({ P2P_LAMBDA_API_KEY: KEY });
    const cached = addr(13);
    expect(await statusOf(instance, POSITIONS, cached)).toBe(200);
    failures = { 'aggregated-pnl-history': 402 };
    expect(await statusOf(instance, REWARDS, cached)).toBe(503);
    failures = {};
    fetchMock.mockClear();
    expect(await statusOf(instance, POSITIONS, addr(15))).toBe(503);
    expect(await statusOf(instance, TRANSACTIONS, addr(16))).toBe(503);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
