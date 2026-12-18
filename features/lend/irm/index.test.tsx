import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderToStaticMarkup } from 'react-dom/server';
import { resolveLendDeployment } from 'modules/lend/deployments';
import type { MarketSnapshot } from 'modules/lend/reads';

import { InterestRateModel } from './index';

const { read } = vi.hoisted(() => ({ read: vi.fn() }));
vi.mock('modules/lend/reads', () => ({ readLendIrm: read }));
vi.mock('modules/web3', () => ({ useEthUsd: () => ({}) }));
vi.mock('utils/etherscan', () => ({ getEtherscanAddressLink: vi.fn() }));
vi.mock('wagmi', () => ({ usePublicClient: () => ({}) }));
vi.mock('./rate-chart', () => ({ default: () => null }));

it('finishes slow IRM reads across polls and hides a curve after a failed refresh', async () => {
  const cache = new QueryClient();
  const market = resolveLendDeployment(1, 'mainnet')?.markets[0];
  if (!market) throw new Error('Missing market fixture');
  const render = (blockNumber: bigint, available = true) => {
    const snapshot = {
      chainId: 1,
      deployment: 'mainnet',
      market,
      blockNumber,
      utilizationWad:
        blockNumber === 10n ? 759999999999999999n : 760000000000000000n,
      rates: available ? { borrowApy: 4 } : undefined,
    } as MarketSnapshot;
    return renderToStaticMarkup(
      <QueryClientProvider client={cache}>
        <InterestRateModel id="eth" snapshot={snapshot} />
      </QueryClientProvider>,
    );
  };
  const curve = {
    target: { utilization: 90 },
    current: { utilization: 75 },
    borrowToTarget: 0n,
    implementation: '0x123456789',
  };
  const pending = Promise.withResolvers<typeof curve>();
  read.mockReturnValueOnce(pending.promise);
  render(10n);
  const [query] = cache.getQueryCache().getAll();
  const first = query.fetch();
  render(11n);
  render(12n);
  expect(cache.getQueryCache().getAll()).toHaveLength(1);
  pending.resolve(curve);
  await first;
  expect(render(12n)).toContain('75.99%');
  expect(render(12n)).toContain('Live data is temporarily unavailable');
  read.mockResolvedValueOnce({ ...curve, current: { utilization: 76 } });
  await query.fetch();
  expect(read.mock.calls[1][1].blockNumber).toBe(12n);
  expect(render(13n)).toContain('76%');
  expect(render(13n)).not.toContain('Live data is temporarily unavailable');
  expect(render(13n, false)).not.toContain('76%');
  render(13n);
  read.mockRejectedValueOnce(new Error('Unavailable'));
  await expect(query.fetch()).rejects.toThrow('Unavailable');
  expect(render(13n)).not.toContain('76%');
  expect(render(13n)).toContain('load rate model');
  expect(render(13n, false)).not.toContain('Try again');
  cache.clear();
});
