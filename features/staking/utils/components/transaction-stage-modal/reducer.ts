import type {
  TransactionModalAction,
  TransactionModalContent,
  TransactionModalType,
} from './types';

export type TransactionModalView = TransactionModalContent & {
  type: TransactionModalType;
};

export type TransactionModalState = {
  open: boolean;
  /** kept on close, so the modal does not empty while it animates out */
  view: TransactionModalView | null;
  /** tx runs on: only their stages can be reopened */
  runs: number;
};

export type TransactionModalReducerAction =
  | TransactionModalAction
  | ({ type: 'prompt' } & TransactionModalContent)
  | { type: 'reopen' }
  | { type: 'runStart' }
  | { type: 'runEnd' };

export const initialTransactionModalState: TransactionModalState = {
  open: false,
  view: null,
  runs: 0,
};

export const transactionModalReducer = (
  state: TransactionModalState,
  action: TransactionModalReducerAction,
): TransactionModalState => {
  switch (action.type) {
    case 'close':
      return { ...state, open: false };
    // a closed modal forgets the last run's view; an open one (Try again)
    // shows it until the run's first stage
    case 'runStart':
      return {
        ...state,
        view: state.open ? state.view : null,
        runs: state.runs + 1,
      };
    case 'runEnd':
      return { ...state, runs: Math.max(state.runs - 1, 0) };
    case 'reopen':
      return state.runs > 0 && state.view && state.view.type !== 'prompt'
        ? { ...state, open: true }
        : state;
    default:
      return { ...state, open: true, view: action };
  }
};
