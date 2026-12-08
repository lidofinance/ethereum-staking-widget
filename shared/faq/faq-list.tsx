import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import invariant from 'tiny-invariant';
import { Stack } from '@lidofinance/lido-app-ui';

import { trackMatomoClick } from 'utils/track-matomo-event';

import { useIsHiddenFaqText } from './hidden-faq-text';

import type { MATOMO_CLICK_EVENTS_TYPES } from 'consts/matomo';

export type FaqParamState = {
  /** the item in the URL */
  linkedId: string | undefined;
  onOpenChange: (
    id: string | undefined,
    openEvent?: MATOMO_CLICK_EVENTS_TYPES,
  ) => void;
};

export const FaqParamContext = createContext<FaqParamState | null>(null);
FaqParamContext.displayName = 'FaqParamContext';

type FaqListState = {
  openId: string | undefined;
  toggle: (
    id: string,
    expanded: boolean,
    openEvent?: MATOMO_CLICK_EVENTS_TYPES,
  ) => void;
};

const FaqListContext = createContext<FaqListState | null>(null);
FaqListContext.displayName = 'FaqListContext';

export const useFaqList = () => {
  const state = useContext(FaqListContext);
  invariant(state, 'a FaqItem goes inside a FaqList');
  return state;
};

export const faqElementId = (id: string) => `faq-${id}`;

type FaqListProps = {
  /** open until the user or a link opens another */
  defaultOpenId?: string;
  dataTestId?: string;
  children: ReactNode;
};

/** a page's questions, one open at a time: the one in `?faq=<id>` */
export const FaqList = ({
  defaultOpenId,
  dataTestId,
  children,
}: FaqListProps) => {
  const param = useContext(FaqParamContext);
  invariant(param, 'a FaqList goes inside a FaqDrawer');
  const { linkedId, onOpenChange } = param;
  const isHiddenText = useIsHiddenFaqText();
  const [isDefaultOpen, setIsDefaultOpen] = useState(true);
  const rootRef = useRef<HTMLElement>(null);
  const toggledRef = useRef(false);

  if (linkedId && isDefaultOpen) setIsDefaultOpen(false);
  const openId = linkedId ?? (isDefaultOpen ? defaultOpenId : undefined);

  // an item opened by a link scrolls into view; a toggled one stays put
  useEffect(() => {
    if (toggledRef.current) {
      toggledRef.current = false;
      return;
    }
    if (!linkedId || isHiddenText) return;
    const frame = requestAnimationFrame(() => {
      const element = rootRef.current?.querySelector(
        `#${CSS.escape(faqElementId(linkedId))}`,
      );
      element?.scrollIntoView({ block: 'start' });
      // keyboard users land on the item, not on the drawer's close button
      element?.querySelector('button')?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [linkedId, isHiddenText]);

  const state = useMemo<FaqListState>(
    () => ({
      openId,
      toggle: (id, expanded, openEvent) => {
        const next = expanded ? id : undefined;
        if (next !== linkedId) toggledRef.current = true;
        setIsDefaultOpen(false);
        onOpenChange(next, openEvent);
      },
    }),
    [openId, linkedId, onOpenChange],
  );

  return (
    <FaqListContext.Provider value={state}>
      {isHiddenText ? (
        children
      ) : (
        <Stack
          ref={rootRef}
          data-testid={dataTestId}
          onClick={trackMatomoClick}
        >
          {children}
        </Stack>
      )}
    </FaqListContext.Provider>
  );
};
