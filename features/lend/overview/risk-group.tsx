import { BodyLarge, Stack } from '@lidofinance/lido-app-ui';

import styles from './overview.module.css';

import type { PropsWithChildren } from 'react';

type RiskGroupProps = PropsWithChildren<{ title: string; dataTestId?: string }>;

/** a titled group of the Risks card; its children are the columns of rows */
export const RiskGroup = ({ title, dataTestId, children }: RiskGroupProps) => (
  <Stack gap={16} className={styles.riskGroup} data-testid={dataTestId}>
    <BodyLarge weight="semibold">{title}</BodyLarge>
    <div className={styles.riskColumns}>{children}</div>
  </Stack>
);
