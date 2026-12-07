import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import {
  Drawer,
  FloatingActions,
  IconButton,
  IconQuestion,
  Stack,
} from '@lidofinance/lido-app-ui';
import invariant from 'tiny-invariant';

import type { MATOMO_CLICK_EVENTS_TYPES } from 'consts/matomo';
import { trackMatomoClick, trackMatomoEvent } from 'utils/track-matomo-event';

import { useFaqParam } from '../routing';

import { useFaqSlot } from './faq-slot';
import { ScreenReaderSsrFaq } from './screen-reader-ssr-faq';

type FaqState = {
  /** the open item's id */
  entry: string | undefined;
  toggle: (
    id: string,
    expanded: boolean,
    openEvent?: MATOMO_CLICK_EVENTS_TYPES,
  ) => void;
};

const FaqContext = createContext<FaqState | null>(null);
FaqContext.displayName = 'FaqContext';

export const useFaqState = () => {
  const state = useContext(FaqContext);
  invariant(state, 'a FaqItem goes inside a Faq');
  return state;
};

export const faqItemElementId = (id: string) => `faq-${id}`;

type FaqProps = {
  /** old `#anchor` links of items, by anchor: the item id they open */
  legacyAnchors?: Readonly<Record<string, string>>;
  /** its `FaqItem`s, in order */
  children: ReactNode;
};

/**
 * A page's FAQ, driven by `?faq` / `?faq=<item>`: its items in a drawer,
 * its button in the layout's `FaqSlot`, and as hidden text in the page
 */
export const Faq = ({ legacyAnchors, children }: FaqProps) => {
  const slot = useFaqSlot();
  const { isOpen, value: entry, open, close } = useFaqParam({ legacyAnchors });
  const fabRef = useRef<HTMLButtonElement | HTMLAnchorElement>(null);
  const trackedRef = useRef(new Set<string>());
  const toggledInDrawerRef = useRef(false);

  // an item opened by a link scrolls into view; a toggled one stays put
  useEffect(() => {
    if (toggledInDrawerRef.current) {
      toggledInDrawerRef.current = false;
      return;
    }
    if (!isOpen || !entry) return;
    const frame = requestAnimationFrame(() => {
      const element = document.getElementById(faqItemElementId(entry));
      element?.scrollIntoView({ block: 'start' });
      // keyboard users land on the item, not on the drawer's close button
      element?.querySelector('button')?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [isOpen, entry]);

  const state = useMemo<FaqState>(
    () => ({
      entry,
      toggle: (id, expanded, openEvent) => {
        toggledInDrawerRef.current = true;
        open(expanded ? id : undefined);
        if (expanded && openEvent && !trackedRef.current.has(id)) {
          trackedRef.current.add(id);
          trackMatomoEvent(openEvent);
        }
      },
    }),
    [entry, open],
  );

  return (
    <FaqContext.Provider value={state}>
      {slot &&
        createPortal(
          <FloatingActions
            button={
              <IconButton
                ref={fabRef}
                variant="surface"
                icon={<IconQuestion />}
                aria-label="Frequently asked questions"
                aria-haspopup="dialog"
                aria-expanded={isOpen}
                onClick={() => open()}
              />
            }
          />,
          slot,
        )}
      <Drawer
        open={isOpen}
        onClose={close}
        title="FAQ"
        width={500}
        returnFocusTo={fabRef}
      >
        <Stack onClick={trackMatomoClick}>{children}</Stack>
      </Drawer>
      <ScreenReaderSsrFaq>{children}</ScreenReaderSsrFaq>
    </FaqContext.Provider>
  );
};
