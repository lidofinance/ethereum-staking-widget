import { useState } from 'react';
import {
  Header as LidoAppHeader,
  Hidden,
  IconBurger,
  IconButton,
  Logo,
  Sidebar,
} from '@lidofinance/lido-app-ui';

import { HOME_PATH } from 'consts/urls';

import { HeaderActions } from './header-actions';
import { MoreLinks } from './more-links';
import { Navigation, NavigationItems } from './navigation/navigation';

// the page shows through, blurred, as it scrolls under the sticky header
const TRANSLUCENT_STYLE = {
  background:
    'color-mix(in srgb, var(--lido-app-ui-color-background-page) 70%, transparent)',
  backdropFilter: 'blur(12px) saturate(180%)',
  WebkitBackdropFilter: 'blur(12px) saturate(180%)',
};

export const Header = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  return (
    <>
      <LidoAppHeader
        sticky
        actions={<HeaderActions />}
        style={TRANSLUCENT_STYLE}
      >
        <Hidden above="lg">
          <IconButton
            variant="ghost"
            icon={<IconBurger />}
            aria-label="Menu"
            aria-expanded={isMenuOpen}
            onClick={() => setIsMenuOpen(true)}
            dataTestId={{ root: 'menuBtn' }}
          />
        </Hidden>
        <Logo href={HOME_PATH} dataTestId={{ root: 'headerLogo' }} />
        {/* last: the only header child that shrinks */}
        <Hidden below="lg">
          <Navigation />
        </Hidden>
      </LidoAppHeader>
      {/* the menu drawer at lg and below; above it the header carries the links */}
      <Hidden above="lg" as="div">
        <Sidebar
          open={isMenuOpen}
          onClose={() => setIsMenuOpen(false)}
          logo={<Logo href={HOME_PATH} dataTestId={{ root: 'sidebarLogo' }} />}
          footer={<MoreLinks small />}
          labels={{ nav: 'Main' }}
          data-testid="mobileMenu"
        >
          <NavigationItems />
        </Sidebar>
      </Hidden>
    </>
  );
};
