import Fastify from 'fastify';

/**
 * Integration tests for THE security-critical surface (see rpc.ts header):
 * method allowlist, eth_call/eth_getLogs address allowlists, batch cap,
 * log-range cap, response-size cap, whole-batch refusal, failover.
 * The real allowlist module and the real proxy package are used on
 * purpose — they are part of the surface.
 */

vi.mock('../../config.js', () => ({
  config: { NODE_ENV: 'test', DEFAULT_CHAIN: 1 },
  PROVIDER_MAX_BATCH: 20,
  rpcProvidersUrls: {
    1: ['https://rpc-primary.test/KEY', 'https://rpc-fallback.test/KEY'],
  },
}));

const { startTimerMock, callLabelsMock, blockedIncMock } = vi.hoisted(() => ({
  startTimerMock: vi.fn(() => vi.fn()),
  callLabelsMock: vi.fn(() => ({ inc: vi.fn() })),
  blockedIncMock: vi.fn(),
}));
vi.mock('../../metrics/index.js', () => ({
  default: {
    request: {
      apiTimingsExternal: { startTimer: startTimerMock },
      ethCallToAddress: { labels: callLabelsMock },
      rpcRequestBlocked: { inc: blockedIncMock },
    },
  },
}));

import { rpcRoute } from '../rpc.js';
import {
  allowedCallAddresses,
  allowedLogsAddresses,
} from '../../data/rpc-allowlist.js';
import { rateLimitPlugin } from '../../plugins/rate-limit.js';
import { enforceJsonOnly } from '../../utils/enforce-json-only.js';
import { MAX_CALL_GAS } from '../../utils/limit-call-gas.js';
import { USER_AGENT } from 'config/groups/app';
import { LEND_DEPLOYMENTS } from 'modules/lend/deployments';

const fetchMock = vi.fn();
vi.stubGlobal('fetch', fetchMock);

// a new response on every call: a body is read once
const answerUpstream = (data: unknown, status = 200) =>
  fetchMock.mockImplementation(
    async () =>
      new Response(JSON.stringify(data), {
        status,
        headers: { 'content-type': 'application/json' },
      }),
  );

const sentBodies = () =>
  fetchMock.mock.calls.map(([, init]) => JSON.parse(init.body as string));

const [ALLOWED_CALL_ADDRESS] = allowedCallAddresses[1] ?? [];
const [ALLOWED_LOGS_ADDRESS] = allowedLogsAddresses[1] ?? [];
const FORBIDDEN_ADDRESS = '0x000000000000000000000000000000000000dead';
const BLOCK_HASH = `0x${'ab'.repeat(32)}`;
const RPC_URL = '/api/rpc?chainId=1';

const buildApp = async () => {
  const app = Fastify({ logger: false });
  await app.register(rpcRoute);
  return app;
};

const rpcCall = (method: string, params?: unknown, id = 1) => ({
  jsonrpc: '2.0',
  id,
  method,
  params,
});

