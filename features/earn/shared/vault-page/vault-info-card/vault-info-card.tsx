import {
  DataListRow,
  Divider,
  IconLink,
  Stack,
  TextLink,
} from '@lidofinance/lido-app-ui';

import { EarnCard, EarnCardTitle } from '../../earn-card';
import { InfoList } from './styles';

import type { VaultInfoLink, VaultInfoRow } from './types';

type VaultInfoCardProps = {
  title: string;
  rows: VaultInfoRow[];
  links: VaultInfoLink[];
};

export const VaultInfoCard = ({ title, rows, links }: VaultInfoCardProps) => (
  <EarnCard align="stretch" gap={24} data-testid="strategy-info">
    <EarnCardTitle>{title}</EarnCardTitle>
    <Stack gap={16}>
      <InfoList flush>
        {rows.map(({ label, value, info }) => (
          <DataListRow
            key={label}
            label={label}
            value={value}
            info={info}
            data-testid="strategy-info-row"
          />
        ))}
      </InfoList>
      <Divider />
      <Stack direction="row" rowGap={8} columnGap={24} wrap>
        {links.map(({ label, href, testId }) => (
          <TextLink
            key={href}
            href={href}
            icon={<IconLink />}
            dataTestId={testId ? { root: testId } : undefined}
          >
            {label}
          </TextLink>
        ))}
      </Stack>
    </Stack>
  </EarnCard>
);
