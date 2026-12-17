import { parseEventLogs, type Hash } from 'viem';
import { WithdrawalQueueAbi } from '@lidofinance/lido-ethereum-sdk/withdraw';
import { Body, Stack, TextLink } from '@lidofinance/lido-app-ui';
import { skipToken, useQuery } from '@tanstack/react-query';
import styled from 'styled-components';
import { useConfig } from 'wagmi';
import { z } from 'zod';

import { STRATEGY_IMMUTABLE } from 'modules/query';
import { standardFetcher } from 'utils/standardFetcher';
import { MATOMO_CLICK_EVENTS_TYPES } from 'consts/matomo';
import { trackMatomoEvent } from 'utils/track-matomo-event';
import { useAddToWallet } from 'shared/wallet';
import { stakingKeys } from 'features/staking/query-keys';

import { getClient } from '../../../../../utils';
import { getWithdrawalQueueAddress } from './reads';

import NFTExample from 'assets/nft-example.png';

// only `image` is rendered
const NFT_METADATA_SCHEMA = z.looseObject({ image: z.string() });

/** the request NFT a tx minted, its id and image; none for several requests */
const useRequestNft = (chainId: number, txHash?: Hash) => {
  const wagmiConfig = useConfig();
  return useQuery({
    queryKey: txHash
      ? stakingKeys.withdrawal.requestNft({ chainId, txHash })
      : stakingKeys.withdrawal.requestNft.all,
    ...STRATEGY_IMMUTABLE,
    queryFn: txHash
      ? async () => {
          const client = getClient(wagmiConfig, chainId);
          const receipt = await client.getTransactionReceipt({ hash: txHash });
          const [request, ...rest] = parseEventLogs({
            abi: WithdrawalQueueAbi,
            eventName: 'WithdrawalRequested',
            logs: receipt.logs,
          });
          if (!request || rest.length > 0) return null;
          const { requestId } = request.args;
          // the picture is optional: the NFT can be added without it
          const image = await client
            .readContract({
              address: getWithdrawalQueueAddress(chainId),
              abi: WithdrawalQueueAbi,
              functionName: 'tokenURI',
              args: [requestId],
            })
            .then((tokenURI) => standardFetcher<unknown>(tokenURI))
            .then((metadata) => NFT_METADATA_SCHEMA.parse(metadata).image)
            .catch(() => undefined);
          return { requestId, image };
        }
      : skipToken,
  });
};

const NftBanner = styled.div`
  display: flex;
  align-items: center;
  gap: var(--lido-app-ui-space-24);
  padding: var(--lido-app-ui-space-16);
  border-radius: var(--lido-app-ui-border-radius-md);
  background-color: var(--lido-app-ui-color-background-default);
`;

const NftImage = styled.img`
  flex: 0 0 auto;
  width: 76px;
  height: 76px;
  object-fit: cover;
  border-radius: var(--lido-app-ui-border-radius-sm);
`;

type RequestNftBannerProps = {
  chainId: number;
  /** the request tx; none (e.g. an AA batch without its hash) shows the example */
  txHash?: Hash;
};

/** the request is an NFT: adding it to the wallet tracks its status */
export const RequestNftBanner = ({
  chainId,
  txHash,
}: RequestNftBannerProps) => {
  const { data: nft } = useRequestNft(chainId, txHash);
  const { canAdd, isPending, addToWallet } = useAddToWallet();
  return (
    <NftBanner>
      <NftImage src={nft?.image ?? NFTExample} alt="" />
      <Stack gap={4} align="start">
        <Body as="span" color="secondary">
          Add NFT to your wallet to monitor the status of your request.
        </Body>
        {/* one request: its NFT id is known */}
        {canAdd && nft && (
          <TextLink
            disabled={isPending}
            onClick={() => {
              trackMatomoEvent(
                MATOMO_CLICK_EVENTS_TYPES.withdrawalAddNftSuccessTemplate,
              );
              void addToWallet({
                type: 'ERC721',
                address: getWithdrawalQueueAddress(chainId),
                tokenId: nft.requestId,
                name: 'the withdrawal NFT',
              });
            }}
          >
            Add NFT
          </TextLink>
        )}
      </Stack>
    </NftBanner>
  );
};
