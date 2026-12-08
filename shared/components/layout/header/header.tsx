import { FC } from 'react';
import { LogoLido } from 'shared/components/logos/logos';

import { MobileNavigation, Navigation } from './components/navigation';
import { HeaderActions } from './components/header-actions';

import { HeaderStyled } from './styles';

export const Header: FC = () => (
  <>
    <HeaderStyled size="full" forwardedAs="header">
      <LogoLido />
      <Navigation />
      <HeaderActions />
    </HeaderStyled>
    <MobileNavigation />
  </>
);
