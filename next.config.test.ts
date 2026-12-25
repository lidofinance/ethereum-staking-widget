// @ts-expect-error the parser bundled with Next ships no type declarations
import { parse } from 'next/dist/compiled/path-to-regexp';
import { describe, expect, it, vi } from 'vitest';

import nextConfig from './next.config.mjs';

// next.config.mjs runs these on import: keep the test free of file writes,
// env logging and network requests.
vi.mock('./scripts/build-dynamics.mjs', () => ({ default: vi.fn() }));
vi.mock('./scripts/log-environment-variables.mjs', () => ({
  logEnvironmentVariables: vi.fn(),
}));
vi.mock('./scripts/startup-checks/rpc.mjs', () => ({
  startupCheckRPCs: vi.fn(),
}));
vi.mock('./scripts/startup-checks/validation-file.mjs', () => ({
  startupCheckValidationFile: vi.fn(),
}));
vi.mock('./scripts/startup-checks/config-manifest.mjs', () => ({
  startupCheckManifestFile: vi.fn(),
}));

type RouteToken = string | { prefix: string; modifier: string };

// A repeated parameter must cover whole path segments, so it needs a leading "/".
const hasRepeatedParamInsideSegment = (source: string) =>
  (parse(source) as RouteToken[]).some(
    (token) =>
      typeof token !== 'string' &&
      ['*', '+'].includes(token.modifier) &&
      token.prefix !== '/',
  );

describe('hasRepeatedParamInsideSegment', () => {
  it.each(['/icon:size*', '/icon:size+', '/icon-:size(\\d+)*'])(
    'rejects %s',
    (source) => {
      expect(hasRepeatedParamInsideSegment(source)).toBe(true);
    },
  );

  it.each(['/icon:size', '/token-lists/:path*', '/docs/:path+', '/(.*)'])(
    'accepts %s',
    (source) => {
      expect(hasRepeatedParamInsideSegment(source)).toBe(false);
    },
  );
});

describe('next.config route sources', () => {
  it.each(['headers', 'redirects'] as const)(
    '%s() repeats parameters only as whole path segments',
    async (routesKey) => {
      const routes: { source: string }[] = await nextConfig[routesKey]();
      const sources = routes.map(({ source }) => source);

      expect(sources).not.toHaveLength(0);
      expect(sources.filter(hasRepeatedParamInsideSegment)).toEqual([]);
    },
  );
});
