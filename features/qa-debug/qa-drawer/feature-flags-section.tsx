import { FC } from 'react';
import { Accordion, Checkbox, Stack } from '@lidofinance/lido-app-ui';

import { useConfig } from 'config';

import type { FeatureFlagsType } from 'config/feature-flags';

export const FeatureFlagsSection: FC = () => {
  const { featureFlags } = useConfig();
  const { setFeatureFlag, ...flags } = featureFlags;

  return (
    <Accordion title="Feature flags (applied live)" defaultExpanded>
      <Stack gap={12}>
        {Object.entries(flags).map(([name, value]) => (
          <Checkbox
            key={name}
            label={name}
            checked={Boolean(value)}
            onChange={(event) =>
              setFeatureFlag(
                name as keyof FeatureFlagsType,
                event.currentTarget.checked,
              )
            }
          />
        ))}
      </Stack>
    </Accordion>
  );
};
