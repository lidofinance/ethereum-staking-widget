import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type FC,
  type PropsWithChildren,
} from 'react';
import { useRouter } from 'next/router';
import invariant from 'tiny-invariant';

import { useConfig } from 'config';

type AllowanceFlowValue = {
  /** approve with a transaction, then request, instead of a permit */
  isForceAllowance: boolean;
  /** the same, read when called: a retry in the switching click sees it
   * before the next render */
  getIsForceAllowance: () => boolean;
  switchToAllowanceFlow: () => void;
};

const AllowanceFlowContext = createContext<AllowanceFlowValue | null>(null);
AllowanceFlowContext.displayName = 'AllowanceFlowContext';

export const useAllowanceFlow = () => {
  const value = useContext(AllowanceFlowContext);
  invariant(value, 'useAllowanceFlow was used outside AllowanceFlowProvider');
  return value;
};

/** the form skips permits: by `?forceAllowance=enabled`, the remote flag,
 * or the user's choice after a failed permit */
export const AllowanceFlowProvider: FC<PropsWithChildren> = ({ children }) => {
  const { query } = useRouter();
  const { forceAllowance } =
    useConfig().externalConfig.products.stake.withdrawals;
  const [isChosen, setIsChosen] = useState(false);

  const isForceAllowance =
    query.forceAllowance === 'enabled' || forceAllowance || isChosen;
  const latestRef = useRef(isForceAllowance);
  latestRef.current = isForceAllowance;

  const getIsForceAllowance = useCallback(() => latestRef.current, []);
  const switchToAllowanceFlow = useCallback(() => {
    latestRef.current = true;
    setIsChosen(true);
  }, []);

  const value = useMemo(
    () => ({ isForceAllowance, getIsForceAllowance, switchToAllowanceFlow }),
    [isForceAllowance, getIsForceAllowance, switchToAllowanceFlow],
  );

  return (
    <AllowanceFlowContext.Provider value={value}>
      {children}
    </AllowanceFlowContext.Provider>
  );
};
