import { Writable } from 'node:stream';
import Fastify from 'fastify';

import { loggerOptions } from '../../logger.js';
import { replyNotFound } from '../reply-not-found.js';
import { summarizeHttpArgs } from '../summarize-http-args.js';

const collectLines = async (url: string) => {
  const lines: Record<string, unknown>[] = [];
  const stream = new Writable({
    write(chunk, _encoding, done) {
      lines.push(JSON.parse(String(chunk)));
      done();
    },
  });
  const app = Fastify({ logger: { ...loggerOptions, level: 'info', stream } });
  app.setNotFoundHandler(replyNotFound);
  app.get('/api/thing', async () => ({ ok: true }));
  await app.inject({ url, headers: { authorization: 'secret-value' } });
  await app.close();
  return lines;
};

describe('request logs', () => {
  it('carry the method, the path and the status', async () => {
    const lines = await collectLines('/api/thing?address=abc');
    expect(lines).toContainEqual(
      expect.objectContaining({
        msg: 'incoming request',
        req: { method: 'GET', url: '/api/thing' },
      }),
    );
    expect(lines).toContainEqual(
      expect.objectContaining({
        msg: 'request completed',
        res: { statusCode: 200 },
      }),
    );
  });

  it.each(['/api/thing', '/api/unknown'])(
    'carry no query, header or client address of %s',
    async (path) => {
      const lines = await collectLines(`${path}?address=abc`);
      expect(lines.length).toBeGreaterThan(0);
      const text = JSON.stringify(lines);
      expect(text).not.toContain('address=abc');
      expect(text).not.toContain('secret-value');
      expect(text).not.toContain('127.0.0.1');
    },
  );
});

describe('summarizeHttpArgs', () => {
  it('leaves other arguments as they are', () => {
    const args = [{ rpcSummary: { 1: 2 } }, 'startup'];
    expect(summarizeHttpArgs(args)).toBe(args);
    expect(summarizeHttpArgs(['message'])).toEqual(['message']);
  });
});
