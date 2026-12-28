import { describe, it, expect, vi } from 'vitest';
import {
  createPublicClient,
  custom,
  HttpRequestError,
  RpcRequestError,
  type Hex,
} from 'viem';
import { mainnet } from 'viem/chains';

import { verifySignedTypedData } from '../verify-signed-typed-data';

// the real viem smart account path, over a recording RPC
const SMART_ACCOUNT = '0x00000000000000000000000000000000000000a1';
const SETTLEMENT = '0x9008d19f58aabd9ed0d60971565aa8510560ab41';

const CANCEL_PARAMS = [
  SMART_ACCOUNT,
  JSON.stringify({
    domain: {
      name: 'Gnosis Protocol',
      version: 'v2',
      chainId: 1,
      verifyingContract: SETTLEMENT,
    },
    message: { orderUids: ['0x1234'] },
    primaryType: 'OrderCancellations',
    types: {
      EIP712Domain: [
        { name: 'name', type: 'string' },
        { name: 'version', type: 'string' },
        { name: 'chainId', type: 'uint256' },
        { name: 'verifyingContract', type: 'address' },
      ],
      OrderCancellations: [{ name: 'orderUids', type: 'bytes[]' }],
    },
  }),
];

// not a recoverable ECDSA signature: goes to the on-chain check
const CONTRACT_SIGNATURE: Hex = `0x${'ab'.repeat(100)}`;

const TRUE_WORD = `0x${'0'.repeat(63)}1`;
const FALSE_WORD = `0x${'0'.repeat(64)}`;

type RpcRequest = { method: string; params?: [Record<string, unknown>] };

const makeClient = (callResult: () => Promise<unknown>) => {
  const request = vi.fn(async ({ method }: RpcRequest) => {
    if (method === 'eth_call') return callResult();
    if (method === 'eth_chainId') return '0x1';
    throw new Error(`unexpected ${method}`);
  });
  return {
    request,
    client: createPublicClient({
      chain: mainnet,
      transport: custom({ request }, { retryCount: 0 }),
    }),
  };
};

describe('verifySignedTypedData: smart account over RPC', () => {
  it('sends a deployless eth_call without `to`, which /api/rpc rejects', async () => {
    const { client, request } = makeClient(async () => TRUE_WORD);

    await expect(
      verifySignedTypedData(CANCEL_PARAMS, CONTRACT_SIGNATURE, client),
    ).resolves.toBe('valid');

    const call = request.mock.calls.find(([r]) => r.method === 'eth_call');
    const callParams = call?.[0].params?.[0];
    expect(callParams).toBeDefined();
    expect(callParams?.data).toBeDefined();
    expect(callParams).not.toHaveProperty('to');
  });

  it('reports a mismatch when the validator returns false', async () => {
    const { client } = makeClient(async () => FALSE_WORD);

    await expect(
      verifySignedTypedData(CANCEL_PARAMS, CONTRACT_SIGNATURE, client),
    ).resolves.toBe('mismatch');
  });

  it('reports a mismatch when the validator reverts', async () => {
    const { client } = makeClient(async () => {
      throw new RpcRequestError({
        body: {},
        url: 'https://rpc',
        error: { code: 3, message: 'execution reverted' },
      });
    });

    await expect(
      verifySignedTypedData(CANCEL_PARAMS, CONTRACT_SIGNATURE, client),
    ).resolves.toBe('mismatch');
  });

  it('leaves the signature unverified when the RPC is down', async () => {
    const { client } = makeClient(async () => {
      throw new HttpRequestError({ url: 'https://rpc', status: 503 });
    });

    await expect(
      verifySignedTypedData(CANCEL_PARAMS, CONTRACT_SIGNATURE, client),
    ).resolves.toBe('unverified');
  });
});
