import { FC } from 'react';
import { Button, Drawer, Stack } from '@lidofinance/lido-app-ui';

import { QA_KEYS } from 'consts/qa-keys';

import { ConfigSnapshot } from './config-snapshot';
import { ExternalConfigSection } from './external-config-section';
import { FeatureFlagsSection } from './feature-flags-section';
import { LiquidSection } from './liquid-section';
import { MatomoLogSection } from './matomo-log-section';
import { QaMocksSection } from './qa-mocks-section';

type QaDrawerProps = {
  isOpen: boolean;
  onClose: () => void;
};

const resetAllMocks = () => {
  for (const key of Object.values(QA_KEYS)) {
    localStorage.removeItem(key);
  }
  window.location.reload();
};

const QaDrawer: FC<QaDrawerProps> = ({ isOpen, onClose }) => (
  <Drawer
    open={isOpen}
    onClose={onClose}
    title="QA debug"
    width={520}
    dataTestId={{ root: 'qa-debug-drawer' }}
  >
    <Stack gap={16}>
      <FeatureFlagsSection />
      <QaMocksSection />
      <MatomoLogSection />
      <LiquidSection />
      <ExternalConfigSection />
      <ConfigSnapshot />
      <Stack gap={8}>
        <Button fullWidth onClick={() => window.location.reload()}>
          Apply & reload
        </Button>
        <Button fullWidth variant="outline" onClick={resetAllMocks}>
          Reset all mocks & reload
        </Button>
      </Stack>
    </Stack>
  </Drawer>
);

export default QaDrawer;
