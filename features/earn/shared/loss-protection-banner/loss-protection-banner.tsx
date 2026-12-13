import { BANNER_PENDING, defineBanner } from 'shared/banners';
import { FaqLink } from 'shared/faq';
import { useLocalStorage } from 'shared/hooks/use-local-storage';
import { useSsrMode } from 'shared/hooks/useSsrMode';

import { EarnNotification } from '../earn-notification';
import { FAQ_LOSS_PROTECTION_ID } from '../faq';

import { LossProtectionIllustration } from 'assets/earn';

const LOSS_PROTECTION_BANNER_DISMISSED_STORAGE_KEY =
  'lido-earn-loss-protection-banner-dismissed';

type LossProtectionViewProps = { onDismiss: () => void };

const LossProtectionView = ({ onDismiss }: LossProtectionViewProps) => (
  <EarnNotification
    title="Two layers of loss protection"
    illustration={<LossProtectionIllustration />}
    onClose={onDismiss}
    data-testid="loss-protection-banner"
  >
    EarnETH and EarnUSD now have two layers of loss protection: Firelight
    absorbs eligible and approved losses first, followed by the Lido DAO&rsquo;s
    loss protection.{' '}
    <FaqLink entry={FAQ_LOSS_PROTECTION_ID}>Learn more</FaqLink>
  </EarnNotification>
);

/** the vault page's loss protection note, until dismissed */
export const LossProtectionBanner = defineBanner('LossProtectionBanner', {
  manifestSwitch: null,
  useDecision: () => {
    const isSsr = useSsrMode();
    const [isDismissed, setIsDismissed] = useLocalStorage(
      LOSS_PROTECTION_BANNER_DISMISSED_STORAGE_KEY,
      false,
    );

    // the server cannot see the store: wait for the mount
    if (isSsr) return BANNER_PENDING;
    if (isDismissed) return null;
    return { onDismiss: () => setIsDismissed(true) };
  },
  View: LossProtectionView,
});
