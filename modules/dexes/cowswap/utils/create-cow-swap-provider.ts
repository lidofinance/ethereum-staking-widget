import type {
  EthereumProvider,
  JsonRpcRequest,
} from '@cowprotocol/widget-react';
import type { Connector } from 'wagmi';
import {
  InvalidRequestRpcError,
  isAddressEqual,
  ProviderDisconnectedError,
  toHex,
  UnauthorizedProviderError,
  UserRejectedRequestError,
  hexToBigInt,
  isHex,
  type Account,
  type Address,
  type Chain,
  type Client,
  type Transport,
  type WalletClient,
} from 'viem';

import { ErrorMessage, extractCodeFromError } from 'utils/getErrorMessage';
import { trackMatomoEvent } from 'utils/track-matomo-event';
import { MATOMO_ERROR_EVENTS_TYPES } from 'consts/matomo';

import {
  validateRpcRequest,
  TRANSACTION_ERROR,
  SIGN_DECLINED_MESSAGE,
  SIGN_DECLINED_HELP_TIP,
  SIGNED_DATA_MISMATCH_MESSAGE,
  verifySignedTypedData,
  type NetworkTxConfig,
  type OrderData,
} from '../guards/tx';
import type { CowSwapSession, SigningHelpTip } from '../guards/trade';
import {
  verifyWithRetry,
  type SignedOrderModalControls,
} from '../guards/signed-order';

const WALLET_SIGNING_METHODS = new Set([
  'eth_signTypedData_v4',
  'eth_sendTransaction',
  'wallet_sendCalls',
]);

// the widget was removed or its provider replaced
export const SESSION_ENDED_ERROR = {
  code: ProviderDisconnectedError.code,
  message: 'CoW Swap session has ended',
};

// the app shows its own address notice, so no guard modal
export const SIGNER_NOT_ALLOWED_ERROR = {
  code: UnauthorizedProviderError.code,
  message: 'Signer address is not allowed',
};

const SWITCH_CHAIN_DENIED_ERROR = {
  code: UserRejectedRequestError.code,
  message: 'Network switching is not available',
};

// the chain id of a wallet_switchEthereumChain request; undefined when malformed
const readSwitchTarget = (params: unknown): number | undefined => {
  const [param] = Array.isArray(params) ? params : [];
  const chainId =
    param && typeof param === 'object' && 'chainId' in param
      ? param.chainId
      : undefined;
  if (!isHex(chainId, { strict: true }) || chainId === '0x') return undefined;
  const value = hexToBigInt(chainId);
  return value <= BigInt(Number.MAX_SAFE_INTEGER) ? Number(value) : undefined;
};

// the user closed the signed order modal: the signature is dropped, nothing is submitted
export const SIGNED_ORDER_DISCARDED_ERROR = {
  code: UserRejectedRequestError.code,
  message: 'Signed order was not submitted',
};

// checked on entry and after every await: an ended session never reaches the wallet
const ensureSessionActive = (session: Pick<CowSwapSession, 'isActive'>) => {
  if (!session.isActive()) throw SESSION_ENDED_ERROR;
};

// EIP-5792 `ready` (upgrade on demand) is reported as unsupported: CoW signs regularly instead of asking MetaMask for a smart account upgrade
export const hideAtomicUpgrade = (capabilities: unknown): unknown => {
  if (
    !capabilities ||
    typeof capabilities !== 'object' ||
    Array.isArray(capabilities)
  )
    return capabilities;

  return Object.fromEntries(
    Object.entries(capabilities).map(([chain, value]) => [
      chain,
      value?.atomic?.status === 'ready'
        ? { ...value, atomic: { ...value.atomic, status: 'unsupported' } }
        : value,
    ]),
  );
};

export type CreateCowSwapProviderParams = {
  walletClient: WalletClient<Transport, Chain, Account>;
  // public chain RPC, verifies smart account signatures
  publicClient: Client;
  connector: Connector;
  chainId: number;
  isLedgerLive: boolean;
  networkTxConfig: NetworkTxConfig;
  appCode: string;
  // ends on cleanup, provider replacement or the widget being turned off;
  // holds what the trade guard validated
  session: Pick<
    CowSwapSession,
    'isActive' | 'verifyApproval' | 'consumeSignedOrder'
  >;
  // the app's address check, run once per signature, right before the wallet
  validateAddress: (address: Address) => Promise<boolean>;
  openTransactionGuardModal: (reason: string) => Promise<void>;
  openSigningErrorModal: (
    reason: string,
    helpTip?: SigningHelpTip,
  ) => Promise<void>;
  // switches the app's chain; throws for a chain the app does not offer
  switchChain?: (chainId: number) => Promise<void>;
  signedOrderModal: SignedOrderModalControls;
  addCleanup: (fn: () => void) => void;
};

