import type { ReactNode } from 'react';

import { SummaryCard, SummaryRows } from './styles';

type VaultFormSummaryProps = {
  input: ReactNode;
  children: ReactNode;
};

export const VaultFormSummary = ({
  input,
  children,
}: VaultFormSummaryProps) => (
  <SummaryCard>
    {input}
    <SummaryRows>{children}</SummaryRows>
  </SummaryCard>
);
