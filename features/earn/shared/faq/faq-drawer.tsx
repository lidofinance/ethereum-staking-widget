import { useRef, type ReactNode, type RefObject } from 'react';
import styled from 'styled-components';
import {
  Drawer,
  FloatingActions,
  IconButton,
  IconQuestion,
} from '@lidofinance/lido-app-ui';

import { FloatingActionsPortal } from 'shared/components/layout/floating-actions-slot';
import { devicesHeaderMedia } from 'styles/global';

const DRAWER_WIDTH = 500;

// Keep the row above the mobile navigation of the app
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
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: ReactNode;
  // a CtaBar beside the button, on tablets and phones
  bar?: ReactNode;
  // the bar hides while this element is on screen
  hideBarWhileVisible?: RefObject<Element | null>;
};

// floating help button with the FAQ, as in the library FAQ drawer recipe
export const FaqDrawer = ({
  open,
  onOpenChange,
  children,
  bar,
  hideBarWhileVisible,
}: FaqDrawerProps) => {
  // Safari does not focus a clicked button, so give the drawer a target
  const buttonRef = useRef<HTMLButtonElement>(null);

  return (
    <>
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
              aria-expanded={open}
              onClick={() => onOpenChange(true)}
              dataTestId={{ root: 'earn-faq-button' }}
            />
          }
        />
      </FloatingActionsPortal>
      <Drawer
        open={open}
        onClose={() => onOpenChange(false)}
        title="FAQ"
        width={DRAWER_WIDTH}
        returnFocusTo={buttonRef}
        labels={{ close: 'Close' }}
        dataTestId={{ root: 'earn-faq-drawer' }}
      >
        <div>{children}</div>
      </Drawer>
    </>
  );
};
