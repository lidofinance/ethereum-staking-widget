import type { ReactNode } from 'react';
import { TextLink } from '@lidofinance/lido-app-ui';

import { useFaqParam } from '../routing';

type FaqEntryLinkProps = {
  entry: string;
  children: ReactNode;
};

/** opens another entry of the open FAQ */
export const FaqEntryLink = ({ entry, children }: FaqEntryLinkProps) => {
  const { open } = useFaqParam();
  return (
    <TextLink size="inherit" onClick={() => void open(entry)}>
      {children}
    </TextLink>
  );
};
