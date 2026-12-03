import { LocalLink } from 'shared/components/local-link';

import { NavLink } from './styles';
import type { PageRoute } from './types';

type NavigationLinkProps = {
  route: PageRoute;
  isActive: boolean;
};
export const NavigationLink = ({ route, isActive }: NavigationLinkProps) => (
  <LocalLink href={route.path} aria-current={isActive ? 'page' : undefined}>
    <NavLink $active={isActive}>
      {route.icon}
      <span>{route.name}</span>
    </NavLink>
  </LocalLink>
);
