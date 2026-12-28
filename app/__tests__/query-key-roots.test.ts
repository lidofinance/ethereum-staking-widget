import { describe, expect, it } from 'vitest';

import { ACCOUNT_READ_QUERY_KEYS, isQueryKeyScopeRoot } from 'modules/query';

// every feature's and module's keys live in its own `query-keys.ts`
const keyFiles = import.meta.glob<Record<string, unknown>>(
  [
    '/app/**/query-keys.ts',
    '/config/**/query-keys.ts',
    '/features/**/query-keys.ts',
    '/modules/**/query-keys.ts',
    '/providers/**/query-keys.ts',
    '/shared/**/query-keys.ts',
    '/utils/**/query-keys.ts',
  ],
  { eager: true },
);

const roots = Object.entries(keyFiles).flatMap(([file, exports]) =>
  Object.values(exports)
    .filter(isQueryKeyScopeRoot)
    .map((scope) => ({ file, root: scope.all[0] })),
);

describe('query key roots', () => {
  it('finds the key files', () => {
    expect(roots.length).toBeGreaterThan(0);
  });

  it('gives every root one owner', () => {
    const owners = new Map<string, string[]>();
    for (const { file, root } of roots) {
      owners.set(root, [...(owners.get(root) ?? []), file]);
    }
    const shared = [...owners].filter(([, files]) => files.length > 1);
    expect(shared).toEqual([]);
  });

  it("keeps clear of wagmi's key names", () => {
    const wagmiNames = ACCOUNT_READ_QUERY_KEYS.map((key) => key[0]);
    expect(roots.filter(({ root }) => wagmiNames.includes(root))).toEqual([]);
  });
});
