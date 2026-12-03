import React, {
  AnchorHTMLAttributes,
  forwardRef,
  PropsWithChildren,
} from 'react';
import Link, { LinkProps } from 'next/link';

import { config } from 'config';
import { useKeptQuery } from 'shared/hooks/use-kept-query';
import { LinkIpfs } from 'shared/components/link-ipfs';

// TODO: make LocalLink support passing hash
// Currently, hash is not supported because LinkIpfs does not support it,
// since routing in IPFS is using hashes like this: /#/path
// Ideally, LocalLink must be compatible with href as object

type LocalLinkProps = PropsWithChildren<
  LinkProps &
    Omit<AnchorHTMLAttributes<HTMLAnchorElement>, keyof LinkProps> & {
      // Use this prop for page params. A "?" in href breaks the link.
      query?: Record<string, string>;
    }
>;

// forwards its ref to the <a>, as link adapters (lido-app-ui) require
export const LocalLink = forwardRef<HTMLAnchorElement, LocalLinkProps>(
  function LocalLink(props, ref) {
    const { href, query, ...restProps } = props;
    const extraQuery = useKeptQuery(query);

    if (typeof href === 'string') {
      if (config.ipfsMode) {
        return (
          <LinkIpfs {...restProps} ref={ref} href={href} query={extraQuery} />
        );
      }

      return (
        <Link
          {...restProps}
          ref={ref}
          legacyBehavior={false}
          href={{ pathname: href, query: extraQuery }}
        />
      );
    }

    throw new Error('Prop href as object is not compatible');
  },
);
