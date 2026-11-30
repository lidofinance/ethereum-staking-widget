import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest';

vi.mock('utils/track-matomo-event', () => ({ trackMatomoEvent: vi.fn() }));

vi.mock('utils/getErrorMessage', () => ({
  ErrorMessage: {
    SOMETHING_WRONG: 'Something went wrong.',
    DENIED_SIG: 'User denied the transaction signature.',
    ENABLE_BLIND_SIGNING: 'enable blind signing',
    DEVICE_LOCKED: 'unlock device',
  },
  extractCodeFromError: vi.fn(),
}));

vi.mock('../../guards/tx', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../guards/tx')>()),
  validateRpcRequest: vi.fn(),
  verifySignedTypedData: vi.fn(),
}));

import type { JsonRpcRequest } from '@cowprotocol/widget-react';
import {
  InvalidRequestRpcError,
  ProviderDisconnectedError,
  UnauthorizedProviderError,
  UserRejectedRequestError,
} from 'viem';

import { trackMatomoEvent } from 'utils/track-matomo-event';
import { extractCodeFromError } from 'utils/getErrorMessage';

import {
  TRANSACTION_ERROR,
  validateRpcRequest,
  SIGN_DECLINED_MESSAGE,
  SIGN_DECLINED_HELP_TIP,
  SIGNED_DATA_MISMATCH_MESSAGE,
  verifySignedTypedData,
  type OrderData,
} from '../../guards/tx';
import { MAINNET_TX_CONFIG } from '../../guards/tx/__tests__/fixtures';
import {
  createCowSwapProvider,
  hideAtomicUpgrade,
  SIGNER_NOT_ALLOWED_ERROR,
  type CreateCowSwapProviderParams,
} from '../create-cow-swap-provider';

const SIGNER = '0x2222222222222222222222222222222222222222';
const PUBLIC_CLIENT = { id: 'public-client' };
const ORDER = { sellToken: '0x01' } as unknown as OrderData;

type EmitterHandler = (args: unknown) => void;

const makeConnector = () => {
  const handlers = new Map<string, Set<EmitterHandler>>();
  return {
    handlers,
    emitter: {
      on: vi.fn((event: string, fn: EmitterHandler) => {
        const set = handlers.get(event) ?? new Set<EmitterHandler>();
        set.add(fn);
        handlers.set(event, set);
      }),
      off: vi.fn((event: string, fn: EmitterHandler) => {
        handlers.get(event)?.delete(fn);
      }),
    },
    emit: (event: string, args: unknown) =>
      handlers.get(event)?.forEach((fn) => fn(args)),
  };
};

const deferred = <T>() => {
  let settle!: (value: T) => void;
  const promise = new Promise<T>((resolve) => {
    settle = resolve;
  });
  return { promise, resolve: settle };
};

type SessionChecks = Pick<
  CreateCowSwapProviderParams['session'],
  'consumeSignedOrder' | 'verifyApproval'
>;

const setup = ({
  consumeSignedOrder = vi.fn().mockReturnValue(null),
  verifyApproval = vi.fn().mockReturnValue(null),
  ...overrides
}: Partial<CreateCowSwapProviderParams & SessionChecks> = {}) => {
  // stands in for the session the hook starts and cleanup ends
  const session = {
    active: true,
    end() {
      this.active = false;
    },
  };
  const walletClient = {
    account: { address: SIGNER },
    request: vi.fn().mockResolvedValue('0xresult'),
    getChainId: vi.fn().mockResolvedValue(1),
    getAddresses: vi.fn().mockResolvedValue([SIGNER]),
  };
  const connector = makeConnector();
  const cleanups: (() => void)[] = [];
  const params = {
    walletClient,
    publicClient: PUBLIC_CLIENT,
    connector,
    chainId: 1,
    isLedgerLive: false,
    networkTxConfig: MAINNET_TX_CONFIG,
    appCode: 'Test App',
    session: {
      isActive: () => session.active,
      consumeSignedOrder,
      verifyApproval,
    },
    validateAddress: vi.fn().mockResolvedValue(true),
    openTransactionGuardModal: vi.fn().mockResolvedValue(undefined),
    openSigningErrorModal: vi.fn().mockResolvedValue(undefined),
    isFeeExtensionDetected: vi.fn().mockReturnValue(false),
    onNativeSaleWalletRequest: vi.fn(),
    addCleanup: (fn: () => void) => cleanups.push(fn),
    ...overrides,
  } as unknown as CreateCowSwapProviderParams;

  return {
    provider: createCowSwapProvider(params),
    params,
    walletClient,
    connector,
    cleanups,
    session,
  };
};

