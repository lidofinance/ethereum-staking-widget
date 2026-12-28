import { Typography } from '@lidofinance/lido-app-ui';

import { TokenChainIcon } from 'shared/components/token-chain-icon';
import { getTokenSymbol } from 'utils/get-token-symbol';

import { SingleToken } from './styles';

import type { ReactNode } from 'react';
import type { TokenOnChain } from 'utils/token-on-chain';

type TokenChipContentProps = {
  value: TokenOnChain;
  /** the token symbol when omitted */
  label?: ReactNode;
};

export const TokenChipContent = ({ value, label }: TokenChipContentProps) => {
  const tokenLabel = getTokenSymbol(value.token);
  return (
    <>
      <TokenChainIcon token={tokenLabel} chainId={value.chainId} size={24} />
      <Typography as="span" variant="bodyLarge" weight="semibold">
        {label ?? tokenLabel}
      </Typography>
    </>
  );
};

type TokenChipProps = TokenChipContentProps & {
  'data-testid'?: string;
};

/** the token pickers' chip when there is nothing to pick */
export const TokenChip = ({
  'data-testid': testId,
  ...props
}: TokenChipProps) => (
  <SingleToken data-testid={testId}>
    <TokenChipContent {...props} />
  </SingleToken>
);
