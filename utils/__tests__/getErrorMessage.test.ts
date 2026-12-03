import {
  ContractFunctionExecutionError,
  ContractFunctionRevertedError,
  parseAbi,
  TransactionExecutionError,
  UserRejectedRequestError,
  type BaseError,
  type TransactionReceipt,
} from 'viem';

import { SDKError } from '@lidofinance/lido-ethereum-sdk';

import {
  QuoteMismatchError,
  TransactionRevertedError,
  TxSentDataUnavailableError,
  TxSettledError,
  TxStaleError,
} from 'modules/web3';
import {
  getErrorMessage,
  ErrorMessage,
  extractCodeFromError,
  isRetryableTxError,
  isSettledTxError,
} from '../getErrorMessage';

console.error = vi.fn();

describe('isRetryableTxError', () => {
  it('allows a retry of an ordinary failure', () => {
    expect(isRetryableTxError({ code: 4001 })).toBe(true);
    expect(isRetryableTxError(new Error('boom'))).toBe(true);
  });

  it('refuses a retry when the transaction may have landed', () => {
    expect(isRetryableTxError(new TxSettledError(new Error('read')))).toBe(
      false,
    );
    expect(
      isRetryableTxError(new TxSentDataUnavailableError(new Error('timeout'))),
    ).toBe(false);
  });

  it('refuses a retry of a flow superseded by a newer one', () => {
    expect(isRetryableTxError(new TxStaleError())).toBe(false);
  });

  it('refuses a retry the wallet cannot pay for', () => {
    expect(isRetryableTxError({ code: -32000 })).toBe(false);
  });

  it('refuses a retry after the quote changed: the form shows the new one first', () => {
    expect(isRetryableTxError(new QuoteMismatchError())).toBe(false);
  });
});

describe('isSettledTxError', () => {
  it('is true only for a settled transaction', () => {
    expect(isSettledTxError(new TxSettledError(new Error('read')))).toBe(true);
    expect(
      isSettledTxError(new TxSentDataUnavailableError(new Error('timeout'))),
    ).toBe(false);
    expect(isSettledTxError(new Error('boom'))).toBe(false);
  });
});

describe('getErrorMessage', () => {
  it('names a transaction that was sent but never read back, whatever the cause says', () => {
    // the cause is a wallet rejection shape: the wrapper must win over it
    const error = new TxSentDataUnavailableError({ code: 4001 }, '0x1');
    expect(getErrorMessage(error)).toBe(ErrorMessage.BUNDLE_NOT_FOUND);
  });

  it('should return NOT_ENOUGH_ETHER error message when error code is -32000', () => {
    const error = { code: -32000 };
    expect(getErrorMessage(error)).toBe(ErrorMessage.NOT_ENOUGH_ETHER);
  });

  it('should return DENIED_SIG error message when error code is 4001', () => {
    const error = { code: 4001 };
    expect(getErrorMessage(error)).toBe(ErrorMessage.DENIED_SIG);
  });

  it('should return LIMIT_REACHED error message when error reason includes STAKE_LIMIT', () => {
    const error = { reason: 'STAKE_LIMIT' };
    expect(getErrorMessage(error)).toBe(ErrorMessage.LIMIT_REACHED);
  });

  describe('a revert reason wrapped the way reverts arrive', () => {
    const abi = parseAbi([
      'function submit(address) payable returns (uint256)',
    ]);
    const executionError = (reason: string) =>
      new ContractFunctionExecutionError(
        new ContractFunctionRevertedError({
          abi,
          functionName: 'submit',
          message: reason,
        }),
        {
          abi,
          functionName: 'submit',
          args: ['0x0000000000000000000000000000000000000000'],
        },
      );

    it('maps a stake limit revert under the viem execution error', () => {
      expect(getErrorMessage(executionError('STAKE_LIMIT'))).toBe(
        ErrorMessage.LIMIT_REACHED,
      );
    });

    it('maps a stake limit revert under the SDK error too', () => {
      const inner = executionError('STAKE_LIMIT');
      const error = new SDKError({ error: inner, message: inner.message });
      expect(getErrorMessage(error)).toBe(ErrorMessage.LIMIT_REACHED);
    });

    it('maps an invalid referral revert', () => {
      expect(getErrorMessage(executionError('INVALID_REFERRAL'))).toBe(
        ErrorMessage.INVALID_REFERRAL,
      );
    });
  });

  it('should return ACTION_REJECTED error message when error message includes "denied message signature"', () => {
    const error = { message: 'denied message signature' };
    expect(getErrorMessage(error)).toBe(ErrorMessage.DENIED_SIG);
  });

  it('should return ENABLE_BLIND_SIGNING error message when error name is "EthAppPleaseEnableContractData"', () => {
    const error = { name: 'EthAppPleaseEnableContractData' };
    expect(getErrorMessage(error)).toBe(ErrorMessage.ENABLE_BLIND_SIGNING);
  });

  it('should return SOMETHING_WRONG error message when error is undefined', () => {
    const error = undefined;
    expect(getErrorMessage(error)).toBe(ErrorMessage.SOMETHING_WRONG);
  });

  // Guards the wiring between the tx-flow reverted-receipt check and the
  // user-facing copy: TransactionRevertedError must not degrade to
  // "Something went wrong."
  it('should return TRANSACTION_REVERTED error message for TransactionRevertedError', () => {
    const error = new TransactionRevertedError({
      status: 'reverted',
    } as TransactionReceipt);
    expect(getErrorMessage(error)).toBe(ErrorMessage.TRANSACTION_REVERTED);
  });
});