const rpc = (method: string, params: unknown[] = []): JsonRpcRequest => ({
  id: 1,
  method,
  params,
});

const SIGN_REQUEST = rpc('eth_signTypedData_v4', [SIGNER, '{}']);

beforeEach(() => {
  vi.mocked(validateRpcRequest).mockImplementation(
    async (payload) =>
      ({ order: undefined, approvals: [], sanitizedRequest: payload }) as never,
  );
  vi.mocked(extractCodeFromError).mockReturnValue(0);
  vi.mocked(verifySignedTypedData).mockResolvedValue(true);
});

afterEach(() => {
  vi.clearAllMocks();
});

// ---------------------------------------------------------------------------
// request — network switch
// ---------------------------------------------------------------------------
describe('request — network switch', () => {
  it('declines wallet_switchEthereumChain quietly', async () => {
    const { provider, params, walletClient } = setup();

    await expect(
      provider.request(rpc('wallet_switchEthereumChain', [{ chainId: '0x1' }])),
    ).rejects.toMatchObject({ code: UserRejectedRequestError.code });

    expect(validateRpcRequest).not.toHaveBeenCalled();
    expect(params.openTransactionGuardModal).not.toHaveBeenCalled();
    expect(walletClient.request).not.toHaveBeenCalled();
  });
});

