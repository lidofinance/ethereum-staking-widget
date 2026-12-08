import { TextLink, type TextLinkProps } from '@lidofinance/lido-app-ui';
import { useRouter } from 'next/router';

import { useInpageNavigation } from 'providers/inpage-navigation';
import { OnlyInfraRender } from './only-infra-render';

type LinkInpageAnchorProps = Pick<
  TextLinkProps,
  'variant' | 'size' | 'dataTestId'
> & {
  pagePath?: string;
  hash: string;
  children: React.ReactNode;
};

export const LinkInpageAnchor = ({
  pagePath,
  hash,
  children,
  size = 'inherit',
  ...linkProps
}: LinkInpageAnchorProps) => {
  const { navigateInpageAnchor } = useInpageNavigation();
  const router = useRouter();

  return (
    // IPFS is not compatible with in-page anchor links
    <OnlyInfraRender renderIPFS={children}>
      <TextLink
        {...linkProps}
        size={size}
        href={`${pagePath ?? ''}${hash}`}
        onClick={(e) => {
          // trigger smooth-scroll only if we are on the same page
          // or if the pagePath is not provided (then we assume that the link is always in-page)
          // the kept query keys must not break the path match
          const currentPath = router.asPath.split(/[?#]/)[0];
          if (!pagePath || currentPath === pagePath) {
            navigateInpageAnchor(e);
          }
        }}
      >
        {children}
      </TextLink>
    </OnlyInfraRender>
  );
};
