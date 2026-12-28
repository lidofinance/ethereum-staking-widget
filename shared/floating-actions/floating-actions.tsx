import {
  createContext,
  useContext,
  useMemo,
  useState,
  type PropsWithChildren,
} from 'react';
import { createPortal } from 'react-dom';

type FloatingActionsState = {
  slot: HTMLElement | null;
  setSlot: (slot: HTMLElement | null) => void;
};

// undefined: no provider above, e.g. in unit tests
const FloatingActionsContext = createContext<FloatingActionsState | undefined>(
  undefined,
);
FloatingActionsContext.displayName = 'FloatingActionsContext';

/** one per page shell, around the `FloatingActionsSlot` and the page */
export const FloatingActionsProvider = ({ children }: PropsWithChildren) => {
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  const state = useMemo(() => ({ slot, setSlot }), [slot]);
  return (
    <FloatingActionsContext.Provider value={state}>
      {children}
    </FloatingActionsContext.Provider>
  );
};

// no box of its own: the sticky FloatingActions uses the full-width page root
const SLOT_STYLE = { display: 'contents' } as const;

/** right before the footer, so FloatingActions stays at the screen bottom and stops above the footer */
export const FloatingActionsSlot = () => {
  const state = useContext(FloatingActionsContext);
  return <div ref={state?.setSlot} style={SLOT_STYLE} />;
};

/** renders its children in the page's `FloatingActionsSlot` */
export const FloatingActionsPortal = ({ children }: PropsWithChildren) => {
  const state = useContext(FloatingActionsContext);
  if (!state) return <>{children}</>;
  return state.slot ? createPortal(children, state.slot) : null;
};
