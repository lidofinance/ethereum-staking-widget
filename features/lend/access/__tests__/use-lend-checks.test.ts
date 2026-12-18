import { config } from 'config';
import { resolveLendDeployment } from 'modules/lend/deployments';
import { renderHook } from 'shared/test-utils/tx-test-utils';

import { useLendChecks } from '../use-lend-checks';

const { useQuery } = vi.hoisted(() => ({ useQuery: vi.fn() }));
vi.mock('@tanstack/react-query', () => ({ useQuery }));
vi.mock('config', () => ({
  config: {
    defaultChain: 560048,
    lendDeployment: 'hoodi-testnet',
    ipfsMode: false,
    addressApiValidationEnabled: true,
  },
}));

const account = '0x1000000000000000000000000000000000000000';
const verified = (id: string, deployment = 'hoodi-testnet') => {
  const market = resolveLendDeployment(560048, deployment)?.markets.find(
    (item) => item.id === id,
  );
  if (!market) throw new Error('Missing market fixture');
  return { chainId: 560048, deployment, market, blockNumber: 1n };
};
const fetchMock = vi.fn();
const region = { country: 'DE', availability: 'full' };
const confirmed = { 'x-geo-verified': '1' };
const upstream = { 'x-validation-source': 'upstream' };
const reply = (data: unknown, headers: Record<string, string>) =>
  Response.json(data, {
    headers: { 'cache-control': 'private, no-store', ...headers },
  });

const read = (check: 'geo' | 'screening', response: Response) => {
  renderHook(() => useLendChecks(verified('usdc-dejaaa'), account));
  fetchMock.mockResolvedValueOnce(response);
  const query = useQuery.mock.calls.find(
    ([options]) => options.queryKey[1] === check,
  )?.[0];
  return query.queryFn({ signal: new AbortController().signal });
};

describe('Lend service checks', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock);
    useQuery.mockReturnValue({ fetchStatus: 'fetching', isSuccess: false });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.clearAllMocks();
    vi.restoreAllMocks();
  });

  it.each(['usdc-dejaaa', 'usdc-dejtrsy', 'eth'] as const)(
    'requests checks for %s',
    (market) => {
      const checks = renderHook(() => useLendChecks(verified(market), account));
      expect(checks).toEqual({
        verifiedMarket: market,
        verifiedRegion: false,
        screenedAccount: null,
      });
      expect(useQuery.mock.calls[0][0].enabled).toBe(market !== 'eth');
      expect(useQuery.mock.calls[1][0].enabled).toBe(true);
      expect(useQuery.mock.calls[1][0].queryKey).toContain(account);
    },
  );

  it.each([
    { fetchStatus: 'fetching', isSuccess: true },
    { fetchStatus: 'paused', isSuccess: true },
    { fetchStatus: 'idle', isSuccess: false },
    { fetchStatus: 'idle', isSuccess: true, isStale: true },
  ])('does not trust previous data during %j', (state) => {
    useQuery
      .mockReturnValueOnce({ ...state, data: true })
      .mockReturnValueOnce({ ...state, data: account });
    expect(
      renderHook(() => useLendChecks(verified('usdc-dejtrsy'), account)),
    ).toEqual({
      verifiedMarket: 'usdc-dejtrsy',
      verifiedRegion: false,
      screenedAccount: null,
    });
  });

  it.each([
    undefined,
    verified('eth', 'hoodi-pilot-2'),
    { ...verified('eth'), chainId: 10 },
  ])('requires verification for this deployment', (result) => {
    expect(
      renderHook(() => useLendChecks(result, account)).verifiedMarket,
    ).toBeUndefined();
    expect(useQuery.mock.calls.every(([query]) => !query.enabled)).toBe(true);
  });

  it('accepts verified results when both checks finish', () => {
    const ready = { fetchStatus: 'idle', isSuccess: true, isStale: false };
    useQuery
      .mockReturnValueOnce({ ...ready, data: true })
      .mockReturnValueOnce({ ...ready, data: account });
    expect(
      renderHook(() => useLendChecks(verified('usdc-dejaaa'), account)),
    ).toEqual({
      verifiedMarket: 'usdc-dejaaa',
      verifiedRegion: true,
      screenedAccount: account,
    });
  });

  it('disallows a cached verdict if the API is disabled', () => {
    vi.spyOn(config, 'addressApiValidationEnabled', 'get').mockReturnValue(
      false,
    );
    useQuery.mockReturnValue({
      fetchStatus: 'idle',
      isSuccess: true,
      data: account,
    });
    expect(
      renderHook(() => useLendChecks(verified('eth'), account)).screenedAccount,
    ).toBeNull();
    expect(useQuery.mock.calls[1][0].enabled).toBe(false);
  });

  it('requires a verified full region with a resolved country', async () => {
    expect(await read('geo', reply(region, confirmed))).toBe(true);
    expect(await read('geo', reply(region, {}))).toBeNull();
    expect(
      await read('geo', reply({ ...region, country: 'US' }, confirmed)),
    ).toBe(false);
    for (const country of ['XX', null]) {
      expect(
        await read('geo', reply({ ...region, country }, confirmed)),
      ).toBeNull();
    }
    expect(
      await read(
        'geo',
        reply({ ...region, availability: 'limited' }, confirmed),
      ),
    ).toBe(false);
  });

  it('binds a positive upstream decision to this account only', async () => {
    expect(await read('screening', reply({ isValid: true }, upstream))).toBe(
      account,
    );
    expect(fetchMock.mock.calls[0][0]).toBe(
      `/api/validation?address=${account}&fresh=1`,
    );
    expect(
      await read('screening', reply({ isValid: false }, upstream)),
    ).toBeNull();
    expect(
      await read(
        'screening',
        reply({ isValid: true }, { 'x-validation-source': 'file' }),
      ),
    ).toBeNull();
    expect(await read('screening', reply({ isValid: true }, {}))).toBeNull();
  });

  it.each(['geo', 'screening'] as const)(
    'fails the %s query on invalid JSON shape, cacheable or failed responses',
    async (check) => {
      await expect(read(check, reply({}, {}))).rejects.toThrow();
      await expect(
        read(
          check,
          Response.json(
            { ...region, isValid: true },
            { headers: { ...upstream, ...confirmed } },
          ),
        ),
      ).rejects.toThrow();
      for (const status of [429, 503]) {
        await expect(
          read(check, new Response(null, { status })),
        ).rejects.toThrow();
      }
    },
  );
});
