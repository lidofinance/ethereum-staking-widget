import { useQuery } from '@tanstack/react-query';
import { parseEventLogs, type Hash } from 'viem';
import { WithdrawalQueueAbi } from '@lidofinance/lido-ethereum-sdk/withdraw';
import { Body, Stack, TextLink } from '@lidofinance/lido-app-ui';
import styled from 'styled-components';
import { useConfig } from 'wagmi';
import { z } from 'zod';

import NFTExample from 'assets/nft-example.png';
import { config } from 'config';
import { STRATEGY_IMMUTABLE } from 'consts/react-query-strategies';
import { useIsMetamask } from 'modules/web3';
import { standardFetcher } from 'utils/standardFetcher';
import { MATOMO_CLICK_EVENTS_TYPES } from 'consts/matomo';
import { trackMatomoEvent } from 'utils/track-matomo-event';

import { getClient } from '../../../../../utils';

import { getWithdrawalQueueAddress } from './reads';

const LINK_ADD_NFT_GUIDE = `${config.helpOrigin}/en/articles/7858367-how-do-i-add-the-lido-nft-to-metamask`;

// only `image` is rendered
const NFT_METADATA_SCHEMA = z.looseObject({ image: z.string() });

/** the request NFT a tx minted; several requests show the example instead */
const useRequestNftImage = (chainId: number, txHash?: Hash) => {
  const wagmiConfig = useConfig();
  return useQuery({
    queryKey: ['staking', 'withdrawal-request-nft', chainId, txHash],
    enabled: !!txHash,
    ...STRATEGY_IMMUTABLE,
    queryFn: async () => {
      if (!txHash) return null;
      const client = getClient(wagmiConfig, chainId);
      const receipt = await client.getTransactionReceipt({ hash: txHash });
      const [request, ...rest] = parseEventLogs({
        abi: WithdrawalQueueAbi,
        eventName: 'WithdrawalRequested',
        logs: receipt.logs,
      });
      if (!request || rest.length > 0) return null;
      const tokenURI = await client.readContract({
        address: getWithdrawalQueueAddress(chainId),
        abi: WithdrawalQueueAbi,
        functionName: 'tokenURI',
        args: [request.args.requestId],
      });
      const metadata = await standardFetcher<unknown>(tokenURI);
      return NFT_METADATA_SCHEMA.parse(metadata).image;
    },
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
  const { data: image } = useRequestNftImage(chainId, txHash);
  // the guide is for MetaMask
  const isMetamask = useIsMetamask();
  return (
    <NftBanner>
      <NftImage src={image ?? NFTExample.src} alt="" />
      <Stack gap={4} align="start">
        <Body as="span" color="secondary">
          Add NFT to your wallet to monitor the status of your request.
        </Body>
        {isMetamask && (
          <TextLink
            href={LINK_ADD_NFT_GUIDE}
            onClick={() =>
              trackMatomoEvent(
                MATOMO_CLICK_EVENTS_TYPES.withdrawalGuideSuccessTemplate,
              )
            }
          >
            Add NFT
          </TextLink>
        )}
      </Stack>
    </NftBanner>
  );
};
