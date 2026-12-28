import { createGasEstimateGuard } from '../gas-estimate-guard.js';

const CHAIN_ID = 1;
const OTHER_CHAIN_ID = 10;
const KNOWN_CONTRACT = '0xAbCdEf0123456789aBcDeF0123456789AbCdEf01';
const UNKNOWN_CONTRACT = `0x${'1'.repeat(40)}`;

describe('createGasEstimateGuard', () => {
  const isRefusedEstimate = createGasEstimateGuard({
    [CHAIN_ID]: [KNOWN_CONTRACT],
  });

  describe.each(['eth_estimateGas', 'linea_estimateGas'])('%s', (method) => {
    it.each([
      ['as listed', [{ to: KNOWN_CONTRACT }]],
      ['in lower case', [{ to: KNOWN_CONTRACT.toLowerCase() }]],
      ['with a block', [{ to: KNOWN_CONTRACT }, 'latest']],
    ])('passes for a known contract %s', (_, params) => {
      expect(isRefusedEstimate({ method, params }, CHAIN_ID)).toBe(false);
    });

    it.each([
      ['an unknown contract', [{ to: UNKNOWN_CONTRACT }]],
      ['no contract', [{ data: '0x6000' }]],
      ['a target that is not a string', [{ to: [KNOWN_CONTRACT] }]],
      ['only another spelling of `to`', [{ To: KNOWN_CONTRACT }]],
      ['two spellings of `to`', [{ to: KNOWN_CONTRACT, TO: UNKNOWN_CONTRACT }]],
      ['a third param', [{ to: KNOWN_CONTRACT }, 'latest', {}]],
      ['no transaction', []],
      ['a null transaction', [null]],
      ['no params', undefined],
    ])('is refused with %s', (_, params) => {
      expect(isRefusedEstimate({ method, params }, CHAIN_ID)).toBe(true);
    });

    it('is refused on a chain that does not list the contract', () => {
      const call = { method, params: [{ to: KNOWN_CONTRACT }] };
      expect(isRefusedEstimate(call, OTHER_CHAIN_ID)).toBe(true);
    });
  });

  it.each([
    [{ method: 'eth_chainId', params: [] }],
    [{ method: 1 }],
    [null],
    ['eth_estimateGas'],
  ])('leaves what is not an estimate to the relay: %j', (call) => {
    expect(isRefusedEstimate(call, CHAIN_ID)).toBe(false);
  });
});
