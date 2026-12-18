import {
  QueryClient,
  QueryClientProvider,
  QueryObserver,
  environmentManager,
  isServer,
} from '@tanstack/react-query';
import { renderToStaticMarkup } from 'react-dom/server';
import { createPublicClient, http } from 'viem';

import { resolveLendDeployment } from 'modules/lend/deployments';

import {
  marketScope,
  marketQueryOptions,
  positionQueryOptions,
} from '../queries';
import { lendKeys } from '../query-keys';
import { useLendMarket, useLendMarkets } from '../use-lend-market';

const { verify, readMarket, readPosition, wallet } = vi.hoisted(() => ({
  verify: vi.fn(),
  readMarket: vi.fn(),
  readPosition: vi.fn(),
  wallet: vi.fn(),
}));
vi.mock('modules/lend/verify-market', () => ({ verifyLendMarket: verify }));
vi.mock('modules/lend/reads', () => ({
  readLendMarket: readMarket,
  readLendPosition: readPosition,
}));
vi.mock('config', () => ({
  config: { defaultChain: 560048, lendDeployment: 'hoodi-testnet' },
}));
vi.mock('wagmi', () => ({ usePublicClient: () => client }));
vi.mock('modules/web3', () => ({ useDappStatus: wallet }));

const client = createPublicClient({ transport: http('https://rpc.test') });
const cache = new QueryClient();
const accountA = '0x1000000000000000000000000000000000000000';
const accountB = '0x2000000000000000000000000000000000000000';
const scope = marketScope(560048, 'hoodi-testnet', 'eth');
if (!scope) throw new Error('Missing market fixture');
const fixture = {
  ...scope,
  blockNumber: 12n,
  price: 42n,
  rates: { borrowRatePerSecond: 100n },
  market: resolveLendDeployment(560048, 'hoodi-testnet')?.markets[0],
};
const options = marketQueryOptions(client, scope);
const render = () => {
  let result!: ReturnType<typeof useLendMarket>;
  const Probe = () => {
    const [list] = useLendMarkets(['eth']);
    result = useLendMarket('eth');
    if (result.market.isCurrent) expect(list.data).toBe(result.market.data);
    return null;
  };
  renderToStaticMarkup(
    <QueryClientProvider client={cache}>
      <Probe />
    </QueryClientProvider>,
  );
  return result;
};

beforeEach(() => {
  verify.mockResolvedValue(fixture);
  readMarket.mockResolvedValue(fixture);
  readPosition.mockImplementation(async (_, __, account) => ({ account }));
  wallet.mockReturnValue({
    isDappActive: true,
    address: accountA,
    walletChainId: 560048,
  });
});

afterEach(() => {
  environmentManager.setIsServer(() => isServer);
  cache.clear();
  vi.useRealTimers();
  vi.resetAllMocks();
});

it('deduplicates the public read, polls only with observers and reuses metadata', async () => {
  vi.useFakeTimers();
  environmentManager.setIsServer(() => false);
  const a = new QueryObserver(cache, options).subscribe(() => {});
  const b = new QueryObserver(cache, options).subscribe(() => {});
  await vi.advanceTimersByTimeAsync(11999);
  expect(readMarket).toHaveBeenCalledTimes(1);
  a();
  await vi.advanceTimersByTimeAsync(1);
  expect(readMarket).toHaveBeenCalledTimes(2);
  await cache.invalidateQueries({ queryKey: lendKeys.market(scope) });
  expect(readMarket).toHaveBeenCalledTimes(3);
  expect(verify).toHaveBeenCalledTimes(1);
  b();
  await vi.advanceTimersByTimeAsync(24000);
  expect(readMarket).toHaveBeenCalledTimes(3);
});

it('isolates markets and deployments, rejecting an unknown chain or slug', async () => {
  await cache.query(options);
  expect(marketScope(1, 'hoodi-testnet', 'eth')).toBeUndefined();
  expect(marketScope(560048, 'hoodi-testnet', 'other')).toBeUndefined();
  expect(marketScope(560048, undefined, 'eth')).toBeUndefined();
  for (const other of [
    marketScope(560048, 'hoodi-pilot-2', 'eth'),
    marketScope(560048, 'hoodi-testnet', 'usdc-dejaaa'),
  ]) {
    readMarket.mockRejectedValueOnce(new Error('RPC failed'));
    await expect(
      cache.query(marketQueryOptions(client, other)),
    ).rejects.toThrow();
  }
  expect(render().market.data).toBe(fixture);
});

