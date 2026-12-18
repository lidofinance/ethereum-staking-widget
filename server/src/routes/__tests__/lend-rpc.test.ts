import Fastify from 'fastify';
import { encodeFunctionData, type Hash, zeroHash } from 'viem';
import { hoodi, mainnet } from 'viem/chains';

import { LEND_ABIS } from 'modules/lend/abi';
import { resolveLendDeployment } from 'modules/lend/deployments';

const { labels } = vi.hoisted(() => ({
  labels: vi.fn(() => ({ inc: vi.fn() })),
}));
vi.mock('../../metrics/index.js', () => ({
  default: {
    request: {
      apiTimingsExternal: { startTimer: () => vi.fn() },
      ethCallToAddress: { labels },
    },
  },
}));

const upstream = vi.fn(async () => Response.json({ id: 1, result: '0x' }));
const build = async (
  chain: number,
  deployment?: string,
  rawChain = String(chain),
) => {
  vi.resetModules();
  vi.stubGlobal('fetch', upstream);
  vi.stubEnv('DEFAULT_CHAIN', rawChain);
  vi.stubEnv('DEVNET_OVERRIDES', '');
  vi.stubEnv('SUPPORTED_CHAINS', '1,560048');
  vi.stubEnv('LEND_DEPLOYMENT', deployment);
  for (const id of [1, 560048])
    vi.stubEnv(`EL_RPC_URLS_${id}`, 'https://rpc.test');
  const app = Fastify();
  const { rpcRoute } = await import('../rpc.js');
  await app.register(rpcRoute);
  onTestFinished(() => app.close());
  return async (payload: object, chainId = chain) =>
    (
      await app.inject({
        method: 'POST',
        url: `/api/rpc?chainId=${chainId}`,
        payload,
      })
    ).json();
};

const fixture = (chain: number, key: string) => {
  const deployment = resolveLendDeployment(chain, key);
  if (!deployment) throw new Error('Missing Lend fixture');
  return deployment;
};

const call = (params: unknown, method = 'eth_call') => ({
  id: 1,
  method,
  params,
});
const read = (marketId: Hash) =>
  encodeFunctionData({
    abi: LEND_ABIS.lendCore,
    functionName: 'idToMarketParams',
    args: [marketId],
  });

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe('Lend RPC permissions', () => {
  it.each([
    [hoodi.id, 'hoodi-pilot-2'],
    [hoodi.id, 'hoodi-testnet'],
    [mainnet.id, 'mainnet'],
  ] as const)(
    'scopes %i to %s without granting logs or writes',
    async (chain, key) => {
      const inject = await build(chain, key);
      const deployment = fixture(chain, key);
      const to = deployment.core.toLowerCase();
      const tx = { to, data: read(deployment.markets[0].marketId) };
      const valid = call([tx, '0xff']);
      expect(await inject(valid)).toMatchObject({ result: '0x' });
      expect(labels).toHaveBeenCalledWith(
        expect.objectContaining({
          contractName: 'lendCore',
          methodDecoded: 'idToMarketParams',
        }),
      );
      expect(upstream).toHaveBeenCalledWith(
        'https://rpc.test',
        expect.objectContaining({ body: JSON.stringify(valid) }),
      );
      upstream.mockClear();
      const denied = [
        call([{ ...tx, data: read(zeroHash) }, 'latest']),
        call([{ ...tx, data: '0xa9059cbb' }, 'latest']),
        call([{ ...tx, value: '0x1' }, 'latest']),
        call([tx, 'latest', {}]),
        call([tx, '0x-1']),
        call([tx], 'eth_estimateGas'),
        call([{ address: to }], 'eth_getLogs'),
        ...(deployment.previousAdapters?.map((address) =>
          call([{ ...tx, to: address }, 'latest']),
        ) ?? []),
      ];
      for (const bad of denied) {
        expect(await inject(bad)).toMatchObject({ error: { code: -32602 } });
      }
      expect(await inject([valid, { ...denied[0], id: 2 }])).toMatchObject([
        { id: 2, error: { code: -32602 } },
      ]);
      expect(
        await inject(valid, chain === 1 ? hoodi.id : mainnet.id),
      ).toMatchObject({ error: { code: -32602 } });
      expect(upstream).not.toHaveBeenCalled();
    },
  );

  it.each([
    ['hoodi-testnet', ''],
    ['hoodi-testnet', 'abc'],
    ['hoodi-testnet', '560048invalid'],
    ...[
      undefined,
      '',
      'unknown',
      'constructor',
      'mainnet',
      'hoodi-pilot-2',
    ].map((key) => [key, String(hoodi.id)]),
  ])(
    'keeps testnet closed for deployment=%s DEFAULT_CHAIN=%s and preserves existing tokens',
    async (key, rawChain) => {
      const inject = await build(hoodi.id, key, rawChain);
      const { core, markets, bundler } = fixture(hoodi.id, 'hoodi-testnet');
      expect(
        await inject(
          call([{ to: core, data: read(markets[0].marketId) }, 'latest']),
        ),
      ).toMatchObject({ error: { code: -32602 } });
      expect(upstream).not.toHaveBeenCalled();
      expect(
        await inject(
          call([{ to: bundler.wstEth, data: '0x18160ddd' }, 'latest']),
        ),
      ).toMatchObject({ result: '0x' });
      expect(labels).toHaveBeenCalledWith(
        expect.objectContaining({ contractName: 'wsteth' }),
      );
    },
  );
});
