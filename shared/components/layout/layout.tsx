import { ReactNode, FC, PropsWithChildren } from 'react';

import { config } from 'config';
import { IPFSInfoBox } from 'features/ipfs/ipfs-info-box';
import {
  FloatingActionsProvider,
  FloatingActionsSlot,
} from 'shared/floating-actions';

import { TestEnvBanner } from './test-env-banner';
import { Header } from './header/header';
import { Footer } from './footer/footer';
import { Main } from './main/main';
import {
  LayoutTitleStyle,
  LayoutSubTitleStyle,
  IPFSInfoBoxOnlyMobileAndPortableWrapper,
} from './styles';

import type { ContainerProps } from '@lidofinance/lido-ui';

type Props = {
  title?: ReactNode;
  subtitle?: ReactNode;
  containerSize?: ContainerProps['size'];
};

export const Layout: FC<PropsWithChildren<Props>> = (props) => {
  const { title, subtitle, containerSize } = props;
  const { children } = props;
  return (
    <FloatingActionsProvider>
      <TestEnvBanner />
      <Header />
      <Main size={containerSize}>
        {config.ipfsMode && (
          <IPFSInfoBoxOnlyMobileAndPortableWrapper>
            <IPFSInfoBox />
          </IPFSInfoBoxOnlyMobileAndPortableWrapper>
        )}
        {title && <LayoutTitleStyle>{title}</LayoutTitleStyle>}
        {subtitle && <LayoutSubTitleStyle>{subtitle}</LayoutSubTitleStyle>}
        {children}
      </Main>
      <FloatingActionsSlot />
      <Footer />
    </FloatingActionsProvider>
  );
};
