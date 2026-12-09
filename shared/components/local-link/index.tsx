import React, {
  AnchorHTMLAttributes,
  forwardRef,
  PropsWithChildren,
} from 'react';
import Link, { LinkProps } from 'next/link';

import { config } from 'config';
import { useKeptQuery } from 'shared/hooks/use-kept-query';
import { LinkIpfs } from 'shared/components/link-ipfs';

export { useLocalNavigate } from './use-local-navigate';

// TODO: support hash in IPFS mode
// LinkIpfs does not support hash, because IPFS routing uses hashes like this: /#/path
// Ideally, LocalLink must be compatible with href as object

type LocalLinkProps = PropsWithChildren<
  LinkProps &
    Omit<AnchorHTMLAttributes<HTMLAnchorElement>, keyof LinkProps> & {
      // page params, merged over those of the href
      query?: Record<string, string>;
    }
>;

// forwards its ref to the <a>, as link adapters (lido-app-ui) require
export const LocalLink = forwardRef<HTMLAnchorElement, LocalLinkProps>(
  function LocalLink(props, ref) {
    const { href, query, ...restProps } = props;
    // a string href arrives whole from link adapters (lido-app-ui TextLink)
    const [path, hash] = typeof href === 'string' ? href.split('#') : [];
    const [pathname, search] = path?.split('?') ?? [];
    const extraQuery = useKeptQuery({
      ...Object.fromEntries(new URLSearchParams(search)),
      ...query,
    });

    if (typeof href === 'string') {
      if (config.ipfsMode) {
        return (
          <LinkIpfs
            {...restProps}
            ref={ref}
            href={hash === undefined ? pathname : `${pathname}#${hash}`}
            query={extraQuery}
          />
        );
      }

      return (
        <Link
          {...restProps}
          ref={ref}
          legacyBehavior={false}
          href={{ pathname, query: extraQuery, hash }}
        />
      );
    }

    throw new Error('Prop href as object is not compatible');
  },
);
