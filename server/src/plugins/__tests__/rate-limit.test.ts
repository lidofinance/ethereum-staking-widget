import Fastify, { type FastifyInstance } from 'fastify';

import { NETWORK_LIMIT_FACTOR } from '../../utils/client-key.js';
import { rateLimitPlugin } from '../rate-limit.js';

const MAX = 2;
const CLIENT = '203.0.113.7';
const OTHER_CLIENT = '203.0.113.8';

describe('rateLimitPlugin', () => {
  let fastify: FastifyInstance;

  beforeEach(async () => {
    fastify = Fastify({ trustProxy: true });
    await fastify.register(rateLimitPlugin, { max: MAX, timeWindow: 60_000 });
    fastify.get('/', async () => 'ok');
  });

  afterEach(() => fastify.close());

  const getStatus = async (
    headers: Record<string, string>,
    remoteAddress?: string,
  ) => (await fastify.inject({ url: '/', headers, remoteAddress })).statusCode;

  const spendLimit = async (headers: Record<string, string>) => {
    for (let index = 0; index < MAX; index += 1) {
      expect(await getStatus(headers)).toBe(200);
    }
  };

  it('counts a client by its edge address whatever X-Forwarded-For says', async () => {
    const statuses: number[] = [];
    for (let index = 1; index <= MAX + 1; index += 1) {
      statuses.push(
        await getStatus({
          'cf-connecting-ip': CLIENT,
          'x-forwarded-for': `198.51.100.${index}, ${CLIENT}`,
        }),
      );
    }
    expect(statuses).toEqual([200, 200, 429]);
  });

  it('does not spend the limit of an address named in X-Forwarded-For', async () => {
    await spendLimit({
      'cf-connecting-ip': CLIENT,
      'x-forwarded-for': `${OTHER_CLIENT}, ${CLIENT}`,
    });
    expect(
      await getStatus({
        'cf-connecting-ip': OTHER_CLIENT,
        'x-forwarded-for': OTHER_CLIENT,
      }),
    ).toBe(200);
  });

  it('counts one IPv6 /64 as one client', async () => {
    await spendLimit({ 'cf-connecting-ip': '2001:db8:1:2::1' });
    expect(await getStatus({ 'cf-connecting-ip': '2001:db8:1:2::2' })).toBe(
      429,
    );
    expect(await getStatus({ 'cf-connecting-ip': '2001:db8:1:3::1' })).toBe(
      200,
    );
  });

  describe('for an IPv6 /48', () => {
    const NETWORK_MAX = MAX * NETWORK_LIMIT_FACTOR;
    const getClient = (index: number) => ({
      'cf-connecting-ip': `2001:db8:1:${index.toString(16)}::1`,
    });

    it('limits its clients together', async () => {
      for (let index = 0; index < NETWORK_MAX; index += 1) {
        expect(await getStatus(getClient(index))).toBe(200);
      }
      const refused = await fastify.inject({
        url: '/',
        headers: getClient(NETWORK_MAX),
      });
      expect(refused.statusCode).toBe(429);
      expect(Number(refused.headers['retry-after'])).toBeGreaterThan(0);
      expect(await getStatus({ 'cf-connecting-ip': '2001:db8:2::1' })).toBe(
        200,
      );
      expect(await getStatus({ 'cf-connecting-ip': CLIENT })).toBe(200);
    });

    it('does not count what a client sends over its own limit', async () => {
      await spendLimit(getClient(0));
      for (let index = 0; index < NETWORK_MAX; index += 1) {
        expect(await getStatus(getClient(0))).toBe(429);
      }
      expect(await getStatus(getClient(1))).toBe(200);
    });
  });

  it('counts by the socket peer without the edge header', async () => {
    await spendLimit({ 'x-forwarded-for': CLIENT });
    expect(await getStatus({ 'x-forwarded-for': OTHER_CLIENT })).toBe(429);
    expect(await getStatus({}, OTHER_CLIENT)).toBe(200);
  });
});
