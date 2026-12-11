import Fastify, { type FastifyInstance } from 'fastify';

import { configManifestRoute } from '../config-manifest.js';
import {
  fetchExternalManifest,
  getLastManifestSource,
} from '../../utils/external-manifest.js';

vi.mock('../../utils/external-manifest.js', () => ({
  fetchExternalManifest: vi.fn(),
  getLastManifestSource: vi.fn(),
}));

const fetchExternalManifestMock = vi.mocked(fetchExternalManifest);
const getLastManifestSourceMock = vi.mocked(getLastManifestSource);

const buildApp = async (): Promise<FastifyInstance> => {
  const app = Fastify({ logger: false });
  await app.register(configManifestRoute);
  return app;
};

describe('GET /api/config-manifest', () => {
  let app: FastifyInstance;

  beforeEach(async () => {
    getLastManifestSourceMock.mockReturnValue('file');
    app = await buildApp();
  });

  afterEach(async () => {
    await app.close();
    vi.resetAllMocks();
  });

  it('returns the manifest as JSON with its source header', async () => {
    const manifest = { '1': { config: { featureFlags: { a: true } } } };
    fetchExternalManifestMock.mockResolvedValue(manifest);

    const res = await app.inject({
      method: 'GET',
      url: '/api/config-manifest',
    });

    expect(res.statusCode).toBe(200);
    expect(res.headers['content-type']).toMatch(/^application\/json/);
    expect(res.headers['x-manifest-source']).toBe('file');
    expect(res.json()).toEqual(manifest);
  });

  // the body is embedded into a <script> element of every HTML response
  it('escapes "<" so the body cannot close the embedding script', async () => {
    const manifest = { '1': { note: '</script><script>alert(1)</script>' } };
    fetchExternalManifestMock.mockResolvedValue(manifest);

    const res = await app.inject({
      method: 'GET',
      url: '/api/config-manifest',
    });

    expect(res.body).not.toContain('<');
    expect(res.json()).toEqual(manifest);
  });
});
