import styled, { css } from 'styled-components';
import {
  Body,
  Description,
  Divider,
  IconLink,
  Stack,
  TextLink,
} from '@lidofinance/lido-app-ui';

import {
  DISCORD_URL,
  LIDO_LINKS,
  TELEGRAM_URL,
  X_URL,
} from 'consts/external-links';

import DiscordIcon from 'assets/icons/social/discord.svg?react';
import TelegramIcon from 'assets/icons/social/telegram.svg?react';
import XIcon from 'assets/icons/social/x.svg?react';

const SOCIAL_LINKS = [
  { label: 'X', testId: 'xLink', href: X_URL, Icon: XIcon },
  {
    label: 'Telegram',
    testId: 'telegramLink',
    href: TELEGRAM_URL,
    Icon: TelegramIcon,
  },
  {
    label: 'Discord',
    testId: 'discordLink',
    href: DISCORD_URL,
    Icon: DiscordIcon,
  },
];

// the design's menu row: no lido-app-ui item renders a link
const menuRowCss = css`
  display: flex;
  align-items: center;
  gap: var(--lido-app-ui-space-4);
  padding: var(--lido-app-ui-space-4) var(--lido-app-ui-space-12)
    var(--lido-app-ui-space-4) var(--lido-app-ui-space-8);
  border-radius: 12px;
`;

const MenuRow = styled.div`
  ${menuRowCss}
`;

// the X mark takes the text colour, so it shows in both themes
const SocialLink = styled(TextLink)`
  && {
    color: var(--lido-app-ui-color-text-default);
  }
`;

const LinkRow = styled(TextLink)`
  ${menuRowCss}

  &:hover {
    background-color: var(--lido-app-ui-color-background-transparent-hover);
  }
`;

type MoreLinksProps = {
  /** description-size text, for the mobile menu */
  small?: boolean;
};

/** Lido's other sites and socials */
export const MoreLinks = ({ small = false }: MoreLinksProps) => {
  const Text = small ? Description : Body;
  return (
    <Stack gap={12}>
      <Stack gap={4}>
        {LIDO_LINKS.map(({ label, testId, href }) => (
          <Text key={href}>
            <LinkRow
              variant="secondary"
              size="inherit"
              href={href}
              dataTestId={{ root: testId }}
            >
              {label}
              <IconLink width={14} height={14} aria-hidden />
            </LinkRow>
          </Text>
        ))}
      </Stack>
      <Divider />
      <MenuRow>
        <Stack direction="row" gap={8}>
          {SOCIAL_LINKS.map(({ label, testId, href, Icon }) => (
            <SocialLink
              key={href}
              href={href}
              aria-label={label}
              dataTestId={{ root: testId }}
            >
              <Icon display="block" aria-hidden />
            </SocialLink>
          ))}
        </Stack>
      </MenuRow>
    </Stack>
  );
};
