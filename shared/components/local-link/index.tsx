import { forwardRef, type AnchorHTMLAttributes } from 'react';
import { Link, createSearchParams } from 'react-router';

import { useKeptQuery } from 'shared/hooks/use-kept-query';

export { useLocalNavigate } from './use-local-navigate';

type LocalLinkProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> & {
  href: string;
  // page params, merged over those of the href
  query?: Record<string, string>;
  replace?: boolean;
};

/** an in-app link that keeps the embed and product params; forwards its ref to the <a> */
export const LocalLink = forwardRef<HTMLAnchorElement, LocalLinkProps>(
  function LocalLink({ href, query, ...anchorProps }, ref) {
    const [path, hash] = href.split('#');
    const [pathname, search] = path.split('?');
    const keptQuery = useKeptQuery({
      ...Object.fromEntries(new URLSearchParams(search)),
      ...query,
    });

    return (
      <Link
        {...anchorProps}
        ref={ref}
        to={{
          pathname,
          search: createSearchParams(keptQuery).toString(),
          hash,
        }}
      />
    );
  },
);