// ---------------------------------------------------------------------------
// request — validation
// ---------------------------------------------------------------------------
describe('request — validation', () => {
  it('passes chainId, signer, networkTxConfig and appCode to validateRpcRequest', async () => {
    const { provider } = setup();
    await provider.request(SIGN_REQUEST);

    expect(validateRpcRequest).toHaveBeenCalledWith(SIGN_REQUEST, {
      chainId: 1,
      signer: SIGNER,
      networkTxConfig: MAINNET_TX_CONFIG,
      appCode: 'Test App',
    });
  });

  it('forwards sanitized request to wallet with dedupe and no retries', async () => {
    const sanitized = rpc('eth_chainId');
    vi.mocked(validateRpcRequest).mockResolvedValue({
      order: undefined,
      approvals: [],
      sanitizedRequest: sanitized,
    });
    const { provider, walletClient } = setup();

    const result = await provider.request({
      ...sanitized,
      extra: 'dropped',
    } as never);

    expect(result).toBe('0xresult');
    expect(walletClient.request).toHaveBeenCalledWith(sanitized, {
      dedupe: true,
      retryCount: 0,
    });
  });

  it('blocks request and opens guard modal when validation throws', async () => {
    vi.mocked(validateRpcRequest).mockRejectedValue(new Error('bad tx'));
    const { provider, params, walletClient } = setup();

    await expect(provider.request(SIGN_REQUEST)).rejects.toEqual({
      code: InvalidRequestRpcError.code,
      message: 'Something went wrong.',
    });
    expect(params.openTransactionGuardModal).toHaveBeenCalledWith('bad tx');
    expect(walletClient.request).not.toHaveBeenCalled();
  });

  it('blocks without modal when validation throws non-Error', async () => {
    vi.mocked(validateRpcRequest).mockRejectedValue('boom');
    const { provider, params, walletClient } = setup();

    await expect(provider.request(SIGN_REQUEST)).rejects.toEqual({
      code: InvalidRequestRpcError.code,
      message: 'Something went wrong.',
    });
    expect(params.openTransactionGuardModal).not.toHaveBeenCalled();
    expect(walletClient.request).not.toHaveBeenCalled();
  });

  it('verifies recovered order and blocks when verification fails', async () => {
    vi.mocked(validateRpcRequest).mockResolvedValue({
      order: ORDER,
      approvals: [],
      sanitizedRequest: SIGN_REQUEST,
    });
    const consumeSignedOrder = vi.fn().mockReturnValue('amount mismatch');
    const { provider, params, walletClient } = setup({ consumeSignedOrder });

    await expect(provider.request(SIGN_REQUEST)).rejects.toMatchObject({
      code: InvalidRequestRpcError.code,
    });
    expect(consumeSignedOrder).toHaveBeenCalledWith(ORDER);
    expect(params.openTransactionGuardModal).toHaveBeenCalledWith(
      'amount mismatch',
    );
    expect(walletClient.request).not.toHaveBeenCalled();
  });

  it('verifies each approve and blocks when verification fails', async () => {
    const approval = { token: ORDER.sellToken, amount: 10n };
    vi.mocked(validateRpcRequest).mockResolvedValue({
      order: undefined,
      approvals: [approval],
      sanitizedRequest: SIGN_REQUEST,
    });
    const verifyApproval = vi.fn().mockReturnValue('approve too large');
    const { provider, params, walletClient } = setup({ verifyApproval });

    await expect(provider.request(SIGN_REQUEST)).rejects.toMatchObject({
      code: InvalidRequestRpcError.code,
    });
    expect(verifyApproval).toHaveBeenCalledWith(approval);
    expect(params.openTransactionGuardModal).toHaveBeenCalledWith(
      'approve too large',
    );
    expect(walletClient.request).not.toHaveBeenCalled();
  });

  it('verifies approvals before the order', async () => {
    const approval = { token: ORDER.sellToken, amount: 10n };
    vi.mocked(validateRpcRequest).mockResolvedValue({
      order: ORDER,
      approvals: [approval],
      sanitizedRequest: SIGN_REQUEST,
    });
    const { provider, params } = setup();

    await provider.request(SIGN_REQUEST);

    // verifying an ETH order consumes the trade snapshot the approve needs
    expect(
      vi.mocked(params.session.verifyApproval).mock.invocationCallOrder[0],
    ).toBeLessThan(
      vi.mocked(params.session.consumeSignedOrder).mock.invocationCallOrder[0],
    );
  });

  it('sends request when approve passes verification', async () => {
    const approval = { token: ORDER.sellToken, amount: 10n };
    vi.mocked(validateRpcRequest).mockResolvedValue({
      order: undefined,
      approvals: [approval],
      sanitizedRequest: SIGN_REQUEST,
    });
    const { provider, params, walletClient } = setup();

    await provider.request(SIGN_REQUEST);
    expect(params.session.verifyApproval).toHaveBeenCalledWith(approval);
    expect(walletClient.request).toHaveBeenCalledTimes(1);
  });

  it('blocks signing when the wallet switched to another chain', async () => {
    const { provider, params, walletClient } = setup();
    walletClient.getChainId.mockResolvedValue(8453);

    await expect(provider.request(SIGN_REQUEST)).rejects.toMatchObject({
      code: InvalidRequestRpcError.code,
    });
    expect(params.openTransactionGuardModal).toHaveBeenCalledWith(
      TRANSACTION_ERROR(2049),
    );
    expect(walletClient.request).not.toHaveBeenCalled();
  });

  it('blocks signing when the wallet switched to another account', async () => {
    const { provider, params, walletClient } = setup();
    walletClient.getAddresses.mockResolvedValue([
      '0x00000000000000000000000000000000000000a1',
    ]);

    await expect(provider.request(SIGN_REQUEST)).rejects.toMatchObject({
      code: InvalidRequestRpcError.code,
    });
    expect(params.openTransactionGuardModal).toHaveBeenCalledWith(
      TRANSACTION_ERROR(2051),
    );
    expect(walletClient.request).not.toHaveBeenCalled();
  });

  it('blocks signing when the wallet exposes no account', async () => {
    const { provider, params, walletClient } = setup();
    walletClient.getAddresses.mockResolvedValue([]);

    await expect(provider.request(SIGN_REQUEST)).rejects.toMatchObject({
      code: InvalidRequestRpcError.code,
    });
    expect(params.openTransactionGuardModal).toHaveBeenCalledWith(
      TRANSACTION_ERROR(2051),
    );
  });

  it('does not check the chain or account for read-only requests', async () => {
    const { provider, walletClient } = setup();
    walletClient.getChainId.mockResolvedValue(8453);
    walletClient.getAddresses.mockResolvedValue([]);

    await provider.request(rpc('eth_chainId', []));
    expect(walletClient.request).toHaveBeenCalledTimes(1);
  });

  it('sends request when recovered order passes verification', async () => {
    vi.mocked(validateRpcRequest).mockResolvedValue({
      order: ORDER,
      approvals: [],
      sanitizedRequest: SIGN_REQUEST,
    });
    const { provider, walletClient } = setup();

    await provider.request(SIGN_REQUEST);
    expect(walletClient.request).toHaveBeenCalledTimes(1);
  });
});