export const createCowSwapProvider = ({
  walletClient,
  publicClient,
  connector,
  chainId,
  isLedgerLive,
  networkTxConfig,
  appCode,
  session,
  validateAddress,
  openTransactionGuardModal,
  openSigningErrorModal,
  switchChain,
  signedOrderModal,
  addCleanup,
}: CreateCowSwapProviderParams): EthereumProvider => ({
  request: async <T>(payload: JsonRpcRequest): Promise<T> => {
    ensureSessionActive(session);

    // the widget asks to switch back to its own chain while it is remounted for a new wallet chain:
    // only a switch away from this provider's chain, made from it, goes through
    if (payload.method === 'wallet_switchEthereumChain') {
      const targetChainId = readSwitchTarget(payload.params);
      if (!switchChain || !targetChainId || targetChainId === chainId) {
        throw SWITCH_CHAIN_DENIED_ERROR;
      }
      const liveChainId = await walletClient.getChainId();
      ensureSessionActive(session);
      if (liveChainId !== chainId) throw SWITCH_CHAIN_DENIED_ERROR;
      try {
        await switchChain(targetChainId);
      } catch {
        throw SWITCH_CHAIN_DENIED_ERROR;
      }
      return null as T;
    }

    // the order the guard validated; none for an order cancellation
    let validatedOrder: OrderData | undefined;

    // transaction request block
    try {
      // validation block, opens modal and throws error if validation fails
      try {
        const { order, approvals, sanitizedRequest } = await validateRpcRequest(
          payload,
          {
            chainId,
            signer: walletClient.account.address,
            networkTxConfig,
            appCode,
          },
        );
        ensureSessionActive(session);

        // this prevents extra fields to be passed along with the orginal request
        payload = sanitizedRequest as typeof payload;

        // Approve amount is bounded by the validated approval or trade snapshot;
        // checked first: verifying an ETH order consumes the trade snapshot
        for (const approval of approvals) {
          const error = session.verifyApproval(approval);

          if (error) throw new Error(error);
        }

        // Validate order trade  params, order can be recovered from different signing methods
        if (order) {
          const error = session.consumeSignedOrder(order);

          if (error) throw new Error(error);
        }
        validatedOrder = order;

        // the wallet may have switched chain or account after validation;
        // the signer check covers every signature, order cancellations included
        if (WALLET_SIGNING_METHODS.has(payload.method)) {
          const [liveChainId, [liveAccount], isSignerAllowed] =
            await Promise.all([
              walletClient.getChainId(),
              walletClient.getAddresses(),
              validateAddress(walletClient.account.address),
            ]);
          ensureSessionActive(session);
          if (liveChainId !== chainId) {
            throw new Error(TRANSACTION_ERROR(2049));
          }
          if (
            !liveAccount ||
            !isAddressEqual(liveAccount, walletClient.account.address)
          ) {
            throw new Error(TRANSACTION_ERROR(2051));
          }
          if (!isSignerAllowed) throw SIGNER_NOT_ALLOWED_ERROR;
        }
      } catch (error) {
        // an ended session has no modal to show
        ensureSessionActive(session);
        if (error === SIGNER_NOT_ALLOWED_ERROR) throw error;
        if (error instanceof Error) {
          await openTransactionGuardModal(error.message);
        }

        throw {
          code: InvalidRequestRpcError.code,
          message: ErrorMessage.SOMETHING_WRONG,
        };
      }
      // NB!: client.request can throw on timeout for actions like signing
      // this is not a behavior wallet specific methods client.sign<...> have
      // but it's hard to match raw RPC body to viem dev-friendly args and methods
      ensureSessionActive(session);
      const result = await walletClient.request(
        payload as Parameters<typeof walletClient.request>[0],
        { dedupe: true, retryCount: 0 },
      );

      if (payload.method === 'eth_signTypedData_v4') {
        // an ended session skips the check
        ensureSessionActive(session);
        const signedParams = payload.params;
        const outcome = await verifyWithRetry({
          verify: () =>
            verifySignedTypedData(signedParams, result, publicClient),
          modal: signedOrderModal,
          isSessionActive: session.isActive,
        });
        ensureSessionActive(session);
        if (outcome === 'cancelled') throw SIGNED_ORDER_DISCARDED_ERROR;

        // a malformed signature or a changed cancellation: nothing to offer for submission
        if (
          outcome === 'invalid' ||
          (outcome === 'mismatch' && !validatedOrder)
        ) {
          signedOrderModal.close();
          await openTransactionGuardModal(SIGNED_DATA_MISMATCH_MESSAGE);

          throw {
            code: InvalidRequestRpcError.code,
            message: ErrorMessage.SOMETHING_WRONG,
          };
        }

        if (outcome === 'mismatch') {
          const isSubmitConfirmed = await signedOrderModal.askToSubmitAnyway();
          ensureSessionActive(session);
          if (!isSubmitConfirmed) throw SIGNED_ORDER_DISCARDED_ERROR;
        }
      }

      return (
        payload.method === 'wallet_getCapabilities'
          ? hideAtomicUpgrade(result)
          : result
      ) as T;
    } catch (error) {
      // the user's own choice, not a wallet decline
      if (error === SIGNED_ORDER_DISCARDED_ERROR) throw error;
      // The CoW iframe ignores thrown error messages and renders its own
      // text per error code — custom explanations go through our modal
      switch (extractCodeFromError(error)) {
        case 'ACTION_REJECTED':
          // Ledger Live reports any signing failure as a generic decline —
          // blind signing disabled is indistinguishable from a user cancel
          if (isLedgerLive && payload.method === 'eth_signTypedData_v4') {
            trackMatomoEvent(MATOMO_ERROR_EVENTS_TYPES.DENIED_SIG_LEDGER_LIVE);
            await openSigningErrorModal(
              SIGN_DECLINED_MESSAGE,
              SIGN_DECLINED_HELP_TIP,
            );
          }

          throw {
            code: UserRejectedRequestError.code,
            message: ErrorMessage.DENIED_SIG,
          };
        case 'ENABLE_BLIND_SIGNING':
          await openSigningErrorModal(ErrorMessage.ENABLE_BLIND_SIGNING);

          throw {
            code: UserRejectedRequestError.code,
            message: ErrorMessage.ENABLE_BLIND_SIGNING,
          };
        case 'DEVICE_LOCKED':
          await openSigningErrorModal(ErrorMessage.DEVICE_LOCKED);

          throw {
            code: UserRejectedRequestError.code,
            message: ErrorMessage.DEVICE_LOCKED,
          };
        default:
          console.error(
            '[useCowSwapEthereumProvider] Error during provider request:',
            error,
          );

          // throw error further
          throw error;
      }
    }
  },
  on: (eventName: string, handler: unknown) => {
    // an ended session registers nothing: its cleanup has already run
    if (!session.isActive()) return;
    // Connecting EIP1193 provider events to wagmi connector events
    // Wagmi connector can be made from EIP1193 provider, but not the other way around
    // Cowswap provider: https://eips.ethereum.org/EIPS/eip-1193
    // Wagmi connector: https://github.com/wevm/wagmi/blob/main/packages/core/src/connectors/injected.ts
    const handlerFn = handler as (args: any) => void;

    let connectorHandler: Parameters<Connector['emitter']['on']>[1];

    switch (eventName) {
      case 'accountsChanged':
        connectorHandler = ({ accounts }: any) => {
          if (accounts && Array.isArray(accounts)) handlerFn(accounts);
        };

        connector.emitter.on('change', connectorHandler);
        addCleanup(() => {
          connector?.emitter?.off?.('change', connectorHandler);
        });

        break;
      case 'chainChanged':
        connectorHandler = ({ chainId }: any) => {
          if (chainId) handlerFn(toHex(chainId));
        };

        connector.emitter.on('change', connectorHandler);
        addCleanup(() => {
          connector?.emitter?.off?.('change', connectorHandler);
        });

        break;
      case 'connect':
        // connect event has side effects in wagmi connectors, but if we are here, connector is ready so we can emit event in next tick
        // https://github.com/wevm/wagmi/blob/81b621114a75d5ee94e9bb7d52c94c7d9b8ca1a8/packages/core/src/connectors/injected.ts#L462
        setTimeout(() => {
          handlerFn({ chainId: toHex(chainId) });
        }, 0);

        break;
      case 'disconnect':
      case 'close':
        connectorHandler = (error: any) => {
          handlerFn(error);
        };

        connector.emitter.on('disconnect', connectorHandler);
        addCleanup(() => {
          connector?.emitter?.off?.('disconnect', connectorHandler);
        });

        break;
      default:
        console.warn(
          `[useCowSwapEthereumProvider] Unhandled event: ${eventName}`,
        );
    }
  },
});
