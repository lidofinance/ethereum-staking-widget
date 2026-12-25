import { fetchDefiLlamaStEthRate } from '../reads/defillama-rate';

import type { Address } from 'viem';

const WSTETH: Address = '0x7f39C581F595B53c5cb19bD0b3f8dA6c935E2Ca0';
const STETH: Address = '0xae7ab96520DE3A18E5e111B5EaAb095312D7fE84';
const TOKENS = { wstEth: WSTETH, stEth: STETH };

const fetchMock = vi.fn();
vi.stubGlobal('fetch', fetchMock);

const answer = (body: unknown, status = 200) =>
  fetchMock.mockResolvedValueOnce({
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  });

beforeEach(() => fetchMock.mockReset());

describe('fetchDefiLlamaStEthRate', () => {
  it('asks for the two tokens of mainnet and divides their prices', async () => {
    answer({
      coins: {
        // the answer may spell an address in another case
        [`ethereum:${WSTETH.toLowerCase()}`]: { price: 2400 },
        [`ethereum:${STETH}`]: { price: 2000 },
      },
    });

    expect(await fetchDefiLlamaStEthRate(TOKENS)).toBe(1.2);
    expect(fetchMock.mock.calls[0][0]).toBe(
      `https://coins.llama.fi/prices/current/ethereum:${WSTETH},ethereum:${STETH}`,
    );
  });

  it('rejects a failed request', async () => {
    answer({}, 500);

    await expect(fetchDefiLlamaStEthRate(TOKENS)).rejects.toThrow('500');
  });

  it('rejects an answer without a price of a token', async () => {
    answer({ coins: { [`ethereum:${WSTETH}`]: { price: 2400 } } });

    await expect(fetchDefiLlamaStEthRate(TOKENS)).rejects.toThrow(
      'no price of',
    );
  });

  it('rejects a price that is not a positive number', async () => {
    answer({
      coins: {
        [`ethereum:${WSTETH}`]: { price: 2400 },
        [`ethereum:${STETH}`]: { price: 0 },
      },
    });

    await expect(fetchDefiLlamaStEthRate(TOKENS)).rejects.toThrow();
  });

  it('rejects prices that give an implausible rate', async () => {
    answer({
      coins: {
        [`ethereum:${WSTETH}`]: { price: 2400 },
        [`ethereum:${STETH}`]: { price: 1e-300 },
      },
    });

    await expect(fetchDefiLlamaStEthRate(TOKENS)).rejects.toThrow(
      'implausible',
    );
  });
});