describe('extractCodeFromError', () => {
  test('returns 0 for non-object errors', () => {
    expect(extractCodeFromError(null)).toBe(0);
    expect(extractCodeFromError(undefined)).toBe(0);
    expect(extractCodeFromError('error')).toBe(0);
    expect(extractCodeFromError(123)).toBe(0);
  });

  test('extracts error code from reason array', () => {
    const error = { reason: 'STAKE_LIMIT' };
    expect(extractCodeFromError(error)).toBe('LIMIT_REACHED');
  });

  test('extracts error code from message string', () => {
    const error = { message: 'Transaction was rejected' };
    expect(extractCodeFromError(error)).toBe('ACTION_REJECTED');
  });

  test('extracts error code from Ledger Live error data', () => {
    const error = {
      data: [{ message: 'Transaction was rejected' }],
    };
    expect(extractCodeFromError(error)).toBe('ACTION_REJECTED');
  });

  test('extracts error code from name string', () => {
    const error = { name: 'EthAppPleaseEnableContractData' };
    expect(extractCodeFromError(error)).toBe('ENABLE_BLIND_SIGNING');
  });

  test('extracts error code from code string', () => {
    const error = { code: 'INVALID_ARGUMENT' };
    expect(extractCodeFromError(error)).toBe('INVALID_ARGUMENT');
  });

  test('extracts error code from code number', () => {
    const error = { code: 400 };
    expect(extractCodeFromError(error)).toBe(400);
  });

  test('extracts error code from nested error object', () => {
    const error = { error: { code: 'INVALID_ARGUMENT' } };
    expect(extractCodeFromError(error)).toBe('INVALID_ARGUMENT');
  });

  // Ledger Live sends code 3 for any signing failure; viem wraps it into
  // UnknownRpcError keeping the original message in details
  test('extracts ACTION_REJECTED from viem-wrapped Ledger Live decline', () => {
    const error = {
      name: 'UnknownRpcError',
      message:
        'An unknown RPC error occurred.\nDetails: 3: Transaction declined\nVersion: viem@2.50.4',
    };
    expect(extractCodeFromError(error)).toBe('ACTION_REJECTED');
  });

  test('extracts ACTION_REJECTED from viem-wrapped Ledger Live typed data decline', () => {
    const error = {
      name: 'UnknownRpcError',
      message:
        'An unknown RPC error occurred.\nDetails: 3: Typed Data message signed declined\nVersion: viem@2.50.4',
    };
    expect(extractCodeFromError(error)).toBe('ACTION_REJECTED');
  });

  // Hardware-wallet cancel: the transport surfaces the decline as viem
  // InternalRpcError (-32603) — `name`/`code` no longer signal a rejection,
  // so detection must fall back to the message. Both messages are verbatim
  // from Ledger repros in the withdrawals DEX (CoW) flow.
  test('extracts ACTION_REJECTED from InternalRpcError on Ledger approve cancel', () => {
    const error = {
      name: 'InternalRpcError',
      code: -32603,
      message:
        'An internal error was received.\n\nDetails: Ledger: User rejected action on device\nVersion: viem@2.50.4',
    };
    expect(extractCodeFromError(error)).toBe('ACTION_REJECTED');
  });

  test('extracts ACTION_REJECTED from InternalRpcError on Ledger typed-data cancel', () => {
    const error = {
      name: 'InternalRpcError',
      code: -32603,
      message:
        'An internal error was received.\n\nDetails: Keyring Controller signTypedMessage: HardwareWalletError: Ledger: User rejected action on device\nVersion: viem@2.50.4',
    };
    expect(extractCodeFromError(error)).toBe('ACTION_REJECTED');
  });

  test('extracts ENABLE_BLIND_SIGNING from wrapped ledger error message', () => {
    const error = {
      name: 'UnknownRpcError',
      message:
        'An unknown RPC error occurred.\nDetails: Please enable Blind signing or Contract data in the Ethereum app Settings\nVersion: viem@2.50.4',
    };
    expect(extractCodeFromError(error)).toBe('ENABLE_BLIND_SIGNING');
  });

  // Blind signing disabled on EIP-712 signing: hw-app-eth does not remap
  // 0x6a80 there, the raw transport status reaches the widget
  test('extracts ENABLE_BLIND_SIGNING from raw 0x6a80 transport status', () => {
    const error = {
      name: 'UnknownRpcError',
      message:
        'An unknown RPC error occurred.\nDetails: Ledger device: Invalid data received (0x6a80)\nVersion: viem@2.50.4',
    };
    expect(extractCodeFromError(error)).toBe('ENABLE_BLIND_SIGNING');
  });

  test('extracts DEVICE_LOCKED from wrapped ledger error message', () => {
    const error = {
      name: 'UnknownRpcError',
      message:
        'An unknown RPC error occurred.\nDetails: Ledger device: Locked device (0x5515)\nVersion: viem@2.50.4',
    };
    expect(extractCodeFromError(error)).toBe('DEVICE_LOCKED');
  });
});

