import styled from 'styled-components';
import { IconWarning } from '@lidofinance/lido-app-ui';

import { useConfig } from 'config';
import { BANNER_PENDING, defineBanner } from 'shared/banners';
import { useLocalStorage } from 'shared/hooks/use-local-storage';
import { useSsrMode } from 'shared/hooks/useSsrMode';

import { EarnNotification } from '../earn-notification';

const EARN_INFO_BANNER_DISMISSED_STORAGE_KEY =
  'lido-earn-info-banner-dismissed';

const WarningIcon = styled(IconWarning)`
  color: var(--lido-app-ui-color-icons-warning);
`;

type EarnInfoViewProps = {
  title?: string;
  text: string;
  onDismiss: () => void;
};

const EarnInfoView = ({ title, text, onDismiss }: EarnInfoViewProps) => (
  <EarnNotification
    title={title}
    titleIcon={title ? <WarningIcon /> : undefined}
    onClose={onDismiss}
    data-testid="earn-info-banner"
  >
    {text}
  </EarnNotification>
);

/** the manifest's text for the Earn pages, until dismissed */
export const EarnInfoBanner = defineBanner('EarnInfoBanner', {
  manifestSwitch: { product: 'earn', banner: 'infoBanner' },
  useDecision: () => {
    const { title, text } =
      useConfig().externalConfig.products.earn.banners.infoBanner;
    const isSsr = useSsrMode();
    // a new text in the manifest shows the banner again
    const [dismissedText, setDismissedText] = useLocalStorage<string | null>(
      EARN_INFO_BANNER_DISMISSED_STORAGE_KEY,
      null,
    );

    // the server cannot see the store: wait for the mount
    if (isSsr) return BANNER_PENDING;
    if (!text || dismissedText === text) return null;
    return { title, text, onDismiss: () => setDismissedText(text) };
  },
  View: EarnInfoView,
});
