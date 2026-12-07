import { createContext, useContext, type PropsWithChildren } from 'react';

const InPageContext = createContext(false);
InPageContext.displayName = 'AmountBannerInPageContext';

/** the page shows the amount banner in its content: the header keeps out of it */
export const AmountBannerInPage = ({ children }: PropsWithChildren) => (
  <InPageContext.Provider value>{children}</InPageContext.Provider>
);

export const useIsAmountBannerInPage = () => useContext(InPageContext);
