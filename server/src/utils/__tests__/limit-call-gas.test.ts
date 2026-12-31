import { MAX_CALL_GAS, limitCallGas } from '../limit-call-gas.js';

const CONTRACT = '0x00000000000000000000000000000000000000aa';
const LIMIT = `0x${MAX_CALL_GAS.toString(16)}`;

const rpcCall = (method: string, transaction: object, ...rest: unknown[]) => ({
  jsonrpc: '2.0',
  id: 1,
  method,
  params: [transaction, ...rest],
});

const limitedTransaction = (transaction: object, method = 'eth_call') =>
  (limitCallGas(rpcCall(method, transaction)) as { params: unknown[] })
    .params[0];

describe('limitCallGas', () => {
  it.each(['eth_call', 'eth_estimateGas'])(
    'sets the limit for %s without a gas value',
    (method) => {
      expect(limitedTransaction({ to: CONTRACT }, method)).toEqual({
        to: CONTRACT,
        gas: LIMIT,
      });
    },
  );

  it.each(['0x5208', LIMIT])('keeps a value within the limit: %s', (gas) => {
    expect(limitedTransaction({ to: CONTRACT, gas })).toEqual({
      to: CONTRACT,
      gas,
    });
  });

  it.each([
    `0x${(MAX_CALL_GAS + 1n).toString(16)}`,
    '0xffffffffffff',
    '0x0',
    '99999999999',
    99_999_999_999,
    null,
  ])('replaces %s with the limit', (gas) => {
    expect(limitedTransaction({ to: CONTRACT, gas })).toEqual({
      to: CONTRACT,
      gas: LIMIT,
    });
  });

  it.each(['Gas', 'GAS', 'ga\u017F'])(
    'leaves out the key %s, which a node may read as gas',
    (key) => {
      expect(
        limitedTransaction({ gas: '0x5208', [key]: '0xffffffffffff' }),
      ).toEqual({ gas: '0x5208' });
    },
  );

  it('keeps the other fields and params', () => {
    const transaction = { from: CONTRACT, to: CONTRACT, data: '0x12' };
    expect(limitCallGas(rpcCall('eth_call', transaction, 'latest'))).toEqual(
      rpcCall('eth_call', { ...transaction, gas: LIMIT }, 'latest'),
    );
  });

  it.each([
    rpcCall('linea_estimateGas', { to: CONTRACT }),
    rpcCall('eth_getLogs', { address: CONTRACT }),
    { method: 'eth_call' },
    { method: 'eth_call', params: ['0x'] },
    null,
  ])('returns other calls as they are: %j', (call) => {
    expect(limitCallGas(call)).toBe(call);
  });
});
