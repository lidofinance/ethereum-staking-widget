import { Fragment, type ReactNode } from 'react';
import {
  Card,
  InfoTooltip,
  Skeleton,
  Typography,
} from '@lidofinance/lido-app-ui';

import { ReactComponent as EthereumChainIcon } from 'assets/earn/allocation/chain/ethereum.svg';
import { FormatPrice } from 'shared/formatters/format-price';
import { FormatToken } from 'shared/formatters/format-token';

import {
  PositionCaption,
  PositionItem,
  PositionRequests,
  PositionText,
  TokenIconBox,
} from './styles';

export type LegacyPositionToken = {
  symbol: string;
  icon: ReactNode;
  amount?: bigint;
  decimals?: number;
  usdAmount?: number | null;
  isLoading?: boolean;
  // e.g. the "Claim" or "Go to upgrade" tag
  action?: ReactNode;
};

export type LegacyPositionGroup = {
  caption: string;
  tooltip?: ReactNode;
  tokens: LegacyPositionToken[];
};

const TokenRow = ({ token }: { token: LegacyPositionToken }) => (
  <PositionItem data-testid={`${token.symbol}-position`}>
    <TokenIconBox aria-hidden="true">
      {token.icon}
      <EthereumChainIcon />
    </TokenIconBox>
    <PositionText>
      {token.isLoading ? (
        <Skeleton variant="text" width="8em" />
      ) : (
        <>
          <Typography
            as="span"
            variant="body"
            weight="semibold"
            data-testid={`${token.symbol}-amount`}
          >
            <FormatToken
              trimEllipsis
              amount={token.amount}
              symbol={token.symbol}
              decimals={token.decimals}
            />
          </Typography>
          {token.usdAmount != null && (
            <Typography as="span" variant="description" color="secondary">
              <FormatPrice amount={token.usdAmount} />
            </Typography>
          )}
        </>
      )}
    </PositionText>
    {token.action}
  </PositionItem>
);

type LegacyVaultPositionProps = {
  groups: LegacyPositionGroup[];
  // pending and claimable requests of the current tab
  requests?: ReactNode;
};

// The vault shares, the rewards and the points of the user
export const LegacyVaultPosition = ({
  groups,
  requests,
}: LegacyVaultPositionProps) => (
  <Card padding={12} gap={4} align="stretch" data-testid="vault-position">
    {groups.map(({ caption, tooltip, tokens }) => (
      <Fragment key={caption}>
        <PositionCaption>
          <Typography as="h3" variant="caption" color="tertiary">
            {caption}
          </Typography>
          {tooltip && <InfoTooltip tone="tertiary" content={tooltip} />}
        </PositionCaption>
        {tokens.map((token) => (
          <TokenRow key={token.symbol} token={token} />
        ))}
      </Fragment>
    ))}
    {requests && <PositionRequests>{requests}</PositionRequests>}
  </Card>
);
