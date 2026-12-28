export type LoggedRequest = { method?: string; url?: string };
export type LoggedReply = { statusCode?: number };

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

/**
 * Fastify logs its live request and reply objects, whose fields are getters
 * that a copy of the argument loses. They are read here, before the copy: the
 * method, the path and the status, without the query, the headers or the IP.
 */
export const summarizeHttpArgs = (args: unknown[]): unknown[] => {
  const [first, ...rest] = args;
  if (!isRecord(first) || !(isRecord(first.req) || isRecord(first.res)))
    return args;
  const summary = { ...first };
  if (isRecord(first.req)) {
    const { method, url } = first.req as LoggedRequest;
    summary.req = { method, url: url?.split('?')[0] };
  }
  if (isRecord(first.res)) {
    const { statusCode } = first.res as LoggedReply;
    summary.res = { statusCode };
  }
  return [summary, ...rest];
};
