import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type FC,
  type PropsWithChildren,
} from 'react';
import invariant from 'tiny-invariant';

import { useDappStatus, useIsTransacting } from 'modules/web3';
import {
  TransactionStageModalProvider,
  useTransactionStageModal,
} from 'shared/transaction-stage-modal';
import { useModalRoutingState } from 'shared/hooks';
import { useFormControllerRetry } from 'shared/hook-form/form-controller';

import { MODAL_PARAM } from '../../routing';
import { useStakeFeatureState } from '../../utils';
import {
  useRequestsChainId,
  useWithdrawalRequests,
  type RequestStatusClaimable,
  type WithdrawalRequests,
} from '../requests';
import { useMaxRequestCount } from '../use-max-request-count';
import {
  keepPresent,
  pickSelected,
  selectFirst,
  toggleSelected,
  type RequestSelection,
} from './selection';
import { useClaimRequests, useIsClaiming } from './use-claim-requests';

// selected on open: a claim of this many stays well within a block
const DEFAULT_CLAIM_COUNT = 80;
const NONE: RequestSelection = new Set();

/** where the account's requests are: the modal shows each */
export type RequestsStatus =
  | 'noAccount'
  | 'loading'
  | 'failed'
  | 'read'
  /** claims off remotely: nothing is read */
  | 'off';

export type ClaimState = {
  /** the account's requests; none until read, or without an account */
  requests: WithdrawalRequests | undefined;
  requestsStatus: RequestsStatus;
  maxCount: number;
  /** what is ticked: the claim on its way while there is one */
  selection: RequestSelection;
  /** with one request there is nothing to pick: it is the claim */
  isSelectable: boolean;
  isAllSelected: boolean;
  /** what the submit claims, in the queue's order */
  toClaim: RequestStatusClaimable[];
  claimAmount: bigint;
  /** a claim of these requests is in the wallet or on the network */
  isClaiming: boolean;
  /** claims off remotely: why, on the claim button */
  claimDisabledReason?: string;
  /** one transaction at a time, a claim or any other */
  canSubmit: boolean;
  canClaimAll: boolean;
  /** `?claim`: open whatever the requests are, a link may lead there */
  isModalOpen: boolean;
  openModal: () => void;
  closeModal: () => void;
  toggle: (stringId: string) => void;
  toggleAll: () => void;
  submit: () => void;
  /** submits every ready request; opens the modal instead when that
   * takes a network switch or more than one transaction */
  claimAll: () => void;
};

type RequestsStatusInputs = {
  isOff: boolean;
  hasRequests: boolean;
  hasAccount: boolean;
  isError: boolean;
  isWalletResolving: boolean;
};

const toRequestsStatus = ({
  isOff,
  hasRequests,
  hasAccount,
  isError,
  isWalletResolving,
}: RequestsStatusInputs): RequestsStatus => {
  if (isOff) return 'off';
  if (hasRequests) return 'read';
  if (hasAccount) return isError ? 'failed' : 'loading';
  // a reconnecting wallet is no missing one
  return isWalletResolving ? 'loading' : 'noAccount';
};

const ClaimContext = createContext<ClaimState | null>(null);
ClaimContext.displayName = 'ClaimContext';

export const useClaim = (): ClaimState => {
  const state = useContext(ClaimContext);
  invariant(state, 'useClaim was used outside of ClaimProvider');
  return state;
};

