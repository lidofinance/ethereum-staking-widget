import {
  createContext,
  useContext,
  useRef,
  type FC,
  type ReactNode,
} from 'react';

import { useInpageNavigation } from 'providers/inpage-navigation';

interface FaqGroupContextValue {
  activeItemHash: string;
  wasHashControlled: boolean;
}

const FaqGroupContext = createContext<FaqGroupContextValue>({
  activeItemHash: '',
  wasHashControlled: false,
});

export const useFaqGroup = () => useContext(FaqGroupContext);

export const FaqGroup: FC<{ activeItemHash: string; children: ReactNode }> = ({
  activeItemHash,
  children,
}) => {
  const wasHashControlledRef = useRef(false);
  if (activeItemHash) wasHashControlledRef.current = true;

  return (
    <FaqGroupContext.Provider
      value={{
        activeItemHash,
        wasHashControlled: wasHashControlledRef.current,
      }}
    >
      {children}
    </FaqGroupContext.Provider>
  );
};

// A vault FAQ list; the item that the '#faq-…' hash targets opens
export const VaultFaqList: FC<{ children: ReactNode }> = ({ children }) => {
  const { hashNav } = useInpageNavigation();
  const activeItemHash = hashNav?.startsWith('faq-') ? hashNav : '';

  return (
    <FaqGroup activeItemHash={activeItemHash}>
      <div data-testid="vault-faq">{children}</div>
    </FaqGroup>
  );
};
