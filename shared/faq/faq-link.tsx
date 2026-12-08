import { TextLink } from '@lidofinance/lido-app-ui';
import { useRouter } from 'next/router';

import { useFaqParam } from './use-faq-param';

import type { ReactNode } from 'react';

type FaqLinkProps = {
  /** the item it opens */
  entry: string;
  /** the page whose FAQ has the item; the current one when not given */
  pagePath?: string;
  /** runs before the FAQ opens, e.g. tracking */
  onClick?: () => void;
  children: ReactNode;
};

/** opens a FAQ item: in place on its page, by navigation from another page */
export const FaqLink = ({
  entry,
  pagePath,
  onClick,
  children,
}: FaqLinkProps) => {
  const router = useRouter();
  const { open } = useFaqParam();
  // the kept query keys must not break the path match
  const isOtherPage = !!pagePath && router.asPath.split(/[?#]/)[0] !== pagePath;

  if (isOtherPage) {
    return (
      <TextLink
        size="inherit"
        href={`${pagePath}?faq=${encodeURIComponent(entry)}`}
        onClick={onClick}
      >
        {children}
      </TextLink>
    );
  }
  return (
    <TextLink
      size="inherit"
      onClick={() => {
        onClick?.();
        open(entry);
      }}
    >
      {children}
    </TextLink>
  );
};
