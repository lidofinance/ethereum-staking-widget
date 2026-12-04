import { useEffect, useState } from 'react';
import styled from 'styled-components';
import { Notification, TextLink } from '@lidofinance/lido-app-ui';

import { VaultEthIcon } from 'assets/earn-v2';
import { useConfig } from 'config';
import { EARN_PATH } from 'consts/urls';
import { EARN_VAULT_ETH_SLUG } from 'features/earn/consts';
import { useLocalStorage } from 'shared/hooks/use-local-storage';

const DISMISSED_KEY = 'earnEthPromoDismissed';

// beside the page, not over it: phones have no room
const Corner = styled.div`
  position: fixed;
  left: var(--lido-app-ui-space-20);
  bottom: var(--lido-app-ui-space-20);
  z-index: 10;

  @media (max-width: 600px) {
    display: none;
  }
`;

/** EarnETH promo in the page corner while Earn is on, until dismissed */
export const EarnPromo = () => {
  const { products } = useConfig().externalConfig;
  const [isDismissed, setIsDismissed] = useLocalStorage(DISMISSED_KEY, false);
  // the stored choice is the browser's: the server render shows nothing
  const [isMounted, setIsMounted] = useState(false);
  useEffect(() => setIsMounted(true), []);

  if (!isMounted || isDismissed || products.earn.disabled) return null;

  return (
    <Corner>
      <Notification
        role="none"
        subheader={<VaultEthIcon width={56} height={56} aria-hidden />}
        title="Explore EarnETH"
        actions={
          <TextLink href={`${EARN_PATH}/${EARN_VAULT_ETH_SLUG}`}>
            Learn more
          </TextLink>
        }
        onClose={() => setIsDismissed(true)}
      >
        Explore ETH-denominated strategies in Lido Earn.
      </Notification>
    </Corner>
  );
};