it('never returns a prior account, another chain, or a stale position after a failed market refresh', async () => {
  const snapshot = await cache.query(options);
  await cache.query(positionQueryOptions(client, snapshot, accountA));
  expect(render().position.data?.account).toBe(accountA);
  for (const address of [undefined, accountB]) {
    wallet.mockReturnValueOnce({
      address,
      isDappActive: !!address,
      walletChainId: 560048,
    });
    expect(render().position.data).toBeUndefined();
  }
  wallet.mockReturnValueOnce({
    address: accountA,
    isDappActive: true,
    walletChainId: 1,
  });
  expect(render().position.data).toBeUndefined();
  readMarket.mockRejectedValueOnce(new Error('RPC failed'));
  await new QueryObserver(cache, options).refetch();
  const result = render();
  expect(result.market.error).toBeTruthy();
  expect(result.market.data).toBeUndefined();
  expect(result.position.data).toBeUndefined();
});

it('cancels the private read on account change', async () => {
  const snapshot = await cache.query(options);
  readPosition.mockImplementationOnce(() => new Promise(() => {}));
  const observer = new QueryObserver(
    cache,
    positionQueryOptions(client, snapshot, accountA),
  );
  const stop = observer.subscribe(() => {});
  const signal = readPosition.mock.calls[0][3];
  observer.setOptions(positionQueryOptions(client, snapshot, accountB));
  expect(signal.aborted).toBe(true);
  await observer.refetch();
  expect(observer.getCurrentResult().data?.position.account).toBe(accountB);
  stop();
});

it('finishes a slow read across polls and keeps the previous pair for display only', async () => {
  const snapshot = await cache.query(options);
  let finish!: () => void;
  readPosition.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        finish = () => resolve({ account: accountA });
      }),
  );
  const observer = new QueryObserver(
    cache,
    positionQueryOptions(client, snapshot, accountA),
  );
  const stop = observer.subscribe(() => {});
  const signal = readPosition.mock.calls[0][3];
  const next = { ...snapshot, blockNumber: 13n };
  cache.setQueryData(options.queryKey, next);
  for (const update of [snapshot, next]) {
    observer.setOptions(positionQueryOptions(client, update, accountA));
    void observer.refetch({ cancelRefetch: false });
  }
  expect(signal.aborted).toBe(false);
  expect(readPosition).toHaveBeenCalledTimes(1);
  finish();
  await observer.refetch({ cancelRefetch: false });
  const old = render();
  expect(old.market.data?.blockNumber).toBe(12n);
  expect(old.position.data?.account).toBe(accountA);
  expect(old.position.isCurrent).toBe(false);
  expect(old.position.isLoading).toBe(false);
  expect(old.market.isStale).toBe(false);
  cache.setQueryData(options.queryKey, { ...next, blockNumber: 14n });
  expect(render().market.isStale).toBe(true);
  const current = cache.getQueryData(options.queryKey);
  observer.setOptions(positionQueryOptions(client, current, accountA));
  await observer.refetch({ cancelRefetch: false });
  expect(render().position.isCurrent).toBe(true);
  expect(render().market.data?.blockNumber).toBe(14n);
  stop();
});

it('drops the previous pair on an oracle or IRM failure even on the same block', async () => {
  const snapshot = await cache.query(options);
  await cache.query(positionQueryOptions(client, snapshot, accountA));
  for (const failed of [
    { ...snapshot, price: undefined, priceError: 'revert' as const },
    { ...snapshot, rates: undefined },
  ]) {
    cache.setQueryData(options.queryKey, failed);
    expect(render().position.data).toBeUndefined();
    expect(render().market.data?.price).toBe(failed.price);
    expect(render().market.data?.rates).toEqual(failed.rates);
  }
});