// ---------------------------------------------------------------------------
// request — session
// ---------------------------------------------------------------------------
describe('request — session', () => {
  const SESSION_ENDED = { code: ProviderDisconnectedError.code };

  it('rejects every request of an ended session before validation', async () => {
    const { provider, session, walletClient } = setup();
    session.end();

    await expect(provider.request(SIGN_REQUEST)).rejects.toMatchObject(
      SESSION_ENDED,
    );
    await expect(provider.request(rpc('eth_chainId'))).rejects.toMatchObject(
      SESSION_ENDED,
    );
    expect(validateRpcRequest).not.toHaveBeenCalled();
    expect(walletClient.request).not.toHaveBeenCalled();
  });

  it('a request validating while the session ends never reaches the wallet', async () => {
    const validation = deferred<never>();
    vi.mocked(validateRpcRequest).mockReturnValue(validation.promise);
    const { provider, params, session, walletClient } = setup();

    const pending = provider.request(SIGN_REQUEST);
    session.end();
    validation.resolve({
      order: ORDER,
      approvals: [],
      sanitizedRequest: SIGN_REQUEST,
    } as never);

    await expect(pending).rejects.toMatchObject(SESSION_ENDED);
    expect(params.session.consumeSignedOrder).not.toHaveBeenCalled();
    expect(params.openTransactionGuardModal).not.toHaveBeenCalled();
    expect(walletClient.request).not.toHaveBeenCalled();
  });

  it('a session ending during the signer and account checks stops the request', async () => {
    const signerCheck = deferred<boolean>();
    const { provider, params, session, walletClient } = setup({
      validateAddress: () => signerCheck.promise,
    });

    const pending = provider.request(SIGN_REQUEST);
    await vi.waitFor(() =>
      expect(walletClient.getAddresses).toHaveBeenCalled(),
    );
    session.end();
    signerCheck.resolve(true);

    await expect(pending).rejects.toMatchObject(SESSION_ENDED);
    expect(params.openTransactionGuardModal).not.toHaveBeenCalled();
    expect(walletClient.request).not.toHaveBeenCalled();
  });

  it('a failed validation of an ended session opens no modal', async () => {
    const validation = deferred<never>();
    vi.mocked(validateRpcRequest).mockReturnValue(validation.promise);
    const consumeSignedOrder = vi.fn().mockReturnValue('amount mismatch');
    const { provider, params, session } = setup({ consumeSignedOrder });

    const pending = provider.request(SIGN_REQUEST);
    session.end();
    validation.resolve({
      order: ORDER,
      approvals: [],
      sanitizedRequest: SIGN_REQUEST,
    } as never);

    await expect(pending).rejects.toMatchObject(SESSION_ENDED);
    expect(params.openTransactionGuardModal).not.toHaveBeenCalled();
  });

  it('an ended session subscribes to no connector events', () => {
    const { provider, session, connector, cleanups } = setup();
    session.end();

    provider.on('accountsChanged', vi.fn());

    expect(connector.emitter.on).not.toHaveBeenCalled();
    expect(cleanups).toHaveLength(0);
  });
});

