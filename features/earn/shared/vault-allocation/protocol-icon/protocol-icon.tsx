import { FC } from 'react';

import { getChainIcon } from 'shared/chain-icon';

import { Container, Badge, Content } from './styles';

type ProtocolIconProps = {
  mainIcon: React.ReactNode;
  badge: string;
};

export const ProtocolIcon: FC<ProtocolIconProps> = ({ mainIcon, badge }) => {
  const BadgeIcon = getChainIcon(badge);

  if (!mainIcon || !BadgeIcon) return null;

  return (
    <Container>
      <Content>{mainIcon}</Content>
      <Badge>
        <Content>
          <BadgeIcon />
        </Content>
      </Badge>
    </Container>
  );
};
