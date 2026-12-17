import { FC } from 'react';
import { Accordion } from '@lidofinance/lido-app-ui';

import { LiquidControls } from 'features/staking/qa';

export const LiquidSection: FC = () => (
  <Accordion title="Liquid background (stake card, applied live)">
    <LiquidControls />
  </Accordion>
);