// ---------------------------------------------------------------------------
// request — signed data check
// ---------------------------------------------------------------------------
describe('request — signed data check', () => {
  it('returns a signature made over the validated typed data', async () => {
    const { provider, params } = setup();

    await expect(provider.request(SIGN_REQUEST)).resolves.toBe('0xresult');

    expect(verifySignedTypedData).toHaveBeenCalledWith(
      SIGN_REQUEST.params,
      '0xresult',
      PUBLIC_CLIENT,
    );
    expect(params.openTransactionGuardModal).not.toHaveBeenCalled();
  });

  it('checks the sanitized request the wallet received', async () => {
    const sanitized = rpc('eth_signTypedData_v4', [SIGNER, '{"clean":1}']);
    vi.mocked(validateRpcRequest).mockResolvedValue({
      order: undefined,
      approvals: [],
      sanitizedRequest: sanitized,
    });
    const { provider } = setup();

    await provider.request(SIGN_REQUEST);

    expect(verifySignedTypedData).toHaveBeenCalledWith(
      sanitized.params,
      '0xresult',
      PUBLIC_CLIENT,
    );
  });

  it('withholds a signature over changed data and shows the modal', async () => {
    vi.mocked(verifySignedTypedData).mockResolvedValue(false);
    const { provider, params } = setup();

    await expect(provider.request(SIGN_REQUEST)).rejects.toMatchObject({
      code: InvalidRequestRpcError.code,
    });

    expect(params.openTransactionGuardModal).toHaveBeenCalledWith(
      SIGNED_DATA_MISMATCH_MESSAGE,
    );
    expect(trackMatomoEvent).toHaveBeenCalledWith('SIGNED_DATA_MISMATCH');
  });

  it('a session ending during the check withholds the signature without a modal', async () => {
    const check = deferred<boolean>();
    vi.mocked(verifySignedTypedData).mockReturnValue(check.promise);
    const { provider, params, session } = setup();

    const pending = provider.request(SIGN_REQUEST);
    await vi.waitFor(() => expect(verifySignedTypedData).toHaveBeenCalled());
    session.end();
    check.resolve(true);

    await expect(pending).rejects.toMatchObject({
      code: ProviderDisconnectedError.code,
    });
    expect(params.openTransactionGuardModal).not.toHaveBeenCalled();
  });

  it('does not check transactions', async () => {
    const { provider } = setup();

    await provider.request(rpc('eth_sendTransaction', [{ to: SIGNER }]));

    expect(verifySignedTypedData).not.toHaveBeenCalled();
  });
});

