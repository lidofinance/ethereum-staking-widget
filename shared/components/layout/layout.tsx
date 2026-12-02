import { ReactNode, FC, PropsWithChildren } from 'react';
import { TestEnvBanner } from './test-env-banner';

import type { ContainerProps } from '@lidofinance/lido-ui';

import { config } from 'config';

import { IPFSInfoBox } from 'features/ipfs/ipfs-info-box';
import { AmountBanner } from 'shared/banners/amount-banners';
import { Header } from './header/header';
import { Footer } from './footer/footer';
import { Main } from './main/main';
import {
  LayoutTitleStyle,
  LayoutSubTitleStyle,
  IPFSInfoBoxOnlyMobileAndPortableWrapper,
  AmountBannerOnlyMobileWrapper,
} from './styles';
import { HolidaysDecorFooter } from '../holiday-decor';

type Props = {
  title?: ReactNode;
  subtitle?: ReactNode;
  containerSize?: ContainerProps['size'];
  stylesV2?: boolean;
  /** floating action between main and footer, e.g. the FAQ button */
  fab?: ReactNode;
};

export const Layout: FC<PropsWithChildren<Props>> = (props) => {
  const { title, subtitle, containerSize, stylesV2, fab } = props;
  const { children } = props;

  return (
    <>
      <TestEnvBanner />
      <Header />
      <Main size={containerSize}>
        {config.ipfsMode && (
          <IPFSInfoBoxOnlyMobileAndPortableWrapper>
            <IPFSInfoBox />
          </IPFSInfoBoxOnlyMobileAndPortableWrapper>
        )}
        <AmountBannerOnlyMobileWrapper>
          <AmountBanner isDismissible placement="connect_wallet" />
        </AmountBannerOnlyMobileWrapper>
        {title && <LayoutTitleStyle $v2={stylesV2}>{title}</LayoutTitleStyle>}
        {subtitle && <LayoutSubTitleStyle>{subtitle}</LayoutSubTitleStyle>}
        {children}
      </Main>
      {fab}
      <Footer />
      <HolidaysDecorFooter />
    </>
  );
};
