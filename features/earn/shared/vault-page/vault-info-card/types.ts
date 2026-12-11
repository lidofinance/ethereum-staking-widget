import type { ReactNode } from 'react';

export type VaultInfoRow = {
  label: string;
  value: ReactNode;
  info?: ReactNode;
};

export type VaultInfoLink = {
  label: string;
  href: string;
  testId?: string;
};
