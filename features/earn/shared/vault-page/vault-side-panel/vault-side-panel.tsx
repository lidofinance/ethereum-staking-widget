import type { ReactNode } from 'react';
import { SegmentedControl, Typography } from '@lidofinance/lido-app-ui';

import type { MATOMO_EVENT_TYPE } from 'consts/matomo';
import { useDappStatus } from 'modules/web3';
import { useLocalNavigate } from 'shared/components/local-link';
import { trackMatomoEvent } from 'utils/track-matomo-event';

import { ACTION_ITEMS, GLOWS } from './consts';
import {
  GlowWrapper,
  PanelBody,
  PanelCard,
  PanelContent,
  Stack,
} from './styles';
import type { VaultAction, VaultPositionSummary } from './types';
import { VaultPositionBox } from './vault-position-box';

type ActionSwitchProps = {
  action: VaultAction;
  routes: Record<VaultAction, string>;
  matomo?: Partial<Record<VaultAction, MATOMO_EVENT_TYPE>>;
  title?: never;
};

// legacy vaults allow only one action, so a title replaces the switch
type TitleProps = {
  title: ReactNode;
  action?: never;
  routes?: never;
  matomo?: never;
};

type VaultSidePanelProps = (ActionSwitchProps | TitleProps) & {
  // the glow behind the panel; legacy vaults have none
  variant?: keyof typeof GLOWS;
  // legacy vaults show the position in a separate card
  position?: VaultPositionSummary;
  apx?: number | null;
  isApxLoading?: boolean;
  // shown above the action switch, e.g. the geo notice
  notice?: ReactNode;
  // separate cards above the panel, e.g. the token upgrade
  before?: ReactNode;
  // pending and claimable requests, shown in the position card
  requests?: ReactNode;
  children: ReactNode;
};

export const VaultSidePanel = ({
  variant,
  action,
  routes,
  matomo,
  title,
  position,
  apx,
  isApxLoading,
  notice,
  before,
  requests,
  children,
}: VaultSidePanelProps) => {
  const { isWalletConnected } = useDappStatus();
  const navigate = useLocalNavigate();
  const Glow = variant && GLOWS[variant];

  const handleActionChange = (value: string) => {
    const nextAction = value as VaultAction;
    if (!routes || nextAction === action) return;
    const event = matomo?.[nextAction];
    if (event) trackMatomoEvent(event);
    void navigate(routes[nextAction], { scroll: false });
  };

  return (
    <Stack>
      {before}
      <PanelCard padding={0} gap={0} data-testid="vault-side-panel">
        {Glow && (
          <GlowWrapper aria-hidden="true">
            <Glow />
          </GlowWrapper>
        )}
        <PanelContent>
          {notice}
          {routes ? (
            <SegmentedControl
              items={ACTION_ITEMS}
              value={action}
              onChange={handleActionChange}
              aria-label="Vault action"
              dataTestId={{ root: 'switcher' }}
            />
          ) : (
            <Typography
              as="h2"
              variant="h3"
              data-testid="vault-side-panel-title"
            >
              {title}
            </Typography>
          )}
          <PanelBody>
            {isWalletConnected && position && (
              <VaultPositionBox
                position={position}
                apx={apx}
                isApxLoading={isApxLoading}
                requests={requests}
              />
            )}
            {children}
          </PanelBody>
        </PanelContent>
      </PanelCard>
    </Stack>
  );
};
