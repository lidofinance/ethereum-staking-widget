import {
  createContext,
  useContext,
  useState,
  useSyncExternalStore,
  type FC,
  type PropsWithChildren,
} from 'react';
import invariant from 'tiny-invariant';

import {
  createTransactionStore,
  isCurrentTransactionPending,
  isTransacting,
  type TransactionManagerState,
  type TransactionStore,
} from './transaction-store';

const TransactionManagerContext = createContext<TransactionStore | null>(null);
TransactionManagerContext.displayName = 'TransactionManagerContext';

/**
 * Every transaction of the app, as tx flows start and finish them. The
 * context holds the store itself, which never changes: components subscribe
 * to the part of the state they read.
 */
export const TransactionManagerProvider: FC<PropsWithChildren> = ({
  children,
}) => {
  const [store] = useState(createTransactionStore);
  return (
    <TransactionManagerContext.Provider value={store}>
      {children}
    </TransactionManagerContext.Provider>
  );
};

export const useTransactionManager = (): TransactionStore => {
  const store = useContext(TransactionManagerContext);
  invariant(
    store,
    'useTransactionManager was used outside of TransactionManagerProvider',
  );
  return store;
};

/**
 * A part of the manager's state; re-renders when it changes. The selector
 * returns a primitive or a reference of the state (records are replaced,
 * never mutated), never a new object.
 */
export const useTransactionState = <T,>(
  selector: (state: TransactionManagerState) => T,
): T => {
  const store = useTransactionManager();
  const getSelected = () => selector(store.getState());
  return useSyncExternalStore(store.subscribe, getSelected, getSelected);
};

/** a transaction is on its way: in the wallet or on the network */
export const useIsTransacting = () => useTransactionState(isTransacting);

/** the flow the UI follows has a transaction on its way */
export const useIsCurrentTransactionPending = () =>
  useTransactionState(isCurrentTransactionPending);
