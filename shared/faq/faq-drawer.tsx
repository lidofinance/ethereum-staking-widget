import { useMemo, useRef, type ReactNode, type RefObject } from 'react';
import {
  Drawer,
  FloatingActions,
  IconButton,
  IconQuestion,
} from '@lidofinance/lido-app-ui';
import styled from 'styled-components';

import { FloatingActionsPortal } from 'shared/floating-actions';
import { devicesHeaderMedia } from 'styles/global';
import { trackMatomoEvent } from 'utils/track-matomo-event';

import { FaqParamContext, type FaqParamState } from './faq-list';
import { HiddenFaqText } from './hidden-faq-text';
import {
  useFaqLegacyAnchors,
  useFaqParam,
  type LegacyAnchors,
} from './use-faq-param';

const DRAWER_WIDTH = 500;

// above the app's mobile navigation
const PositionedActions = styled(FloatingActions)`
  @media ${devicesHeaderMedia.mobile} {
    && {
      bottom: calc(
        var(--local-bottom) + var(--nav-mobile-height) +
          var(--nav-mobile-bottom-inset)
      );
    }
  }
`;

type FaqDrawerProps = {
  /** `#anchor` links from outside the app, by anchor: the item id they open */
  legacyAnchors?: LegacyAnchors;
  /** a CtaBar beside the button, on tablets and phones */
  bar?: ReactNode;
  /** the bar hides while this element is on screen */
  hideBarWhileVisible?: RefObject<Element | null>;
  dataTestId?: { button?: string; drawer?: string };
  /** its `FaqList` */
  children: ReactNode;
};

/**
 * The page's FAQ in `?faq` / `?faq=<id>`: a floating help button, the drawer
 * with its `FaqList`, and the list as hidden text in the server HTML
 */
export const FaqDrawer = ({
  legacyAnchors,
  bar,
  hideBarWhileVisible,
  dataTestId,
  children,
}: FaqDrawerProps) => {
  const { isOpen, value, open, close } = useFaqParam();
  useFaqLegacyAnchors(legacyAnchors);
  // Safari does not focus a clicked button, so give the drawer a target
  const buttonRef = useRef<HTMLButtonElement>(null);
  // each item's open event once per page, across drawer opens
  const trackedRef = useRef(new Set<string>());

  const param = useMemo<FaqParamState>(
    () => ({
      linkedId: value,
      onOpenChange: (id, openEvent) => {
        open(id);
        if (id && openEvent && !trackedRef.current.has(id)) {
          trackedRef.current.add(id);
          trackMatomoEvent(openEvent);
        }
      },
    }),
    [value, open],
  );

  return (
    <FaqParamContext.Provider value={param}>
      <FloatingActionsPortal>
        <PositionedActions
          bar={bar}
          hideBarWhileVisible={hideBarWhileVisible}
          button={
            <IconButton
              ref={buttonRef}
              variant="surface"
              icon={<IconQuestion />}
              aria-label="Frequently asked questions"
              aria-haspopup="dialog"
              aria-expanded={isOpen}
              onClick={() => open()}
              dataTestId={{ root: dataTestId?.button }}
            />
          }
        />
      </FloatingActionsPortal>
      <Drawer
        open={isOpen}
        onClose={close}
        title="FAQ"
        width={DRAWER_WIDTH}
        returnFocusTo={buttonRef}
        labels={{ close: 'Close' }}
        dataTestId={{ root: dataTestId?.drawer }}
      >
        {children}
      </Drawer>
      {/* one copy in the page: the drawer's while open */}
      {!isOpen && <HiddenFaqText>{children}</HiddenFaqText>}
    </FaqParamContext.Provider>
  );
};
