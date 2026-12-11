import { IconArrowLeft, Stack, TextLink } from '@lidofinance/lido-app-ui';

import type { ReactNode } from 'react';

type BackLinkProps = {
  href: string;
  children: ReactNode;
};

/** "← Back to …" above a page's content, as wide as its text */
export const BackLink = ({ href, children }: BackLinkProps) => (
  <Stack direction="row">
    <TextLink href={href} variant="secondary">
      <Stack as="span" direction="row" gap={4} align="center" inline>
        <IconArrowLeft width={16} height={16} aria-hidden="true" />
        {children}
      </Stack>
    </TextLink>
  </Stack>
);