// ---------------------------------------------------------------------------
// request — native ETH sale app data notice
// ---------------------------------------------------------------------------
describe('request — native ETH sale app data notice', () => {
  const APP_DATA = `0x${'ab'.repeat(32)}`;
  const NATIVE_SALE = {
    sellToken: '0xeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee',
    appData: APP_DATA,
  } as unknown as OrderData;
  const TOKEN_SALE = {
    sellToken: '0x01',
    appData: APP_DATA,
  } as unknown as OrderData;
  const CREATE_ORDER = rpc('eth_sendTransaction', [{ to: SIGNER }]);

  const validated = (order: OrderData, request: JsonRpcRequest) =>
    vi.mocked(validateRpcRequest).mockResolvedValue({
      order,
      approvals: [],
      sanitizedRequest: request,
    });

  it('shows the app data while the wallet confirms, then clears it', async () => {
    validated(NATIVE_SALE, CREATE_ORDER);
    const steps: string[] = [];
    const { provider, walletClient } = setup({
      onNativeSaleWalletRequest: (appData) =>
        steps.push(`notice:${appData ?? 'cleared'}`),
    });
    walletClient.request.mockImplementation(async () => {
      steps.push('wallet');
      return '0xresult';
    });

    await expect(provider.request(CREATE_ORDER)).resolves.toBe('0xresult');

    expect(steps).toEqual([`notice:${APP_DATA}`, 'wallet', 'notice:cleared']);
  });

  it('clears the app data when the wallet rejects', async () => {
    validated(NATIVE_SALE, CREATE_ORDER);
    const { provider, params, walletClient } = setup();
    walletClient.request.mockRejectedValue(new Error('rejected'));

    await expect(provider.request(CREATE_ORDER)).rejects.toThrow('rejected');

    expect(vi.mocked(params.onNativeSaleWalletRequest).mock.calls).toEqual([
      [APP_DATA],
      [null],
    ]);
  });

  it('also shows it for a Safe ETH sale batch', async () => {
    const batch = rpc('wallet_sendCalls', [{ calls: [] }]);
    validated(NATIVE_SALE, batch);
    const { provider, params } = setup();

    await provider.request(batch);

    expect(params.onNativeSaleWalletRequest).toHaveBeenCalledWith(APP_DATA);
  });

  it('reports the sale to Matomo when the extension is detected', async () => {
    validated(NATIVE_SALE, CREATE_ORDER);
    const { provider } = setup({ isFeeExtensionDetected: () => true });

    await provider.request(CREATE_ORDER);

    expect(trackMatomoEvent).toHaveBeenCalledWith('FEE_EXTENSION_DETECTED');
  });

  it('does not report without the extension', async () => {
    validated(NATIVE_SALE, CREATE_ORDER);
    const { provider } = setup({ isFeeExtensionDetected: () => false });

    await provider.request(CREATE_ORDER);

    expect(trackMatomoEvent).not.toHaveBeenCalled();
  });

  it('shows nothing for token sales: the signature check covers them', async () => {
    validated(TOKEN_SALE, SIGN_REQUEST);
    const { provider, params } = setup({ isFeeExtensionDetected: () => true });

    await provider.request(SIGN_REQUEST);

    expect(params.onNativeSaleWalletRequest).not.toHaveBeenCalled();
    expect(trackMatomoEvent).not.toHaveBeenCalledWith('FEE_EXTENSION_DETECTED');
  });

  it('shows nothing for a sale the guard blocks', async () => {
    vi.mocked(validateRpcRequest).mockRejectedValue(new Error('blocked'));
    const { provider, params, walletClient } = setup();

    await expect(provider.request(CREATE_ORDER)).rejects.toMatchObject({
      code: InvalidRequestRpcError.code,
    });

    expect(params.onNativeSaleWalletRequest).not.toHaveBeenCalled();
    expect(walletClient.request).not.toHaveBeenCalled();
  });
});

// ---------------------------------------------------------------------------
// request — signer check
// ---------------------------------------------------------------------------
describe('request — signer check', () => {
  it.each([
    ['eth_signTypedData_v4', [SIGNER, '{}']],
    ['eth_sendTransaction', [{}]],
    ['wallet_sendCalls', [{}]],
  ])(
    'rejects %s at the provider when the signer is not allowed',
    async (method, rpcParams) => {
      const validateAddress = vi.fn().mockResolvedValue(false);
      const { provider, params, walletClient } = setup({ validateAddress });

      await expect(provider.request(rpc(method, rpcParams))).rejects.toEqual(
        SIGNER_NOT_ALLOWED_ERROR,
      );
      expect(validateAddress).toHaveBeenCalledWith(SIGNER);
      expect(params.openTransactionGuardModal).not.toHaveBeenCalled();
      expect(walletClient.request).not.toHaveBeenCalled();
    },
  );

  it('rejects an order cancellation signature when the signer is not allowed', async () => {
    // a cancellation carries no order: only the signer check stands before the wallet
    const cancellation = rpc('eth_signTypedData_v4', [
      SIGNER,
      JSON.stringify({ primaryType: 'OrderCancellations' }),
    ]);
    vi.mocked(validateRpcRequest).mockResolvedValue({
      order: undefined,
      approvals: [],
      sanitizedRequest: cancellation,
    });
    const validateAddress = vi.fn().mockResolvedValue(false);
    const { provider, params, walletClient } = setup({ validateAddress });

    await expect(provider.request(cancellation)).rejects.toMatchObject({
      code: UnauthorizedProviderError.code,
    });
    expect(params.session.consumeSignedOrder).not.toHaveBeenCalled();
    expect(walletClient.request).not.toHaveBeenCalled();
  });

  it('sends a signature request when the signer is allowed', async () => {
    const { provider, params, walletClient } = setup();

    await expect(provider.request(SIGN_REQUEST)).resolves.toBe('0xresult');
    expect(params.validateAddress).toHaveBeenCalledTimes(1);
    expect(params.validateAddress).toHaveBeenCalledWith(SIGNER);
    expect(walletClient.request).toHaveBeenCalledTimes(1);
  });

  it('does not check the signer for read-only requests', async () => {
    const { provider, params, walletClient } = setup();

    await provider.request(rpc('eth_chainId'));
    expect(params.validateAddress).not.toHaveBeenCalled();
    expect(walletClient.request).toHaveBeenCalledTimes(1);
  });
});

