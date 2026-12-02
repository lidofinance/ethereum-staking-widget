import { Body, Stack, TextLink } from '@lidofinance/lido-app-ui';

import { LINK_ADD_NFT_GUIDE } from 'consts/external-links';
import { MATOMO_CLICK_EVENTS_TYPES } from 'consts/matomo';

import type { FaqEntry } from '../types';

export const LIDO_NFT: FaqEntry = {
  id: 'lido-nft',
  title: 'What is Lido NFT?',
  content: (
    <Body>
      Each withdrawal request is represented by an NFT: the NFT is automatically
      minted for you when you send a request. You will need to add it to your
      wallet to be able to monitor the request status. When the request is ready
      for the claim, the NFT will change it&apos;s appearance.
    </Body>
  ),
};

export const ADD_NFT: FaqEntry = {
  id: 'add-nft',
  title: 'How do I add the Lido NFT to my wallet?',
  content: (
    <Stack gap={12}>
      <Body>
        Different wallets have specific functionality for adding and working
        with NFT. Most often, you need to find the specific NFT Address and
        Token ID. These parameters you can find on Etherscan. Visit Etherscan,
        add your wallet, and locate the NFT transaction. Once located, open the
        NFT transaction, and you will see the Address and Token ID.
      </Body>
      <Body>
        If you are a MetaMask user, use{' '}
        <TextLink
          size="inherit"
          href={LINK_ADD_NFT_GUIDE}
          data-matomo={MATOMO_CLICK_EVENTS_TYPES.withdrawalNFTGuideFAQ}
        >
          this guide
        </TextLink>
        .
      </Body>
    </Stack>
  ),
};

export const NFT_NOT_UPDATED: FaqEntry = {
  id: 'nft-not-updated',
  title:
    "What could be the reason why my NFT's view did not update even though my request was ready to be claimed?",
  content: (
    <Body>
      Maybe your wallet doesn’t support the automatic changing of the NFT view.
      To renew the NFT, you can import the Address and Token ID of your NFT, and
      it could change it&apos;s appearance to a new “Ready to claim” one.
    </Body>
  ),
};
