import { useEffect, useRef } from 'react';
import {
  Accordion,
  Drawer,
  Fab,
  IconQuestion,
  Stack,
} from '@lidofinance/lido-app-ui';

import { useMatomoEventHandle } from 'shared/hooks';
import { trackMatomoEvent } from 'utils/track-matomo-event';

import { useFaqParam } from '../routing';

import type { FaqEntry } from './types';

const entryElementId = (id: string) => `faq-${id}`;

type FaqDrawerProps = {
  entries: readonly FaqEntry[];
  legacyAnchors?: Readonly<Record<string, string>>;
};

/** help button and the drawer it opens; both driven by `?faq` */
export const FaqDrawer = ({ entries, legacyAnchors }: FaqDrawerProps) => {
  const { isOpen, entry, open, close, selectEntry } = useFaqParam({
    legacyAnchors,
  });
  const fabRef = useRef<HTMLButtonElement | HTMLAnchorElement>(null);
  const trackedRef = useRef(new Set<string>());
  const toggledInDrawerRef = useRef(false);
  const onMatomoClick = useMatomoEventHandle();

  // an entry opened by a link scrolls into view; a toggled one stays put
  useEffect(() => {
    if (toggledInDrawerRef.current) {
      toggledInDrawerRef.current = false;
      return;
    }
    if (!isOpen || !entry) return;
    const frame = requestAnimationFrame(() =>
      document
        .getElementById(entryElementId(entry))
        ?.scrollIntoView({ block: 'start' }),
    );
    return () => cancelAnimationFrame(frame);
  }, [isOpen, entry]);

  const toggle = ({ id, openEvent }: FaqEntry, expanded: boolean) => {
    toggledInDrawerRef.current = true;
    selectEntry(expanded ? id : null);
    if (expanded && openEvent && !trackedRef.current.has(id)) {
      trackedRef.current.add(id);
      trackMatomoEvent(openEvent);
    }
  };

  return (
    <>
      <Fab
        ref={fabRef}
        icon={<IconQuestion />}
        aria-label="Frequently asked questions"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        onClick={() => void open()}
      />
      <Drawer
        open={isOpen}
        onClose={close}
        title="FAQ"
        width={500}
        returnFocusTo={fabRef}
      >
        <Stack onClick={onMatomoClick}>
          {entries.map((item, index) => (
            <Accordion
              key={item.id}
              id={entryElementId(item.id)}
              title={item.title}
              expanded={entry === item.id}
              onExpandedChange={(expanded) => toggle(item, expanded)}
              border={index < entries.length - 1}
            >
              {item.content}
            </Accordion>
          ))}
        </Stack>
      </Drawer>
    </>
  );
};