// ---------------------------------------------------------------------------
// request — wallet capabilities
// ---------------------------------------------------------------------------
describe('request — wallet capabilities', () => {
  it('reports an upgradable account as without atomic batches', async () => {
    const { provider, walletClient } = setup();
    walletClient.request.mockResolvedValue({
      '0x1': {
        atomic: { status: 'ready' },
        paymasterService: { supported: false },
      },
    });

    expect(
      await provider.request(rpc('wallet_getCapabilities', [SIGNER])),
    ).toEqual({
      '0x1': {
        atomic: { status: 'unsupported' },
        paymasterService: { supported: false },
      },
    });
  });

  it('keeps atomic batches of an upgraded account', async () => {
    const { provider, walletClient } = setup();
    const capabilities = {
      '0x1': { atomic: { status: 'supported' } },
      '0x2105': { atomic: { status: 'ready' } },
    };
    walletClient.request.mockResolvedValue(capabilities);

    expect(
      await provider.request(rpc('wallet_getCapabilities', [SIGNER])),
    ).toEqual({
      '0x1': { atomic: { status: 'supported' } },
      '0x2105': { atomic: { status: 'unsupported' } },
    });
  });

  it('does not touch results of other methods', async () => {
    const { provider, walletClient } = setup();
    const result = { '0x1': { atomic: { status: 'ready' } } };
    walletClient.request.mockResolvedValue(result);

    expect(await provider.request(rpc('eth_chainId'))).toBe(result);
  });

  it.each([null, undefined, '0x1', []])(
    'passes a non-object result through: %j',
    (value) => {
      expect(hideAtomicUpgrade(value)).toEqual(value);
    },
  );
});

