import {
  createContext,
  useContext,
  useMemo,
  useState,
  type FC,
  type PropsWithChildren,
} from 'react';
import styled from 'styled-components';
import invariant from 'tiny-invariant';

type FaqSlotState = {
  node: HTMLElement | null;
  setNode: (node: HTMLElement | null) => void;
};

const FaqSlotContext = createContext<FaqSlotState | null>(null);
FaqSlotContext.displayName = 'FaqSlotContext';

const useFaqSlotState = () => {
  const state = useContext(FaqSlotContext);
  invariant(state, 'a FAQ needs the FaqProvider above');
  return state;
};

/** one per layout: the page's `Faq` puts its button in the `FaqSlot` */
export const FaqProvider: FC<PropsWithChildren> = ({ children }) => {
  const [node, setNode] = useState<HTMLElement | null>(null);
  const state = useMemo(() => ({ node, setNode }), [node]);
  return (
    <FaqSlotContext.Provider value={state}>{children}</FaqSlotContext.Provider>
  );
};

const Slot = styled.div`
  display: contents;
`;

/** where the FAQ button goes in the layout */
export const FaqSlot = () => <Slot ref={useFaqSlotState().setNode} />;

/** the slot's element; null until it mounts */
export const useFaqSlot = () => useFaqSlotState().node;