// The SDK wraps every tx failure into SDKError and stamps its own bucket code
// (TRANSACTION_ERROR) on top of the viem chain, so the EIP-1193 code the wallet
// actually returned survives only inside `cause`.
describe('extractCodeFromError: provider errors nested in cause', () => {
  const sdkWrapped = (cause: unknown) => ({
    name: 'SDKError',
    code: 'TRANSACTION_ERROR',
    message: 'The requested method and/or account has not been authorized.',
    cause,
  });

  test('digs 4100 out from under the SDK bucket code', () => {
    const error = sdkWrapped({
      name: 'TransactionExecutionError',
      cause: { name: 'UnauthorizedProviderError', code: 4100 },
    });
    expect(extractCodeFromError(error)).toBe(4100);
    expect(getErrorMessage(error)).toBe(ErrorMessage.UNAUTHORIZED_PROVIDER);
  });

  test('digs 4900 and 4901 out of the cause chain', () => {
    expect(
      getErrorMessage(sdkWrapped({ name: 'ProviderDisconnectedError' })),
    ).toBe(ErrorMessage.PROVIDER_DISCONNECTED);
    expect(getErrorMessage(sdkWrapped({ code: 4901 }))).toBe(
      ErrorMessage.CHAIN_DISCONNECTED,
    );
  });

  // node_modules holds a dozen viem copies, so a provider error may arrive
  // from a foreign realm with its numeric code already stripped by a wrapper
  test('falls back to the viem error name when the code is absent', () => {
    const error = sdkWrapped({ name: 'unauthorizedProviderError' });
    expect(extractCodeFromError(error)).toBe(4100);
  });

  // Guards the deliberate narrowness of the cause walk: viem chains routinely
  // bottom out at a raw -32000, which the switch reads as "Not enough ether"
  test('does not surface unrecognized codes from the cause chain', () => {
    const error = sdkWrapped({ name: 'InvalidInputRpcError', code: -32000 });
    expect(getErrorMessage(error)).toBe(ErrorMessage.SOMETHING_WRONG);
  });

  test('survives a circular cause chain', () => {
    const error: Record<string, unknown> = {
      code: 'TRANSACTION_ERROR',
      name: 'SDKError',
    };
    error.cause = error;
    expect(getErrorMessage(error)).toBe(ErrorMessage.SOMETHING_WRONG);
  });

  // A top-level provider code must keep working — the walk starts at the root
  test('matches a bare provider error without any wrapping', () => {
    expect(getErrorMessage({ code: 4100 })).toBe(
      ErrorMessage.UNAUTHORIZED_PROVIDER,
    );
  });
});

// A rejected `wallet_sendCalls` reaches us as TransactionExecutionError with the
// UserRejectedRequestError in `cause`; the SDK adds one more layer on top.
describe('extractCodeFromError: user rejection nested in cause', () => {
  const rejection = () =>
    new UserRejectedRequestError(new Error('Wallet-specific text'));

  const wrapped = (cause: BaseError) =>
    new TransactionExecutionError(cause, {
      account: null,
      chain: undefined,
    });

  test('detects a bare UserRejectedRequestError', () => {
    expect(getErrorMessage(rejection())).toBe(ErrorMessage.DENIED_SIG);
  });

  test('detects the rejection one level down', () => {
    expect(getErrorMessage(wrapped(rejection()))).toBe(ErrorMessage.DENIED_SIG);
  });

  test('detects the rejection two levels down', () => {
    const sdkError = new Error('something went wrong', {
      cause: wrapped(rejection()),
    });
    expect(getErrorMessage(sdkError)).toBe(ErrorMessage.DENIED_SIG);
  });

  test('stops walking after 5 levels', () => {
    const deep = {
      cause: { cause: { cause: { cause: { cause: rejection() } } } },
    };
    expect(extractCodeFromError(deep)).not.toBe('ACTION_REJECTED');
  });

  test('survives a circular cause chain', () => {
    const error: { cause?: unknown } = {};
    error.cause = error;
    expect(getErrorMessage(error)).toBe(ErrorMessage.SOMETHING_WRONG);
  });
});