// ---------------------------------------------------------------------------
// request — wallet errors
// ---------------------------------------------------------------------------
describe('request — wallet errors', () => {
  const walletError = new Error('wallet failed');

  const setupFailing = (
    code: string | number,
    overrides: Partial<CreateCowSwapProviderParams> = {},
  ) => {
    vi.mocked(extractCodeFromError).mockReturnValue(code);
    const ctx = setup(overrides);
    ctx.walletClient.request.mockRejectedValue(walletError);
    return ctx;
  };

  it('maps ACTION_REJECTED to user rejection without modal', async () => {
    const { provider, params } = setupFailing('ACTION_REJECTED');

    await expect(provider.request(SIGN_REQUEST)).rejects.toEqual({
      code: UserRejectedRequestError.code,
      message: 'User denied the transaction signature.',
    });
    expect(params.openSigningErrorModal).not.toHaveBeenCalled();
    expect(trackMatomoEvent).not.toHaveBeenCalled();
  });

  it('shows Ledger Live decline modal for rejected typed-data signing', async () => {
    const { provider, params } = setupFailing('ACTION_REJECTED', {
      isLedgerLive: true,
    });

    await expect(provider.request(SIGN_REQUEST)).rejects.toMatchObject({
      code: UserRejectedRequestError.code,
    });
    expect(trackMatomoEvent).toHaveBeenCalledTimes(1);
    expect(params.openSigningErrorModal).toHaveBeenCalledWith(
      SIGN_DECLINED_MESSAGE,
      SIGN_DECLINED_HELP_TIP,
    );
  });

  it('skips Ledger Live modal for non-signing methods', async () => {
    const { provider, params } = setupFailing('ACTION_REJECTED', {
      isLedgerLive: true,
    });

    await expect(
      provider.request(rpc('eth_sendTransaction')),
    ).rejects.toMatchObject({ code: UserRejectedRequestError.code });
    expect(params.openSigningErrorModal).not.toHaveBeenCalled();
  });

  it.each([
    ['ENABLE_BLIND_SIGNING', 'enable blind signing'],
    ['DEVICE_LOCKED', 'unlock device'],
  ])('maps %s to modal and user rejection', async (code, message) => {
    const { provider, params } = setupFailing(code);

    await expect(provider.request(SIGN_REQUEST)).rejects.toEqual({
      code: UserRejectedRequestError.code,
      message,
    });
    expect(params.openSigningErrorModal).toHaveBeenCalledWith(message);
  });

  it('rethrows unknown wallet errors as is', async () => {
    const consoleError = vi
      .spyOn(console, 'error')
      .mockImplementation(() => {});
    const { provider, params } = setupFailing(0);

    await expect(provider.request(SIGN_REQUEST)).rejects.toBe(walletError);
    expect(params.openSigningErrorModal).not.toHaveBeenCalled();
    expect(consoleError).toHaveBeenCalled();
    consoleError.mockRestore();
  });
});

// ---------------------------------------------------------------------------
// on — connector events
// ---------------------------------------------------------------------------
describe('on — connector events', () => {
  it('accountsChanged forwards accounts from connector change', () => {
    const { provider, connector } = setup();
    const handler = vi.fn();
    provider.on('accountsChanged', handler);

    connector.emit('change', { accounts: [SIGNER] });
    connector.emit('change', { chainId: 1 });

    expect(handler).toHaveBeenCalledTimes(1);
    expect(handler).toHaveBeenCalledWith([SIGNER]);
  });

  it('chainChanged forwards hex chain id from connector change', () => {
    const { provider, connector } = setup();
    const handler = vi.fn();
    provider.on('chainChanged', handler);

    connector.emit('change', { accounts: [SIGNER] });
    connector.emit('change', { chainId: 11155111 });

    expect(handler).toHaveBeenCalledTimes(1);
    expect(handler).toHaveBeenCalledWith('0xaa36a7');
  });

  it('connect emits current chain id in next tick', () => {
    vi.useFakeTimers();
    const { provider } = setup();
    const handler = vi.fn();
    provider.on('connect', handler);

    expect(handler).not.toHaveBeenCalled();
    vi.runAllTimers();
    expect(handler).toHaveBeenCalledWith({ chainId: '0x1' });
    vi.useRealTimers();
  });

  it.each(['disconnect', 'close'])(
    '%s forwards connector disconnect',
    (event) => {
      const { provider, connector } = setup();
      const handler = vi.fn();
      provider.on(event, handler);

      const error = new Error('gone');
      connector.emit('disconnect', error);

      expect(handler).toHaveBeenCalledWith(error);
    },
  );

  it('registers cleanup that unsubscribes connector handler', () => {
    const { provider, connector, cleanups } = setup();
    const handler = vi.fn();
    provider.on('accountsChanged', handler);

    expect(cleanups).toHaveLength(1);
    cleanups[0]();
    connector.emit('change', { accounts: [SIGNER] });

    expect(connector.emitter.off).toHaveBeenCalled();
    expect(handler).not.toHaveBeenCalled();
  });

  it('ignores unknown events', () => {
    const consoleWarn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { provider, connector, cleanups } = setup();
    provider.on('message', vi.fn());

    expect(connector.emitter.on).not.toHaveBeenCalled();
    expect(cleanups).toHaveLength(0);
    expect(consoleWarn).toHaveBeenCalled();
    consoleWarn.mockRestore();
  });
});
