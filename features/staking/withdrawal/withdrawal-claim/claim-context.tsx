import {
  createContext,
  useContext,
  useState,
  type FC,
  type PropsWithChildren,
} from 'react';
import invariant from 'tiny-invariant';

import { useDappStatus, useIsTransacting } from 'modules/web3';

import { TransactionStageModalProvider } from '../../utils';

import {
  useWithdrawalRequests,
  type RequestStatusClaimable,
  type WithdrawalRequests,
} from '../requests';
import {
  keepPresent,
  pickSelected,
  selectFirst,
  toggleSelected,
  type RequestSelection,
} from './selection';
import { useClaimRequests, useIsClaiming } from './use-claim-requests';
import { useMaxRequestCount } from '../use-max-request-count';

// selected on open: a claim of this many stays well within a block
const DEFAULT_CLAIM_COUNT = 80;
const NONE: RequestSelection = new Set();

export type ClaimState = {
  /** the account's requests; none until read, or without an account */
  requests: WithdrawalRequests | undefined;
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
  /** one transaction at a time, a claim or any other */
  canSubmit: boolean;
  canClaimAll: boolean;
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

const ClaimContext = createContext<ClaimState | null>(null);
ClaimContext.displayName = 'ClaimContext';

export const useClaim = (): ClaimState => {
  const state = useContext(ClaimContext);
  invariant(state, 'useClaim was used outside of ClaimProvider');
  return state;
};

/** one claim state for the modal's pick and the "Claim all" shortcut */
const ClaimStateProvider: FC<PropsWithChildren> = ({ children }) => {
  const { data: requests } = useWithdrawalRequests();
  const { isChainMatched, chainId, address } = useDappStatus();
  const maxCount = useMaxRequestCount();
  const claim = useClaimRequests();
  const isTransacting = useIsTransacting();
  const isClaiming = useIsClaiming();

  const [isModalOpen, setIsModalOpen] = useState(false);
  // null until the user picks: then the default pick, of the current list
  const [picked, setPicked] = useState<RequestSelection | null>(null);
  // what the latest claim was for: shown while it is on its way
  const [submitted, setSubmitted] = useState<RequestSelection | null>(null);

  // another account or chain resets the pick, the claim and the modal; so
  // does losing the requests
  const scope = `${chainId}:${address ?? ''}`;
  const [pickScope, setPickScope] = useState(scope);
  if (scope !== pickScope) {
    setPickScope(scope);
    setPicked(null);
    setSubmitted(null);
    setIsModalOpen(false);
  }
  if (!requests && isModalOpen) setIsModalOpen(false);

  const ready = requests?.sortedClaimableRequests ?? [];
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
  const canSubmit = toClaim.length > 0 && !isTransacting;
  const canClaimAll = ready.length > 0 && !isTransacting;

  const closeModal = () => {
    setIsModalOpen(false);
    setPicked(null);
  };

  // the claim goes on in its tx modal: this one closes
  const send = (claimed: RequestStatusClaimable[]) => {
    setSubmitted(new Set(claimed.map(({ stringId }) => stringId)));
    closeModal();
    void claim(claimed);
  };

  const state: ClaimState = {
    requests,
    maxCount,
    selection,
    isSelectable,
    isAllSelected,
    toClaim,
    claimAmount,
    isClaiming,
    canSubmit,
    canClaimAll,
    isModalOpen,
    openModal: () => setIsModalOpen(true),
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
        setIsModalOpen(true);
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