/** one claim state for the modal's pick and the summary's Claim shortcut */
const ClaimStateProvider: FC<PropsWithChildren> = ({ children }) => {
  const { data, isError } = useWithdrawalRequests();
  const { walletChainId, address, isWalletResolving } = useDappStatus();
  const chainId = useRequestsChainId();
  const isChainMatched = walletChainId === chainId;
  const maxCount = useMaxRequestCount();
  // a failed claim's Try again claims through this state, as it is by then
  const { retryEvent, retryFire } = useFormControllerRetry();
  const claim = useClaimRequests({ retry: retryFire });
  const { dispatchTransactionModal } = useTransactionStageModal();
  const isTransacting = useIsTransacting();
  const isClaiming = useIsClaiming();
  const { isDisabled: isClaimDisabled, disabledReason: claimDisabledReason } =
    useStakeFeatureState('claim');
  // claims off remotely: none shown, not even ones read before
  const requests = isClaimDisabled ? undefined : data;
  const requestsStatus = toRequestsStatus({
    isOff: isClaimDisabled,
    hasRequests: !!requests,
    hasAccount: !!address,
    isError,
    isWalletResolving,
  });
  const modal = useModalRoutingState(MODAL_PARAM.claim);
  const isModalOpen = modal.isOpen;
  // null until the user picks: then the default pick, of the current list
  const [picked, setPicked] = useState<RequestSelection | null>(null);
  // what the latest claim was for: shown while it is on its way
  const [submitted, setSubmitted] = useState<RequestSelection | null>(null);

  // another account or chain resets the pick and the claim
  const scope = `${chainId}:${address ?? ''}`;
  const [pickScope, setPickScope] = useState(scope);
  if (scope !== pickScope) {
    setPickScope(scope);
    setPicked(null);
    setSubmitted(null);
  }
  // a closed modal forgets its pick, however it closed (Back too)
  const [wasModalOpen, setWasModalOpen] = useState(isModalOpen);
  if (isModalOpen !== wasModalOpen) {
    setWasModalOpen(isModalOpen);
    if (!isModalOpen) setPicked(null);
  }

  const ready = useMemo(
    () => requests?.sortedClaimableRequests ?? [],
    [requests],
  );
  // a pick keeps only still-ready requests (one claimed in another tab
  // would hold a slot); while claiming, the claimed set, none after a remount
  const shown = isClaiming ? (submitted ?? NONE) : picked;
  const selection = shown
    ? keepPresent(ready, shown)
    : selectFirst(ready, Math.min(DEFAULT_CLAIM_COUNT, maxCount));
  const isSelectable = ready.length > 1;
  const toClaim = isSelectable ? pickSelected(ready, selection) : ready;
  const claimAmount = toClaim.reduce((sum, r) => sum + r.claimableEth, 0n);
  const isAllSelected = toClaim.length === Math.min(ready.length, maxCount);
  const canSubmit = toClaim.length > 0 && !isTransacting && !isClaimDisabled;
  const canClaimAll = ready.length > 0 && !isTransacting && !isClaimDisabled;

  // the claim goes on in its tx modal: this one closes
  const { close: closeModal, open: openModal } = modal;
  const send = useCallback(
    (claimed: RequestStatusClaimable[]) => {
      setSubmitted(new Set(claimed.map(({ stringId }) => stringId)));
      closeModal();
      void claim(claimed);
    },
    [closeModal, claim],
  );

  // claims the failed claim's requests that are still ready; none once the
  // account or chain changed (that resets `submitted`): the modal just closes
  const canRetry = !isTransacting && !isClaimDisabled;
  const retrySubmitted = useCallback(() => {
    const stillReady =
      submitted && canRetry ? pickSelected(ready, submitted) : [];
    if (stillReady.length > 0) send(stillReady);
    else dispatchTransactionModal({ type: 'close' });
  }, [submitted, canRetry, ready, send, dispatchTransactionModal]);
  useEffect(
    () => retryEvent.subscribe(retrySubmitted),
    [retryEvent, retrySubmitted],
  );

  const state: ClaimState = {
    requests,
    requestsStatus,
    maxCount,
    selection,
    isSelectable,
    isAllSelected,
    toClaim,
    claimAmount,
    isClaiming,
    claimDisabledReason,
    canSubmit,
    canClaimAll,
    isModalOpen,
    openModal: () => openModal(),
    closeModal,
    toggle: (stringId) =>
      setPicked(toggleSelected(selection, stringId, maxCount)),
    toggleAll: () =>
      setPicked(isAllSelected ? new Set() : selectFirst(ready, maxCount)),
    submit: () => {
      if (canSubmit) send(toClaim);
    },
    claimAll: () => {
      if (!canClaimAll) return;
      const all = selectFirst(ready, maxCount);
      if (!isChainMatched || ready.length > maxCount) {
        setPicked(all);
        openModal();
      } else {
        send(pickSelected(ready, all));
      }
    },
  };

  return (
    <ClaimContext.Provider value={state}>{children}</ClaimContext.Provider>
  );
};

/** the claim state with its own tx modal, apart from the page's */
export const ClaimProvider: FC<PropsWithChildren> = ({ children }) => (
  <TransactionStageModalProvider>
    <ClaimStateProvider>{children}</ClaimStateProvider>
  </TransactionStageModalProvider>
);
