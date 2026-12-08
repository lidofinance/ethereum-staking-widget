import {
  createContext,
  forwardRef,
  useContext,
  type PropsWithChildren,
} from 'react';
import { createPortal } from 'react-dom';
import styled from 'styled-components';

// undefined: no Layout above, null: the slot is not mounted yet
export const FloatingActionsSlotContext = createContext<
  HTMLElement | null | undefined
>(undefined);

// No box of its own: the sticky FloatingActions uses the full-width page root, not the Main container.
const FloatingActionsSlotStyle = styled.div`
  display: contents;
`;

export const FloatingActionsSlot = forwardRef<HTMLDivElement>((_, ref) => (
  <FloatingActionsSlotStyle ref={ref} />
));
FloatingActionsSlot.displayName = 'FloatingActionsSlot';

// lido-app-ui FloatingActions must be between Main and Footer to stay at the screen edge.
export const FloatingActionsPortal = ({ children }: PropsWithChildren) => {
  const slot = useContext(FloatingActionsSlotContext);

  // Without Layout (e.g. in unit tests), render in place.
  if (slot === undefined) return <>{children}</>;
  if (slot === null) return null;
  return createPortal(children, slot);
};
