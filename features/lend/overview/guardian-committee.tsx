import {
  DataListRow,
  IconArrowNarrowUpRight,
  Skeleton,
  Stack,
  TextLink,
} from '@lidofinance/lido-app-ui';

import { useLendBanCounts, useLendReviewedBlock } from 'modules/lend';
import { getEtherscanBlockLink } from 'utils/etherscan';

import { LEND_DATA_UNAVAILABLE } from '../utils/format';
import { RiskGroup } from './risk-group';

import type { LendMarketId } from '../routing/pages';

type GuardianCommitteeProps = { marketId: LendMarketId; chainId: number };

/** what the guardians of the market reviewed and whom they banned */
export const GuardianCommittee = ({
  marketId,
  chainId,
}: GuardianCommitteeProps) => {
  const reviewedBlock = useLendReviewedBlock(marketId);
  const banCounts = useLendBanCounts(marketId);

  const renderReviewedBlock = () => {
    const { data: blockNumber, isError } = reviewedBlock;
    if (blockNumber === undefined && !isError) return <Skeleton width={80} />;
    // null before the first review
    if (blockNumber === undefined || blockNumber === null) {
      return LEND_DATA_UNAVAILABLE;
    }
    return (
      <Stack as="span" direction="row" inline align="center" gap={8}>
        #{blockNumber.toString()}
        <TextLink
          href={getEtherscanBlockLink(chainId, blockNumber)}
          variant="secondary"
          aria-label="View block on explorer"
          icon={<IconArrowNarrowUpRight />}
        />
      </Stack>
    );
  };

  const renderBanCount = (count: number | undefined) => {
    if (banCounts.isPending) return <Skeleton width={24} />;
    return count ?? LEND_DATA_UNAVAILABLE;
  };

  return (
    <RiskGroup title="Guardian Committee" dataTestId="lend-risks-guardian">
      <Stack gap={12}>
        <DataListRow
          label="Last block reviewed"
          value={renderReviewedBlock()}
        />
      </Stack>
      <Stack gap={12}>
        <DataListRow
          label="Accounts banned today"
          value={renderBanCount(banCounts.data?.today)}
        />
        <DataListRow
          label="Accounts banned last 7 days"
          value={renderBanCount(banCounts.data?.week)}
        />
      </Stack>
    </RiskGroup>
  );
};
