import { MATOMO_CATEGORY } from './matomo-categories';
import { defineMatomoEvents, toMatomoEventKeys } from './matomo-event-keys';

export const MATOMO_CLICK_EVENTS = defineMatomoEvents({
  // Global
  connectWallet: [
    MATOMO_CATEGORY.stakingConnectWallet,
    'Select wallet to connect in the list of wallets',
    'eth_widget_selecting_wallet_to_connect',
  ],
  disconnectWalletManually: [
    MATOMO_CATEGORY.staking,
    'Disconnect wallet manually',
    'eth_widget_disconnect_wallet',
  ],
  clickShowMoreWallets: [
    MATOMO_CATEGORY.staking,
    'Push "More wallets" on wallet modal',
    'eth_widget_more_wallets',
  ],
  clickShowLessWallets: [
    MATOMO_CATEGORY.staking,
    'Push "Less wallets" on wallet modal',
    'eth_widget_less_wallets',
  ],
  clickBalancerPool: [
    MATOMO_CATEGORY.staking,
    'Push «Explore» in Balancer section on Transaction success banner',
    'eth_widget_banner_balancer_explore',
  ],
  clickExploreDeFi: [
    MATOMO_CATEGORY.staking,
    'Push «Explore more DeFi options» on Transaction success banner',
    'eth_widget_banner_defi_explore',
  ],
  // / page
  openOceanDiscount: [
    MATOMO_CATEGORY.staking,
    'Push "Get discount" on OpenOcean banner on widget',
    'eth_widget_openocean_discount',
  ],
  oneInchDiscount: [
    MATOMO_CATEGORY.staking,
    'Push "Get discount" on 1inch banner on widget',
    'eth_widget_oneinch_discount',
  ],
  viewEtherscanOnStakePage: [
    MATOMO_CATEGORY.staking,
    'Push «View on Etherscan» on the right side of Lido Statistics',
    'eth_widget_etherscan_stakePage',
  ],
  lidoOnLidoMultichainOpportunities: [
    MATOMO_CATEGORY.staking,
    'Push "Lido on L2 opportunities" ', // L2 naiming for analytics history consistency
    'eth_widget_lido_on_l2_opportunities', // L2 naiming for analytics history consistency
  ],
  vaultsBannerLearnMore: [
    MATOMO_CATEGORY.staking,
    'Click on "Learn more" on Vaults banner',
    'eth_widget_learn_more_vaults_banner',
  ],
  obolBannerProceed: [
    MATOMO_CATEGORY.staking,
    'Push "Proceed" Obol SSV',
    'eth_widget_proceed_obol_ssv',
  ],
  obolBannerDVVLink: [
    MATOMO_CATEGORY.staking,
    'Push "the DVV Vault" link on Obol SSV banner',
    'eth_widget_the_dvv_vault_link_obol_ssv',
  ],
  startEarning: [
    MATOMO_CATEGORY.stakingAfterStakeCta,
    'Click on the staking follow-up banner',
    'eth_widget_start_earning',
  ],
  vaultsBanner: [
    MATOMO_CATEGORY.staking,
    'Click on vault banner',
    'eth_widget_vaults_banner',
  ],
  // FAQ
  faqSafeWorkWithLidoAudits: [
    MATOMO_CATEGORY.staking,
    'Push «here» in FAQ Is it safe to work with Lido',
    'eth_widget_faq_safeWorkWithLido_here',
  ],
  faqLidoEthAprEthLandingPage: [
    MATOMO_CATEGORY.staking,
    'Push «Ethereum landing page» in FAQ What is Lido staking APR for Ethereum? on stake widget',
    'eth_widget_faq_lidoEthApr_ethereumLandingPage',
  ],
  faqLidoEthAprDocs: [
    MATOMO_CATEGORY.staking,
    'Push «Docs» in FAQ What is Lido staking APR for Ethereum? on stake widget',
    'eth_widget_faq_lidoEthApr_docs',
  ],
  faqHowCanIGetStEthWidget: [
    MATOMO_CATEGORY.staking,
    'Push «Lido Ethereum staking widget» in FAQ How can I get stETH? on stake widget',
    'eth_widget_faq_howCanIGetStEth_lidoEthereumStakingWidget',
  ],
  faqHowCanIGetStEthIntegrations: [
    MATOMO_CATEGORY.staking,
    'Push «DEX Lido integrations» in FAQ How can I get stETH? on stake widget',
    'eth_widget_faq_howCanIGetStEth_dexLidoIntegrations',
  ],
  faqHowCanIGetStEthLedger: [
    MATOMO_CATEGORY.staking,
    'Push «Ledger Ethereum wallet» in FAQ How can I get stETH? on stake widget',
    'eth_widget_faq_howCanIGetStEth_ledgerEthereumWallet',
  ],
  faqHowCanIUseSteth: [
    MATOMO_CATEGORY.staking,
    'Push «more» in FAQ How can I use stETH? on stake widget',
    'eth_widget_faq_howCanIUseSteth_more',
  ],
  faqWhereCanICoverIdleFinance: [
    MATOMO_CATEGORY.staking,
    'Push «Idle Finance» in FAQ Where can I cover my stETH? on stake widget',
    'eth_widget_faq_wherecanicover_idlefinance',
  ],
  faqWhereCanICoverNexusMutual: [
    MATOMO_CATEGORY.staking,
    'Push «Nexus Mutual» in FAQ Where can I cover my stETH? on stake widget',
    'eth_widget_faq_wherecanicover_nexusmutual',
  ],
  faqWhereCanICoverRibbonFinance: [
    MATOMO_CATEGORY.staking,
    'Push «Ribbon Finance» in FAQ Where can I cover my stETH? on stake widget',
    'eth_widget_faq_wherecanicover_ribbonfinance',
  ],
  faqWhereCanICoverChainproof: [
    MATOMO_CATEGORY.staking,
    'Push «Chainproof» in FAQ Where can I cover my stETH? on stake widget',
    'eth_widget_faq_wherecanicover_сhainproof',
  ],
  faqRisksOfStakingReports: [
    MATOMO_CATEGORY.staking,
    'Push "here" in FAQ  What are the risks of staking with Lido? on stake widget',
    'eth_widget_faq_risksofstaking_reports',
  ],
  faqRisksOfStakingImmunefiBugBounty: [
    MATOMO_CATEGORY.staking,
    'Push "Immunefi bug bounty program" in FAQ  What are the risks of staking with Lido? on stake widget',
    'eth_widget_faq_risksofstaking_immunefibugbounty',
  ],
  faqHowCanIUnstakeStEthWithdrawals: [
    MATOMO_CATEGORY.staking,
    'Push «Withdrawals Request and Claim tabs» in FAQ How can I unstake stETH? on stake widget',
    'eth_widget_faq_howCanIUnstakeStEth_withdrawalsRequestAndClaimTabs',
  ],
  faqHowCanIUnstakeStEthIntegrations: [
    MATOMO_CATEGORY.staking,
    'Push «DEX Lido integrations» in FAQ How can I unstake stETH? on stake widget',
    'eth_widget_faq_howCanIUnstakeStEth_dexLidoIntegrations',
  ],
  faqHowCanIUnstakeStEthL2Integrations: [
    MATOMO_CATEGORY.staking,
    'Push «DEX Lido integrations» in FAQ How can I unstake stETH? on supported L2s on stake widget',
    'eth_widget_faq_howCanIUnstakeStEth_l2DexLidoIntegrations',
  ],
  faqHowCanIGetWstethWrapLink: [
    MATOMO_CATEGORY.staking,
    'Push «Wrap & Unwrap staking widget» in FAQ How can I get wstETH',
    'eth_widget_faq_howgetwsteth_wrap',
  ],
  faqHowCanIGetWstethIntegrationsLink: [
    MATOMO_CATEGORY.staking,
    'Push «DEX Lido integrations» in FAQ How can I get wstETH',
    'eth_widget_faq_howgetwsteth_dexLidoIntegrations',
  ],
  faqHowCanIGetWstethOnOptimismWrapLink: [
    MATOMO_CATEGORY.staking,
    'Push «Wrap & Unwrap staking widget» in FAQ How can I get wstETH (Optimism)',
    'eth_widget_faq_howgetwsteth_wrap_optimism',
  ],
  faqHowCanIGetWstethOnUnichainWrapLink: [
    MATOMO_CATEGORY.staking,
    'Push «Wrap & Unwrap staking widget» in FAQ How can I get wstETH (Unichain)',
    'eth_widget_faq_howgetwsteth_wrap_unichain',
  ],
  faqHowCanIGetWstethOnOptimismBridgeYourWstETHFromEthereumToOptimism: [
    MATOMO_CATEGORY.staking,
    'Push «bridge your wstETH from Ethereum to Optimism» in How can I get wstETH on Optimism?',
    'eth_widget_faq_howCanIGetWstethOnOptimism_bridgeYourWstETHFromEthereumToOptimism',
  ],
  faqHowCanIGetWstethOnUnichainBridgeYourWstETHFromEthereumToUnichain: [
    MATOMO_CATEGORY.staking,
    'Push «bridge your wstETH from Ethereum to Unichain in How can I get wstETH on Unichain?',
    'eth_widget_faq_howCanIGetWstethOnUnichain_bridgeYourWstETHFromEthereumToUnichain',
  ],
  faqHowCanIGetWstethOnOptimismIntegrations: [
    MATOMO_CATEGORY.staking,
    'Push «DEX Lido integrations» in FAQ How can I get wstETH (Optimism)',
    'eth_widget_faq_howgetwsteth_dexLidoIntegrations_optimism',
  ],
  faqHowCanIGetWstethOnUnichainIntegrations: [
    MATOMO_CATEGORY.staking,
    'Push «DEX Lido integrations» in FAQ How can I get wstETH (Unichain)',
    'eth_widget_faq_howgetwsteth_dexLidoIntegrations_unichain',
  ],
  faqHowDoIUnwrapWstethUnwrapLink: [
    MATOMO_CATEGORY.staking,
    'Push «stake.lido.fi/wrap/unwrap» How do I unwrap wstETH back to stETH?',
    'eth_widget_faq_howunwrapwsteth_unwrap',
  ],
  faqHowCanIUseWstethLidoMultichain: [
    MATOMO_CATEGORY.staking,
    'Push «L2» How can I use wstETH?', // L2 naiming for analytics history consistency
    'eth_widget_faq_howCanIUseWstETH_l2', // L2 naiming for analytics history consistency
  ],
  faqHowCanIUseWstethOnOptimismDefiProtocols: [
    MATOMO_CATEGORY.staking,
    'Push «L2» How can I use wstETH? (Optimism)',
    'eth_widget_faq_howCanIUseWstETH_l2_optimism',
  ],
  faqHowCanIUseWstethOnUnichainDefiProtocols: [
    MATOMO_CATEGORY.staking,
    'Push «L2» How can I use wstETH? (Unichain)',
    'eth_widget_faq_howCanIUseWstETH_l2_unichain',
  ],
  faqHowCanIUseWstethDefiProtocols: [
    MATOMO_CATEGORY.staking,
    'Push «DeFi protocols» How can I use wstETH?',
    'eth_widget_faq_howCanIUseWstETH_defiProtocols',
  ],
  faqDoINeedToUnwrapMyWstethWithdrawalsTabs: [
    MATOMO_CATEGORY.staking,
    'Push «Withdrawals Request and Claim tabs» Do I need to unwrap my wstETH before requesting withdrawals?',
    'eth_widget_faq_doINeedToUnwrapMyWsteth_withdrawalsRequestAndClaimTabs',
  ],
  faqHowCouldIUnwrapWstETHBackToStETHOnOptimismUnwrapLink: [
    MATOMO_CATEGORY.staking,
    'Push «Wrap & Unwrap staking widget» How could I unwrap wstETH back to stETH on Optimism?',
    'eth_widget_faq_howCouldIUnwrapWstETHBackToStETHOnOptimismUnwrapLink',
  ],
  faqHowCouldIUnwrapWstETHBackToStETHOnUnichainUnwrapLink: [
    MATOMO_CATEGORY.staking,
    'Push «Wrap & Unwrap staking widget» How could I unwrap wstETH back to stETH on Unichain?',
    'eth_widget_faq_howCouldIUnwrapWstETHBackToStETHOnUnichainUnwrapLink',
  ],
  faqWhatHappensIfIWantToUnstakeETHOnEthereumCanIDoThatFromOptimismBridgeYourWstETHOrStETHBack:
    [
      MATOMO_CATEGORY.staking,
      'Push «bridge your wstETH or stETH back» What happens if I want to unstake ETH on Ethereum? Can I do that from Optimism?',
      'eth_widget_faq_WhatHappensIfIWantToUnstakeETHOnEthereumCanIDoThatFromOptimismBridgeYourWstETHOrStETHBack',
    ],
  faqWhatHappensIfIWantToUnstakeETHOnEthereumCanIDoThatFromUnichainBridgeYourWstETHOrStETHBack:
    [
      MATOMO_CATEGORY.staking,
      'Push «bridge your wstETH or stETH back» What happens if I want to unstake ETH on Ethereum? Can I do that from Unichain?',
      'eth_widget_faq_WhatHappensIfIWantToUnstakeETHOnEthereumCanIDoThatFromUnichainBridgeYourWstETHOrStETHBack',
    ],
  faqWhatHappensIfIWantToUnstakeETHOnEthereumCanIDoThatFromOptimismWithdrawalsRequestAndClaim:
    [
      MATOMO_CATEGORY.staking,
      'Push «Withdrawals Request and Claim» What happens if I want to unstake ETH on Ethereum? Can I do that from Optimism?',
      'eth_widget_faq_WhatHappensIfIWantToUnstakeETHOnEthereumCanIDoThatFromOptimismWithdrawalsRequestAndClaim',
    ],
  faqWhatHappensIfIWantToUnstakeETHOnEthereumCanIDoThatFromUnichainWithdrawalsRequestAndClaim:
    [
      MATOMO_CATEGORY.staking,
      'Push «Withdrawals Request and Claim» What happens if I want to unstake ETH on Ethereum? Can I do that from Unichain?',
      'eth_widget_faq_WhatHappensIfIWantToUnstakeETHOnEthereumCanIDoThatFromUnichainWithdrawalsRequestAndClaim',
    ],
  faqHowDoesDirectStakingWork: [
    MATOMO_CATEGORY.staking,
    'Push "How does Direct Staking on L2 work?',
    'eth_widget_faq_howDirectStakingOnL2Works',
  ],
  // /stake page
  stakeTokenSelect: [
    MATOMO_CATEGORY.staking,
    'Select token to stake on stake page',
    'eth_widget_stake_select_token',
  ],
  // /wrap page
  wrapTokenSelectETH: [
    MATOMO_CATEGORY.staking,
    'Select ETH to wrap to wsteth on wrap page',
    'eth_widget_wrap_select_token_eth',
  ],
  wrapTokenSelectSTETH: [
    MATOMO_CATEGORY.staking,
    'Select STETH to wrap to wsteth on wrap page',
    'eth_widget_wrap_select_token_steth',
  ],

  // /withdrawal page
  withdrawalUseLido: [
    MATOMO_CATEGORY.withdrawals,
    'Click on «Use Lido» on Request tab',
    'eth_withdrawals_request_use_lido',
  ],
  withdrawalUseAggregators: [
    MATOMO_CATEGORY.withdrawals,
    'Click on «Use aggregators» on Request tab',
    'eth_withdrawals_request_use_aggregators',
  ],
  withdrawalMaxInput: [
    MATOMO_CATEGORY.withdrawals,
    'Click on "Max" in input on Request tab',
    'eth_withdrawals_request_max_input',
  ],
  withdrawalOtherFactorsTooltipMode: [
    MATOMO_CATEGORY.withdrawals,
    'Push «other factors in tooltip near Withdrawals mode on Request tab',
    'eth_withdrawals_request_other_reasons_tooltip_mode',
  ],
  withdrawalFAQtooltipEthAmount: [
    MATOMO_CATEGORY.withdrawals,
    'Push «FAQ» in tooltip near ETH amount on Request tab',
    'eth_withdrawals_request_FAQ_tooltip_eth_amount',
  ],
  withdrawalGoTo1inch: [
    MATOMO_CATEGORY.stakingWithdrawAggregators,
    'Click on «Go to 1inch» in aggregators list on Request tab',
    'eth_withdrawals_request_go_to_1inch',
  ],
  withdrawalGoToBebop: [
    MATOMO_CATEGORY.stakingWithdrawAggregators,
    'Click on «Go to Bebop» in aggregators list on Request tab',
    'eth_withdrawals_request_go_to_Bebop',
  ],
  withdrawalGoToCowSwap: [
    MATOMO_CATEGORY.stakingWithdrawAggregators,
    'Click on «Go to CowSwap» in aggregators list on Request tab',
    'eth_withdrawals_request_go_to_CowSwap',
  ],
  withdrawalGoToParaswap: [
    MATOMO_CATEGORY.stakingWithdrawAggregators,
    'Click on «Go to Paraswap» in aggregators list on Request tab',
    'eth_withdrawals_request_go_to_Paraswap',
  ],
  withdrawalGoToOpenOcean: [
    MATOMO_CATEGORY.stakingWithdrawAggregators,
    'Click on «Go to OpenOcean in aggregators list on Request tab',
    'eth_withdrawals_request_go_to_OpenOcean',
  ],
  withdrawalEtherscanSuccessTemplate: [
    MATOMO_CATEGORY.withdrawals,
    'Click on "Etherscan" on success template after withdrawal request',
    'eth_withdrawals_request_etherscan_success_template',
  ],
  withdrawalGuideSuccessTemplate: [
    MATOMO_CATEGORY.withdrawals,
    'Click on "This guide will help you to do this" on success template after withdrawal request',
    'eth_withdrawals_request_guide_success_template',
  ],

  // /withdrawal?tab=claim page
  claimViewOnEtherscanSuccessTemplate: [
    MATOMO_CATEGORY.withdrawals,
    'Click on "View on Etherscan" on success template after claim',
    'eth_withdrawals_claim_view_on_etherscan_success_template',
  ],

  // /withdrawal and /withdrawal?tab=claim shared events
  withdrawalWhatAreStakingPenaltiesFAQ: [
    MATOMO_CATEGORY.withdrawals,
    'Push on "What Are Staking/Validator Penalties" in FAQ',
    'eth_withdrawals_what_are_staking_penalties_FAQ',
  ],
  withdrawalNFTGuideFAQ: [
    MATOMO_CATEGORY.withdrawals,
    'Push on "How do I add the Lido NFT to my wallet" guide link in FAQ',
    'eth_withdrawals_how_to_add_nft_guide_FAQ',
  ],

  // /rewards page
  rewardsExportCSV: [
    MATOMO_CATEGORY.rewards,
    'Click on "Export CSV"',
    'eth_rewards_export_csv',
  ],
  rewardsHistoricalStethPriceCheck: [
    MATOMO_CATEGORY.rewards,
    'Click check on "Historical stETH price" in check-box',
    'eth_historical_stETH_price_check_box_check',
  ],
  rewardsHistoricalStethPriceUncheck: [
    MATOMO_CATEGORY.rewards,
    'Click uncheck on "Historical stETH price" in check-box',
    'eth_historical_stETH_price_check_box_uncheck',
  ],
  rewardsIncludeTransfersCheck: [
    MATOMO_CATEGORY.rewards,
    'Click check on "Include transfers" in check-box',
    'eth_include_transfers_check_box_check',
  ],
  rewardsIncludeTransfersUncheck: [
    MATOMO_CATEGORY.rewards,
    'Click uncheck on "Include transfers" in check-box',
    'eth_include_transfers_check_box_uncheck',
  ],
  rewardsHistoricalCurrencyUSD: [
    MATOMO_CATEGORY.rewards,
    'Click on "USD" in currency choice',
    'eth_historical_usd_currency_choice',
  ],
  rewardsHistoricalCurrencyEUR: [
    MATOMO_CATEGORY.rewards,
    'Click on "EUR" in currency choice',
    'eth_historical_eur_currency_choice',
  ],
  rewardsHistoricalCurrencyGBP: [
    MATOMO_CATEGORY.rewards,
    'Click on "GBP" in currency choice',
    'eth_historical_gbp_currency_choice',
  ],
});

/** typed keys of `MATOMO_CLICK_EVENTS` */
export const MATOMO_CLICK_EVENTS_TYPES = toMatomoEventKeys(MATOMO_CLICK_EVENTS);
export type MATOMO_CLICK_EVENTS_TYPES = keyof typeof MATOMO_CLICK_EVENTS;
