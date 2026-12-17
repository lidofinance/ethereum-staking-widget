import { useEffect, useId } from 'react';
import { useBlocker } from 'react-router';
import { Body, Button, Modal, Stack, TxStatus } from '@lidofinance/lido-app-ui';

import { useIsCurrentTransactionPending } from 'modules/web3';

/**
 * Asks before leaving the page while a transaction is on its way: the flow
 * unmounts with its page and would not send its next step (e.g. the stake
 * after a WETH unwrap)
 */
export const NavigationGuard = () => {
  const isPending = useIsCurrentTransactionPending();
  const titleId = useId();

  // query-only changes (FAQ, claim modal, token pick) keep the page mounted
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      isPending && currentLocation.pathname !== nextLocation.pathname,
  );
  const isBlocked = blocker.state === 'blocked';

  // the flow ended while the question was open: nothing is left to lose
  useEffect(() => {
    if (isBlocked && !isPending) blocker.proceed();
  }, [blocker, isBlocked, isPending]);

  // reload, closing the tab, an external URL; attached only while needed,
  // as a beforeunload listener keeps the page out of the back/forward cache
  useEffect(() => {
    if (!isPending) return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [isPending]);

  return (
    <Modal
      dismissible
      withOverlay
      open={isBlocked}
      aria-labelledby={titleId}
      onClose={() => blocker.reset?.()}
    >
      <TxStatus
        role="alert"
        status="warning"
        title={<span id={titleId}>Transaction in progress</span>}
        message={
          <Body color="secondary">
            If you leave this page, the remaining steps won’t be sent. A
            transaction already sent still completes.
          </Body>
        }
        footer={
          <Stack gap={8}>
            <Button fullWidth onClick={() => blocker.reset?.()}>
              Stay on this page
            </Button>
            <Button
              fullWidth
              variant="outline"
              onClick={() => blocker.proceed?.()}
            >
              Leave anyway
            </Button>
          </Stack>
        }
      />
    </Modal>
  );
};
