import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('viem/actions', () => ({ call: vi.fn() }));

import {
  decodeDeployData,
  erc6492SignatureValidatorAbi,
  erc6492SignatureValidatorByteCode,
  ExecutionRevertedError,
  hashTypedData,
  HttpRequestError,
  TimeoutError,
  type Client,
  type Hex,
} from 'viem';
import { privateKeyToAccount } from 'viem/accounts';
import { call } from 'viem/actions';

import { verifySignedTypedData } from '../verify-signed-typed-data';

// well-known test keys (anvil accounts 0 and 1)
const USER = privateKeyToAccount(
  '0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80',
);
const OTHER = privateKeyToAccount(
  '0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d',
);

const PUBLIC_CLIENT = { id: 'public-client' } as unknown as Client;
// the validator contract answers with one byte
const VALIDATOR_TRUE: Hex = '0x01';
const VALIDATOR_FALSE: Hex = '0x00';

const COW_SETTLEMENT = '0x9008d19f58aabd9ed0d60971565aa8510560ab41';
const STETH: Hex = '0xae7ab96520de3a18e5e111b5eaab095312d7fe84';
const ETH: Hex = '0xeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee';
const VALIDATED_APP_DATA =
  '0x1111111111111111111111111111111111111111111111111111111111111111';
const CHANGED_APP_DATA =
  '0x2222222222222222222222222222222222222222222222222222222222222222';

const DOMAIN = {
  name: 'Gnosis Protocol',
  version: 'v2',
  chainId: 1,
  verifyingContract: COW_SETTLEMENT,
} as const;

const DOMAIN_TYPES = [
  { name: 'name', type: 'string' },
  { name: 'version', type: 'string' },
  { name: 'chainId', type: 'uint256' },
  { name: 'verifyingContract', type: 'address' },
];

const ORDER_TYPES = [
  { name: 'sellToken', type: 'address' },
  { name: 'buyToken', type: 'address' },
  { name: 'receiver', type: 'address' },
  { name: 'sellAmount', type: 'uint256' },
  { name: 'buyAmount', type: 'uint256' },
  { name: 'validTo', type: 'uint32' },
  { name: 'appData', type: 'bytes32' },
  { name: 'feeAmount', type: 'uint256' },
  { name: 'kind', type: 'string' },
  { name: 'partiallyFillable', type: 'bool' },
  { name: 'sellTokenBalance', type: 'string' },
  { name: 'buyTokenBalance', type: 'string' },
] as const;

const orderMessage = (appData: Hex, receiver: Hex = USER.address) => ({
  sellToken: STETH,
  buyToken: ETH,
  receiver,
  sellAmount: 1000000000000000000n,
  buyAmount: 950000000000000000n,
  validTo: 1800000000,
  appData,
  feeAmount: 0n,
  kind: 'sell',
  partiallyFillable: false,
  sellTokenBalance: 'erc20',
  buyTokenBalance: 'erc20',
});

// eth_signTypedData_v4 params as the widget sends them: amounts as strings
const orderParams = (appData: Hex, signer: Hex = USER.address) => {
  const message = orderMessage(appData, signer);
  return [
    signer,
    JSON.stringify({
      domain: DOMAIN,
      message: {
        ...message,
        sellAmount: message.sellAmount.toString(),
        buyAmount: message.buyAmount.toString(),
        feeAmount: message.feeAmount.toString(),
      },
      primaryType: 'Order',
      types: { EIP712Domain: DOMAIN_TYPES, Order: ORDER_TYPES },
    }),
  ];
};

const signOrder = (
  appData: Hex,
  account = USER,
  receiver: Hex = USER.address,
) =>
  account.signTypedData({
    domain: DOMAIN,
    types: { Order: ORDER_TYPES },
    primaryType: 'Order',
    message: orderMessage(appData, receiver),
  });

const CANCEL_TYPES = [{ name: 'orderUids', type: 'bytes[]' }] as const;
const ORDER_UID = '0x1234' as Hex;

const cancelParams = () => [
  USER.address,
  JSON.stringify({
    domain: DOMAIN,
    message: { orderUids: [ORDER_UID] },
    primaryType: 'OrderCancellations',
    types: { EIP712Domain: DOMAIN_TYPES, OrderCancellations: CANCEL_TYPES },
  }),
];

beforeEach(() => {
  vi.mocked(call).mockReset();
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
});

