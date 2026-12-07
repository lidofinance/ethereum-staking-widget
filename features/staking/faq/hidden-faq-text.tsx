import {
  createContext,
  useContext,
  useEffect,
  useId,
  useRef,
  type ReactNode,
} from 'react';
import { VisuallyHidden } from '@lidofinance/lido-app-ui';

const HiddenFaqTextContext = createContext(false);
HiddenFaqTextContext.displayName = 'HiddenFaqTextContext';

/** inside the text version: an item renders as a list item, a heading and its answer */
export const useIsHiddenFaqText = () => useContext(HiddenFaqTextContext);

const FOCUSABLE = 'a[href], button, input, select, textarea, [tabindex]';

type HiddenFaqTextProps = { children: ReactNode };

/**
 * The FAQ as plain text, always in the page and the server HTML, for screen
 * readers and crawlers; hidden from sight, the drawer is what people see
 */
export const HiddenFaqText = ({ children }: HiddenFaqTextProps) => {
  const headingId = useId();
  const ref = useRef<HTMLSpanElement>(null);

  // links leave the tab order: a keyboard user would land on nothing visible;
  // items can come and go with the chain, new ones are caught as they mount
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const untab = () =>
      root
        .querySelectorAll(FOCUSABLE)
        .forEach((element) => element.setAttribute('tabindex', '-1'));
    untab();
    const observer = new MutationObserver(untab);
    observer.observe(root, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, []);

  return (
    <HiddenFaqTextContext.Provider value>
      <VisuallyHidden ref={ref}>
        <section aria-labelledby={headingId}>
          <h2 id={headingId}>Frequently asked questions</h2>
          <ul>{children}</ul>
        </section>
      </VisuallyHidden>
    </HiddenFaqTextContext.Provider>
  );
};
