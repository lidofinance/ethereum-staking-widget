import {
  createContext,
  useContext,
  useEffect,
  useId,
  useRef,
  type ReactNode,
} from 'react';
import { VisuallyHidden } from '@lidofinance/lido-app-ui';

const ScreenReaderSsrFaqContext = createContext(false);
ScreenReaderSsrFaqContext.displayName = 'ScreenReaderSsrFaqContext';

/** inside the text version: an item renders as a list item, a heading and its answer */
export const useIsScreenReaderSsrFaq = () =>
  useContext(ScreenReaderSsrFaqContext);

const FOCUSABLE = 'a[href], button, input, select, textarea, [tabindex]';

type ScreenReaderSsrFaqProps = { children: ReactNode };

/**
 * The FAQ as plain text, always in the page and the server HTML, for screen
 * readers and crawlers; hidden from sight, the drawer is what people see.
 * Its links leave the tab order: a keyboard user would land on nothing visible
 */
export const ScreenReaderSsrFaq = ({ children }: ScreenReaderSsrFaqProps) => {
  const headingId = useId();
  const ref = useRef<HTMLSpanElement>(null);

  // every render: an item can come and go with the chain
  useEffect(() => {
    ref.current
      ?.querySelectorAll(FOCUSABLE)
      .forEach((element) => element.setAttribute('tabindex', '-1'));
  });

  return (
    <ScreenReaderSsrFaqContext.Provider value>
      <VisuallyHidden ref={ref}>
        <section aria-labelledby={headingId}>
          <h2 id={headingId}>Frequently asked questions</h2>
          <ul>{children}</ul>
        </section>
      </VisuallyHidden>
    </ScreenReaderSsrFaqContext.Provider>
  );
};