describe('verifySignedTypedData: EOA', () => {
  it('accepts a signature over the validated order without an RPC call', async () => {
    const signature = await signOrder(VALIDATED_APP_DATA);

    await expect(
      verifySignedTypedData(
        orderParams(VALIDATED_APP_DATA),
        signature,
        PUBLIC_CLIENT,
      ),
    ).resolves.toBe('valid');
    expect(call).not.toHaveBeenCalled();
  });

  it('accepts a signature over the validated cancellation', async () => {
    const signature = await USER.signTypedData({
      domain: DOMAIN,
      types: { OrderCancellations: CANCEL_TYPES },
      primaryType: 'OrderCancellations',
      message: { orderUids: [ORDER_UID] },
    });

    await expect(
      verifySignedTypedData(cancelParams(), signature, PUBLIC_CLIENT),
    ).resolves.toBe('valid');
    expect(call).not.toHaveBeenCalled();
  });

  it('rejects a signature over an order with changed appData', async () => {
    // an extra partner fee changes the appData hash the wallet signs
    vi.mocked(call).mockResolvedValue({ data: VALIDATOR_FALSE });
    const signature = await signOrder(CHANGED_APP_DATA);

    await expect(
      verifySignedTypedData(
        orderParams(VALIDATED_APP_DATA),
        signature,
        PUBLIC_CLIENT,
      ),
    ).resolves.toBe('mismatch');
  });

  it('rejects a signature by another account', async () => {
    vi.mocked(call).mockResolvedValue({ data: VALIDATOR_FALSE });
    const signature = await signOrder(VALIDATED_APP_DATA, OTHER);

    await expect(
      verifySignedTypedData(
        orderParams(VALIDATED_APP_DATA),
        signature,
        PUBLIC_CLIENT,
      ),
    ).resolves.toBe('mismatch');
  });
});

describe('verifySignedTypedData: smart account', () => {
  it('asks the validator contract about the validated hash', async () => {
    vi.mocked(call).mockResolvedValue({ data: VALIDATOR_TRUE });
    const signature = '0xabcdef' as Hex;

    await expect(
      verifySignedTypedData(
        orderParams(VALIDATED_APP_DATA),
        signature,
        PUBLIC_CLIENT,
      ),
    ).resolves.toBe('valid');

    const expectedHash = hashTypedData({
      domain: DOMAIN,
      types: { Order: ORDER_TYPES },
      primaryType: 'Order',
      message: orderMessage(VALIDATED_APP_DATA),
    });
    const [client, request] = vi.mocked(call).mock.calls[0];
    expect(client).toBe(PUBLIC_CLIENT);
    const { args } = decodeDeployData({
      abi: erc6492SignatureValidatorAbi,
      bytecode: erc6492SignatureValidatorByteCode,
      data: request.data as Hex,
    });
    expect(args).toEqual([USER.address, expectedHash, signature]);
  });

  it('reports a mismatch when the validator says no', async () => {
    vi.mocked(call).mockResolvedValue({ data: VALIDATOR_FALSE });

    await expect(
      verifySignedTypedData(
        orderParams(VALIDATED_APP_DATA),
        '0xabcdef',
        PUBLIC_CLIENT,
      ),
    ).resolves.toBe('mismatch');
  });

  it('reports a mismatch when the validator reverts', async () => {
    vi.mocked(call).mockRejectedValue(new ExecutionRevertedError());

    await expect(
      verifySignedTypedData(
        orderParams(VALIDATED_APP_DATA),
        '0xabcdef',
        PUBLIC_CLIENT,
      ),
    ).resolves.toBe('mismatch');
  });

  it.each([
    ['no data', undefined],
    ['a value that is not a bool', '0x02'],
  ])(
    'leaves the signature unverified when the RPC returns %s',
    async (_, data) => {
      vi.mocked(call).mockResolvedValue({ data: data as Hex | undefined });

      await expect(
        verifySignedTypedData(
          orderParams(VALIDATED_APP_DATA),
          '0xabcdef',
          PUBLIC_CLIENT,
        ),
      ).resolves.toBe('unverified');
    },
  );

  it.each([
    ['times out', new TimeoutError({ body: {}, url: 'https://rpc' })],
    ['fails', new HttpRequestError({ url: 'https://rpc', status: 503 })],
    ['throws a plain error', new Error('rpc down')],
  ])('leaves the signature unverified when the RPC %s', async (_, error) => {
    vi.mocked(call).mockRejectedValue(error);

    await expect(
      verifySignedTypedData(
        orderParams(VALIDATED_APP_DATA),
        '0xabcdef',
        PUBLIC_CLIENT,
      ),
    ).resolves.toBe('unverified');
    expect(console.error).toHaveBeenCalledWith(expect.any(String), error);
  });
});

describe('verifySignedTypedData: malformed input', () => {
  it.each([
    ['a non-string result', 123],
    ['a non-hex result', 'signature'],
    ['no result', undefined],
  ])('rejects %s', async (_, signature) => {
    await expect(
      verifySignedTypedData(
        orderParams(VALIDATED_APP_DATA),
        signature,
        PUBLIC_CLIENT,
      ),
    ).resolves.toBe('invalid');
    expect(call).not.toHaveBeenCalled();
  });

  it('rejects params that are not CoW typed data', async () => {
    const signature = await signOrder(VALIDATED_APP_DATA);

    await expect(
      verifySignedTypedData(
        [USER.address, '{"primaryType":"Permit"}'],
        signature,
        PUBLIC_CLIENT,
      ),
    ).resolves.toBe('invalid');
    expect(call).not.toHaveBeenCalled();
  });
});