describe('/api/rpc', () => {
  let app: Awaited<ReturnType<typeof buildApp>>;

  const post = (payload: unknown, url = RPC_URL) =>
    app.inject({ method: 'POST', url, payload: payload as object });

  const getLogs = (filter: object) => post(rpcCall('eth_getLogs', [filter]));

  beforeEach(async () => {
    vi.clearAllMocks();
    fetchMock.mockReset();
    app = await buildApp();
  });

  afterEach(async () => {
    await app.close();
  });

  it('has non-empty allowlists for mainnet (test precondition)', () => {
    expect(ALLOWED_CALL_ADDRESS).toBeTruthy();
    expect(ALLOWED_LOGS_ADDRESS).toBeTruthy();
  });

  it('answers wrong methods with 404', async () => {
    const res = await app.inject({ method: 'GET', url: RPC_URL });
    expect(res.statusCode).toBe(404);
  });

  it('rejects a missing/invalid chainId with 400', async () => {
    for (const url of ['/api/rpc', '/api/rpc?chainId=abc']) {
      const res = await post(rpcCall('eth_blockNumber'), url);
      expect(res.statusCode).toBe(400);
    }
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('rejects an unconfigured chain with 400', async () => {
    const res = await post(rpcCall('eth_blockNumber'), '/api/rpc?chainId=999');
    expect(res.statusCode).toBe(400);
    expect(res.json().error).toContain('not configured');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('rejects batches over PROVIDER_MAX_BATCH and empty batches', async () => {
    const over = await post(
      Array.from({ length: 21 }, (_, i) =>
        rpcCall('eth_blockNumber', undefined, i),
      ),
    );
    expect(over.statusCode).toBe(400);
    expect(over.json().error).toContain('Too many');

    const empty = await post([]);
    expect(empty.statusCode).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('rejects params that are not an array, alone and inside a batch', async () => {
    const namedParams = rpcCall('eth_getLogs', {
      0: { address: ALLOWED_LOGS_ADDRESS, fromBlock: 'earliest' },
    });
    for (const payload of [
      namedParams,
      [rpcCall('eth_chainId'), namedParams],
    ]) {
      const res = await post(payload);
      expect(res.statusCode).toBe(400);
      expect(res.json().error).toContain('array');
    }
    expect(blockedIncMock).toHaveBeenCalledWith({
      reason: 'params not an array',
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('relays a call without params and one with null params', async () => {
    answerUpstream({ jsonrpc: '2.0', id: 1, result: '0x1' });
    for (const call of [
      { jsonrpc: '2.0', id: 1, method: 'eth_chainId' },
      { jsonrpc: '2.0', id: 1, method: 'eth_chainId', params: null },
    ]) {
      const res = await post(call);
      expect(res.statusCode).toBe(200);
    }
  });

  it('rejects a body that is not a JSON-RPC request', async () => {
    const res = await post([null]);
    expect(res.statusCode).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('answers a refusal as JSON with status 400 and counts it', async () => {
    const res = await post(rpcCall('eth_syncing'));
    expect(res.statusCode).toBe(400);
    expect(res.headers['content-type']).toContain('application/json');
    expect(res.json().error).toContain('not allowed');
    expect(blockedIncMock).toHaveBeenCalledWith({
      reason: 'method not allowed',
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('rejects a request whose key is spelled in another case', async () => {
    const res = await post(
      rpcCall('eth_call', [
        { to: ALLOWED_CALL_ADDRESS, To: FORBIDDEN_ADDRESS },
        'latest',
      ]),
    );
    expect(res.statusCode).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('rejects eth_call to a non-allowlisted address', async () => {
    const res = await post(
      rpcCall('eth_call', [{ to: FORBIDDEN_ADDRESS }, 'latest']),
    );
    expect(res.statusCode).toBe(400);
    expect(res.json().error).toContain('not allowed');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('rejects eth_call with a malformed `to` and without one', async () => {
    for (const call of [{ to: 'not-an-address' }, { data: '0x1234' }, {}]) {
      const res = await post(rpcCall('eth_call', [call, 'latest']));
      expect(res.statusCode).toBe(400);
    }
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('rejects eth_call with a state override', async () => {
    const res = await post(
      rpcCall('eth_call', [
        { to: ALLOWED_CALL_ADDRESS },
        'latest',
        { [ALLOWED_CALL_ADDRESS]: { code: '0x00' } },
      ]),
    );
    expect(res.statusCode).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  describe.each(['eth_estimateGas', 'linea_estimateGas'])('%s', (method) => {
    it('is forwarded for an allowlisted address, with or without a block', async () => {
      answerUpstream({ jsonrpc: '2.0', id: 1, result: '0x5208' });
      const tx = { from: FORBIDDEN_ADDRESS, to: ALLOWED_CALL_ADDRESS };
      for (const params of [[tx], [tx, 'latest']]) {
        const res = await post(rpcCall(method, params));
        expect(res.statusCode).toBe(200);
      }
      expect(fetchMock).toHaveBeenCalledTimes(2);
    });

    it.each([
      ['another address', [{ to: FORBIDDEN_ADDRESS }]],
      ['no address', [{ data: '0x6000' }]],
      ['a null address', [{ to: null, data: '0x6000' }]],
      [
        'a second spelling of `to`',
        [{ to: ALLOWED_CALL_ADDRESS, To: FORBIDDEN_ADDRESS }],
      ],
      ['no transaction', []],
      [
        'a state override',
        [
          { to: ALLOWED_CALL_ADDRESS },
          'latest',
          { [ALLOWED_CALL_ADDRESS]: { code: '0x00' } },
        ],
      ],
    ])('is refused with %s, alone and inside a batch', async (_, params) => {
      const estimate = rpcCall(method, params);
      for (const payload of [estimate, [rpcCall('eth_chainId'), estimate]]) {
        const res = await post(payload);
        expect(res.statusCode).toBe(400);
        expect(res.json().error).toContain('gas estimate');
      }
      expect(blockedIncMock).toHaveBeenCalledWith({
        reason: 'gas estimate not allowed',
      });
      expect(fetchMock).not.toHaveBeenCalled();
    });
  });

  it('forwards eth_call to an allowlisted address (any casing)', async () => {
    answerUpstream({ jsonrpc: '2.0', id: 1, result: '0x1' });
    const res = await post(
      rpcCall('eth_call', [
        { to: ALLOWED_CALL_ADDRESS.toUpperCase().replace('0X', '0x') },
        'latest',
      ]),
    );
    expect(res.statusCode).toBe(200);
    expect(res.json().result).toBe('0x1');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toBe('https://rpc-primary.test/KEY');
    expect(fetchMock.mock.calls[0][1].headers['user-agent']).toBe(USER_AGENT);
    // the call is counted by its address
    expect(callLabelsMock).toHaveBeenCalledTimes(1);
  });

  it('sends calls and estimates upstream with limited gas, alone and in a batch', async () => {
    answerUpstream({ jsonrpc: '2.0', id: 1, result: '0x' });
    const to = ALLOWED_CALL_ADDRESS;
    const limit = `0x${MAX_CALL_GAS.toString(16)}`;

    await post(rpcCall('eth_call', [{ to, gas: '0xffffffffffff' }, 'latest']));
    await post([
      rpcCall('eth_call', [{ to }, 'latest'], 1),
      rpcCall('eth_estimateGas', [{ to, gas: '0x5208' }], 2),
      rpcCall('eth_blockNumber', [], 3),
    ]);

    expect(sentBodies()).toEqual([
      rpcCall('eth_call', [{ to, gas: limit }, 'latest']),
      [
        rpcCall('eth_call', [{ to, gas: limit }, 'latest'], 1),
        rpcCall('eth_estimateGas', [{ to, gas: '0x5208' }], 2),
        rpcCall('eth_blockNumber', [], 3),
      ],
    ]);
  });

  it('keeps the rate limit and the document guard headers on a relayed answer', async () => {
    const guarded = Fastify({ logger: false });
    await guarded.register(enforceJsonOnly, { paths: ['/api/rpc'] });
    await guarded.register(rateLimitPlugin, { max: 5, timeWindow: 60_000 });
    await guarded.register(rpcRoute);
    answerUpstream({ jsonrpc: '2.0', id: 1, result: '0x1' });

    const res = await guarded.inject({
      method: 'POST',
      url: RPC_URL,
      payload: rpcCall('eth_blockNumber'),
    });
    await guarded.close();

    expect(res.statusCode).toBe(200);
    expect(res.headers['x-ratelimit-limit']).toBe('5');
    expect(res.headers['content-security-policy']).toBe('sandbox');
    expect(res.headers['content-type']).toContain('application/json');
  });

  it('sets the security headers on a relayed answer', async () => {
    answerUpstream({ jsonrpc: '2.0', id: 1, result: '0x1' });
    const res = await post(rpcCall('eth_blockNumber'));
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['strict-transport-security']).toContain('max-age');
  });

  it('relays an answer as JSON whatever type the upstream names', async () => {
    fetchMock.mockImplementation(
      async () =>
        new Response('<html>gateway error</html>', {
          status: 200,
          headers: { 'content-type': 'text/html' },
        }),
    );
    const res = await post(rpcCall('eth_blockNumber'));
    expect(res.headers['content-type']).toContain('application/json');
  });

  it('rejects eth_getLogs without an address (would return all chain logs)', async () => {
    for (const filter of [
      { fromBlock: '0x1', toBlock: '0x2' },
      { address: [], fromBlock: '0x1', toBlock: '0x2' },
    ]) {
      const res = await getLogs(filter);
      expect(res.statusCode).toBe(400);
      expect(res.json().error).toContain('address is invalid');
    }
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('rejects eth_getLogs for a non-allowlisted address (incl. inside an array)', async () => {
    const res = await getLogs({
      address: [ALLOWED_LOGS_ADDRESS, FORBIDDEN_ADDRESS],
      fromBlock: '0x1',
      toBlock: '0x2',
    });
    expect(res.statusCode).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('serves the logs of the Lend guardian contract and not of the Lend core', async () => {
    const { core, markets } = LEND_DEPLOYMENTS.mainnet;
    const logsOf = (address: string) =>
      getLogs({ address, fromBlock: '0x1', toBlock: '0x2' });
    answerUpstream({ jsonrpc: '2.0', id: 1, result: [] });

    const served = await logsOf(markets[0].guardianSignals);
    const refused = await logsOf(core);

    expect(served.json().result).toEqual([]);
    expect(refused.statusCode).toBe(400);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('serves eth_getLogs over exactly 20 000 blocks and rejects one more', async () => {
    answerUpstream({ jsonrpc: '2.0', id: 1, result: [] });
    const ranged = (toBlock: string) =>
      getLogs({ address: ALLOWED_LOGS_ADDRESS, fromBlock: '0x0', toBlock });

    const served = await ranged('0x4e20'); // 20 000
    const refused = await ranged('0x4e21'); // 20 001

    expect(served.statusCode).toBe(200);
    expect(refused.statusCode).toBe(400);
    expect(refused.json().error).toContain('range is invalid');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('rejects eth_getLogs bounds that name no checked range', async () => {
    const hugeBlock = `0x${'f'.repeat(300)}`;
    const filters = [
      { fromBlock: 'earliest', toBlock: 'latest' },
      { toBlock: '0x2' },
      {},
      { fromBlock: 1, toBlock: 2 },
      { fromBlock: '0x1', toBlock: 2 },
      { fromBlock: 'first', toBlock: '0x2' },
      // a range that runs backwards
      { fromBlock: '0x2', toBlock: '0x1' },
      // numbers past what a float holds exactly
      { fromBlock: '0x0', toBlock: hugeBlock },
      { fromBlock: hugeBlock, toBlock: `${hugeBlock}f` },
    ];
    for (const bounds of filters) {
      const res = await getLogs({ address: ALLOWED_LOGS_ADDRESS, ...bounds });
      expect(res.statusCode, JSON.stringify(bounds).slice(0, 60)).toBe(400);
    }
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('measures a range that ends in a block tag against the head of the chain', async () => {
    // the head is block 0x10000 = 65 536
    answerUpstream({ jsonrpc: '2.0', id: 1, result: '0x10000' });
    const fromBlock = (block: string, toBlock?: string) =>
      getLogs({ address: ALLOWED_LOGS_ADDRESS, fromBlock: block, toBlock });

    const far = await fromBlock('0x1', 'latest');
    const farWithoutEnd = await fromBlock('0x1');
    const near = await fromBlock('0xff00', 'latest');

    expect(far.statusCode).toBe(400);
    expect(farWithoutEnd.statusCode).toBe(400);
    expect(near.statusCode).toBe(200);
    // the head is asked for once, then only the served request goes upstream
    expect(sentBodies().map((body) => body.method)).toEqual([
      'eth_blockNumber',
      'eth_getLogs',
    ]);
  });

  it('serves eth_getLogs of one block by its hash, and only without bounds', async () => {
    answerUpstream({ jsonrpc: '2.0', id: 1, result: [] });
    const byHash = (extra: object) =>
      getLogs({
        address: ALLOWED_LOGS_ADDRESS,
        blockHash: BLOCK_HASH,
        ...extra,
      });

    const served = await byHash({});
    const withBound = await byHash({ fromBlock: '0x1' });
    const shortHash = await getLogs({
      address: ALLOWED_LOGS_ADDRESS,
      blockHash: '0xab',
    });

    expect(served.statusCode).toBe(200);
    expect(withBound.statusCode).toBe(400);
    expect(shortHash.statusCode).toBe(400);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('refuses the WHOLE batch when one call fails validation', async () => {
    const res = await post([
      rpcCall('eth_blockNumber', undefined, 1),
      rpcCall('eth_call', [{ to: FORBIDDEN_ADDRESS }], 2),
    ]);
    expect(res.statusCode).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('fails over to the next upstream URL', async () => {
    answerUpstream({ jsonrpc: '2.0', id: 1, result: '0x10' });
    fetchMock.mockRejectedValueOnce(new Error('ECONNREFUSED'));

    const res = await post(rpcCall('eth_blockNumber'));

    expect(res.json().result).toBe('0x10');
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock.mock.calls[1][0]).toBe('https://rpc-fallback.test/KEY');
  });

  it('fails over when an upstream answers with an error status', async () => {
    fetchMock.mockImplementation(
      async (url: string) =>
        new Response(
          JSON.stringify({ jsonrpc: '2.0', id: 1, result: '0x10' }),
          {
            status: url.includes('primary') ? 503 : 200,
          },
        ),
    );

    const res = await post(rpcCall('eth_blockNumber'));

    expect(res.statusCode).toBe(200);
    expect(res.json().result).toBe('0x10');
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('refuses an upstream answer that declares more than 1 MB', async () => {
    fetchMock.mockImplementation(
      async () =>
        new Response('{}', {
          status: 200,
          headers: { 'content-length': '1000001' },
        }),
    );
    const res = await post(rpcCall('eth_blockNumber'));
    expect(res.statusCode).toBe(413);
    expect(res.json().error).toContain('maximum limit');
  });

  it('cuts an upstream answer that grows over 1 MB while it is relayed', async () => {
    fetchMock.mockImplementation(
      async () => new Response('x'.repeat(1_200_000), { status: 200 }),
    );
    // the headers are sent by then: the client sees the connection end
    await expect(post(rpcCall('eth_blockNumber'))).rejects.toThrow();
    expect(blockedIncMock).toHaveBeenCalledWith({
      reason: 'response too large',
    });
  });

  it('answers 502 when every upstream answers with an error status', async () => {
    answerUpstream({ error: 'https://rpc-primary.test/KEY is down' }, 503);
    const res = await post(rpcCall('eth_blockNumber'));
    expect(res.statusCode).toBe(502);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(res.payload).not.toContain('rpc-primary.test');
    expect(() => res.json()).not.toThrow();
  });

  it('answers 500 when no upstream can be reached, without leaking URLs', async () => {
    fetchMock.mockRejectedValue(new Error('ECONNREFUSED rpc-primary.test'));
    const res = await post(rpcCall('eth_blockNumber'));
    expect(res.statusCode).toBe(500);
    expect(res.payload).not.toContain('rpc-primary.test');
    expect(() => res.json()).not.toThrow();
  });
});
