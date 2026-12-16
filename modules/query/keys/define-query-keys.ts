declare const KEY_ARGS: unique symbol;
const LEAF = Symbol('query-key-leaf');
const SCOPE_ROOT = Symbol('query-key-scope-root');

/** a leaf whose key ends with an `Args` object; `void` for a key without one */
export type KeyArgs<Args extends object | void> = {
  readonly [LEAF]: true;
  readonly [KEY_ARGS]: Args;
};

/** a leaf keyed by a one-off args shape; prefer the building blocks */
export const keyBy = <Args extends object>() =>
  ({ [LEAF]: true }) as KeyArgs<Args>;

/** a leaf whose key is its path alone */
export const keyWithoutArgs = () => ({ [LEAF]: true }) as KeyArgs<void>;

type KeyTree = {
  readonly [name: string]: KeyArgs<object | void> | KeyTree;
} & { readonly all?: never };

type Path = readonly string[];

type LeafKeys<P extends Path, Args> = ([Args] extends [void]
  ? () => P
  : (args: Args) => readonly [...P, Args]) & {
  /** every key of this leaf, whatever its args */
  readonly all: P;
};

export type ScopeKeys<P extends Path, T extends KeyTree> = {
  /** every key under this scope */
  readonly all: P;
} & {
  readonly [K in Exclude<keyof T, 'all'> & string]: T[K] extends KeyArgs<
    infer Args
  >
    ? LeafKeys<readonly [...P, K], Args>
    : T[K] extends KeyTree
      ? ScopeKeys<readonly [...P, K], T[K]>
      : never;
};

const isLeaf = (node: unknown): node is KeyArgs<object | void> =>
  typeof node === 'object' && node !== null && LEAF in node;

const buildScope = (path: Path, tree: KeyTree): Record<string, unknown> => {
  const scope: Record<string, unknown> = { all: Object.freeze(path) };
  for (const [name, node] of Object.entries(tree)) {
    if (name === 'all') throw new Error(`query keys: "all" is reserved`);
    const childPath = Object.freeze([...path, name]);
    scope[name] = isLeaf(node)
      ? Object.assign(
          (args?: object) =>
            args === undefined ? childPath : [...childPath, args],
          { all: childPath },
        )
      : buildScope(childPath, node);
  }
  return scope;
};

/**
 * One feature's or module's query keys, nested by scope: every key is
 * `[root, ...scopes, leaf, args?]` and every node's `all` is its prefix.
 */
export const defineQueryKeys = <const Root extends string, T extends KeyTree>(
  root: Root,
  tree: T,
) =>
  Object.assign(buildScope([root], tree), {
    [SCOPE_ROOT]: true,
  }) as unknown as ScopeKeys<readonly [Root], T>;

/** a `defineQueryKeys` result: what the root uniqueness check collects */
export const isQueryKeyScopeRoot = (
  value: unknown,
): value is { readonly all: readonly [string] } =>
  typeof value === 'object' && value !== null && SCOPE_ROOT in value;
