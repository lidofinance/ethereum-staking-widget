import { MATOMO_CATEGORY } from './matomo-categories';
import { defineMatomoEvents, toMatomoEventKeys } from './matomo-event-keys';

export const MATOMO_EARN_EVENTS = defineMatomoEvents({
  ggvDeposit: [
    MATOMO_CATEGORY.earn,
    'Click "Deposit" on Lido GGV on the list of vaults',
    'eth_earn_list_lido_ggv_deposit',
  ],
  ggvDepositTabClick: [
    MATOMO_CATEGORY.earn,
    'Click on Deposit tab on Lido GGV',
    'eth_earn_lido_ggv_deposit_tab',
  ],
  ggvSelectTokenEth: [
    MATOMO_CATEGORY.earn,
    'Select ETH to deposit on Lido GGV',
    'eth_earn_lido_ggv_select_token_eth',
  ],
  ggvSelectTokenWeth: [
    MATOMO_CATEGORY.earn,
    'Select WETH to deposit on Lido GGV',
    'eth_earn_lido_ggv_select_token_weth',
  ],
  ggvSelectTokenSteth: [
    MATOMO_CATEGORY.earn,
    'Select stETH to deposit on Lido GGV',
    'eth_earn_lido_ggv_select_token_steth',
  ],
  ggvSelectTokenWsteth: [
    MATOMO_CATEGORY.earn,
    'Select wstETH to deposit on Lido GGV',
    'eth_earn_lido_ggv_select_token_wsteth',
  ],
  ggvDepositInputMaxClick: [
    MATOMO_CATEGORY.earn,
    'Click on "Max" in input on Deposit tab on Lido GGV',
    'eth_earn_lido_ggv_deposit_max',
  ],
  ggvDepositStart: [
    MATOMO_CATEGORY.earn,
    'Initiating depositing transaction on Lido GGV',
    'eth_earn_lido_ggv_depositing_start',
  ],
  ggvDepositFinish: [
    MATOMO_CATEGORY.earn,
    'Successful finish depositing transaction on Lido GGV',
    'eth_earn_lido_ggv_depositing_finish',
  ],
  ggvWithdrawTabClick: [
    MATOMO_CATEGORY.earn,
    'Click on Withdrawal tab on Lido GGV',
    'eth_earn_lido_ggv_withdrawal_tab',
  ],
  ggvWithdrawInputMaxClick: [
    MATOMO_CATEGORY.earn,
    'Click on "Max" in input on Withdrawal tab on Lido GGV',
    'eth_earn_lido_ggv_withdrawal_max',
  ],
  ggvWithdrawStart: [
    MATOMO_CATEGORY.earn,
    'Initiating withdrawal transaction on Lido GGV',
    'eth_earn_lido_ggv_withdrawal_start',
  ],
  ggvWithdrawFinish: [
    MATOMO_CATEGORY.earn,
    'Successful finish withdrawal transaction on Lido GGV',
    'eth_earn_lido_ggv_withdrawal_finish',
  ],
  ggvWithdrawCancel: [
    MATOMO_CATEGORY.earn,
    'Click on "Cancel" withdrawal tab on Lido GGV',
    'eth_earn_lido_ggv_withdrawal_cancel',
  ],
  ggvBackToAllVaults: [
    MATOMO_CATEGORY.earn,
    'Click on "Back to all vaults" on Lido GGV',
    'eth_earn_lido_ggv_back_to_all_vaults',
  ],
  ggvGoToLidoEarnEth: [
    MATOMO_CATEGORY.earn,
    'Click on "Go to Lido Earn ETH" on Lido GGV',
    'eth_earn_lido_ggv_go_to_lido_earn_eth',
  ],
  dvvDeposit: [
    MATOMO_CATEGORY.earn,
    'Click "Deposit" on Lido DVV on the list of vaults',
    'eth_earn_list_lido_dvv_deposit',
  ],
  dvvDepositTabClick: [
    MATOMO_CATEGORY.earn,
    'Click on Deposit tab on Lido DVV',
    'eth_earn_lido_dvv_deposit_tab',
  ],
  dvvSelectTokenEth: [
    MATOMO_CATEGORY.earn,
    'Select ETH to deposit on Lido DVV',
    'eth_earn_lido_dvv_select_token_eth',
  ],
  dvvSelectTokenWeth: [
    MATOMO_CATEGORY.earn,
    'Select WETH to deposit on Lido DVV',
    'eth_earn_lido_dvv_select_token_weth',
  ],
  dvvDepositInputMaxClick: [
    MATOMO_CATEGORY.earn,
    'Click on "Max" in input on Deposit tab on Lido DVV',
    'eth_earn_lido_dvv_deposit_max',
  ],
  dvvDepositStart: [
    MATOMO_CATEGORY.earn,
    'Initiating depositing transaction on Lido DVV',
    'eth_earn_lido_dvv_depositing_start',
  ],
  dvvDepositFinish: [
    MATOMO_CATEGORY.earn,
    'Successful finish depositing transaction on Lido DVV',
    'eth_earn_lido_dvv_depositing_finish',
  ],
  dvvWithdrawTabClick: [
    MATOMO_CATEGORY.earn,
    'Click on Withdrawal tab on Lido DVV',
    'eth_earn_lido_dvv_withdrawal_tab',
  ],
  dvvWithdrawInputMaxClick: [
    MATOMO_CATEGORY.earn,
    'Click on "Max" in input on Withdrawal tab on Lido DVV',
    'eth_earn_lido_dvv_withdrawal_max',
  ],
  dvvWithdrawStart: [
    MATOMO_CATEGORY.earn,
    'Initiating withdrawal transaction on Lido DVV',
    'eth_earn_lido_dvv_withdrawal_start',
  ],
  dvvWithdrawFinish: [
    MATOMO_CATEGORY.earn,
    'Successful finish withdrawal transaction on Lido DVV',
    'eth_earn_lido_dvv_withdrawal_finish',
  ],
  dvvRewardsClaimSsv: [
    MATOMO_CATEGORY.earn,
    'Click on "Claim" on SSV rewards on Lido DVV',
    'eth_earn_lido_dvv_ssv_rewards_claim',
  ],
  dvvRewardsClaimObol: [
    MATOMO_CATEGORY.earn,
    'Click on "Claim" on Obol rewards on Lido DVV',
    'eth_earn_lido_dvv_obol_rewards_claim',
  ],
  dvvBackToAllVaults: [
    MATOMO_CATEGORY.earn,
    'Click on "Back to all vaults" on Lido DVV',
    'eth_earn_lido_dvv_back_to_all_vaults',
  ],
  dvvGoToLidoEarnEth: [
    MATOMO_CATEGORY.earn,
    'Click on "Go to Lido Earn ETH" on Lido DVV',
    'eth_earn_lido_dvv_go_to_lido_earn_eth',
  ],
  strategyBackToAllVaults: [
    MATOMO_CATEGORY.earn,
    'Click on "Back to all vaults" on Lido stRATEGY',
    'eth_earn_lido_strategy_back_to_all_vaults',
  ],
  strategyGoToLidoEarnEth: [
    MATOMO_CATEGORY.earn,
    'Click on "Go to Lido Earn ETH" on Lido stRATEGY',
    'eth_earn_lido_strategy_go_to_lido_earn_eth',
  ],
  strategyDeposit: [
    MATOMO_CATEGORY.earn,
    'Click "Deposit" on Lido stRATEGY on the list of vaults',
    'eth_earn_list_lido_strategy_deposit',
  ],
  strategyDepositTab: [
    MATOMO_CATEGORY.earn,
    'Click on Deposit tab on Lido stRATEGY',
    'eth_earn_lido_strategy_deposit_tab',
  ],
  strategySelectTokenEth: [
    MATOMO_CATEGORY.earn,
    'Select ETH to deposit on Lido stRATEGY',
    'eth_earn_lido_strategy_select_token_eth',
  ],
  strategySelectTokenWeth: [
    MATOMO_CATEGORY.earn,
    'Select WETH to deposit on Lido stRATEGY',
    'eth_earn_lido_strategy_select_token_weth',
  ],
  strategySelectTokenWsteth: [
    MATOMO_CATEGORY.earn,
    'Select wstETH to deposit on Lido stRATEGY',
    'eth_earn_lido_strategy_select_token_wsteth',
  ],
  strategyDepositMax: [
    MATOMO_CATEGORY.earn,
    'Click on "Max" in input on Deposit tab on Lido stRATEGY',
    'eth_earn_lido_strategy_deposit_max',
  ],
  strategyDepositingStart: [
    MATOMO_CATEGORY.earn,
    'Initiating depositing transaction on Lido stRATEGY',
    'eth_earn_lido_strategy_depositing_start',
  ],
  strategyDepositingFinish: [
    MATOMO_CATEGORY.earn,
    'Successful finish depositing transaction on Lido stRATEGY',
    'eth_earn_lido_strategy_depositing_finish',
  ],
  strategyDepositCancel: [
    MATOMO_CATEGORY.earn,
    'Click on "Cancel" deposit tab on Lido stRATEGY',
    'eth_earn_lido_strategy_deposit_cancel',
  ],
  strategyDepositClaim: [
    MATOMO_CATEGORY.earn,
    'Click on "Claim" deposit tab on Lido stRATEGY',
    'eth_earn_lido_strategy_deposit_claim',
  ],
  strategyWithdrawalTab: [
    MATOMO_CATEGORY.earn,
    'Click on Withdrawal tab on Lido stRATEGY',
    'eth_earn_lido_strategy_withdrawal_tab',
  ],
  strategyWithdrawalMax: [
    MATOMO_CATEGORY.earn,
    'Click on "Max" in input on Withdrawal tab on Lido stRATEGY',
    'eth_earn_lido_strategy_withdrawal_max',
  ],
  strategyWithdrawalStart: [
    MATOMO_CATEGORY.earn,
    'Initiating withdrawal transaction on Lido stRATEGY',
    'eth_earn_lido_strategy_withdrawal_start',
  ],
  strategyWithdrawalFinish: [
    MATOMO_CATEGORY.earn,
    'Successful finish withdrawal transaction on Lido stRATEGY',
    'eth_earn_lido_strategy_withdrawal_finish',
  ],
  strategyWithdrawalClaim: [
    MATOMO_CATEGORY.earn,
    'Click on "Claim" withdrawal tab on Lido stRATEGY',
    'eth_earn_lido_strategy_withdrawal_claim',
  ],
  strategyWithdrawalClaimAll: [
    MATOMO_CATEGORY.earn,
    'Click on "Claim all" withdrawal tab on Lido stRATEGY',
    'eth_earn_lido_strategy_withdrawal_claim_all',
  ],

  // Earn List (common list-level events)
  earnListHowLidoEarnWorks: [
    MATOMO_CATEGORY.earn,
    'Click "How Lido Earn Works"',
    'eth_earn_list_how_lido_earn_works',
  ],
  earnListEarnEthDeposit: [
    MATOMO_CATEGORY.earn,
    'Click "Deposit" on Lido Earn ETH on the list of vaults',
    'eth_earn_list_lido_earn_eth_deposit',
  ],
  earnListEarnUsdDeposit: [
    MATOMO_CATEGORY.earn,
    'Click "Deposit" on Lido Earn USD on the list of vaults',
    'eth_earn_list_lido_earn_usd_deposit',
  ],
  earnListEarnEthBannerUpgrade: [
    MATOMO_CATEGORY.earn,
    'Click "Upgrade" on Lido Earn ETH banner',
    'eth_earn_list_lido_earn_eth_banner_upgrade',
  ],
  earnListEarnEthBannerLearnHowItWorks: [
    MATOMO_CATEGORY.earn,
    'Click "Learn how it works" on Lido Earn ETH banner',
    'eth_earn_list_lido_earn_eth_banner_learn_how_it_works',
  ],
  earnListWhatIsLidoEarnEthMellowDashboard: [
    MATOMO_CATEGORY.earn,
    'Click "Mellow Dashboard" on What is Lido Earn ETH',
    'eth_earn_list_what_is_lido_earn_eth_mellow_dashboard',
  ],
  earnListWhatIsLidoEarnEthUpgradeNow: [
    MATOMO_CATEGORY.earn,
    'Click "Upgrade now" on What is Lido Earn ETH',
    'eth_earn_list_what_is_lido_earn_eth_upgrade_now',
  ],
  earnListWhatIsLidoEarnEthGetInTouch: [
    MATOMO_CATEGORY.earn,
    'Click "Get in touch" on What is Lido Earn ETH',
    'eth_earn_list_what_is_lido_earn_eth_get_in_touch',
  ],

  // Earn ETH Deposit
  earnEthDepositTab: [
    MATOMO_CATEGORY.earn,
    'Click on Deposit tab on Lido Earn ETH',
    'eth_earn_lido_earn_eth_deposit_tab',
  ],
  earnEthSelectTokenEth: [
    MATOMO_CATEGORY.earn,
    'Select ETH to deposit on Lido Earn ETH',
    'eth_earn_lido_earn_eth_select_token_eth',
  ],
  earnEthSelectTokenWeth: [
    MATOMO_CATEGORY.earn,
    'Select WETH to deposit on Lido Earn ETH',
    'eth_earn_lido_earn_eth_select_token_weth',
  ],
  earnEthSelectTokenWsteth: [
    MATOMO_CATEGORY.earn,
    'Select wstETH to deposit on Lido Earn ETH',
    'eth_earn_lido_earn_eth_select_token_wsteth',
  ],
  earnEthSelectTokenSteth: [
    MATOMO_CATEGORY.earn,
    'Select stETH to deposit on Lido Earn ETH',
    'eth_earn_lido_earn_eth_select_token_steth',
  ],
  earnEthDepositMax: [
    MATOMO_CATEGORY.earn,
    'Click on "Max" in input on Deposit tab on Lido Earn ETH',
    'eth_earn_lido_earn_eth_deposit_max',
  ],
  earnEthDepositingStart: [
    MATOMO_CATEGORY.earn,
    'Initiating depositing transaction on Lido Earn ETH',
    'eth_earn_lido_earn_eth_depositing_start',
  ],
  earnEthDepositingFinish: [
    MATOMO_CATEGORY.earn,
    'Successful finish depositing transaction on Lido Earn ETH',
    'eth_earn_lido_earn_eth_depositing_finish',
  ],
  earnEthDepositCancel: [
    MATOMO_CATEGORY.earn,
    'Click on "Cancel" deposit tab on Lido Earn ETH',
    'eth_earn_lido_earn_eth_deposit_cancel',
  ],
  earnEthDepositClaim: [
    MATOMO_CATEGORY.earn,
    'Click on "Claim" deposit tab on Lido Earn ETH',
    'eth_earn_lido_earn_eth_deposit_claim',
  ],

  // Earn ETH Withdrawal
  earnEthWithdrawalTab: [
    MATOMO_CATEGORY.earn,
    'Click on Withdrawal tab on Lido Earn ETH',
    'eth_earn_lido_earn_eth_withdrawal_tab',
  ],
  earnEthWithdrawalMax: [
    MATOMO_CATEGORY.earn,
    'Click on "Max" in input on Withdrawal tab on Lido Earn ETH',
    'eth_earn_lido_earn_eth_withdrawal_max',
  ],
  earnEthWithdrawalStart: [
    MATOMO_CATEGORY.earn,
    'Initiating withdrawal transaction on Lido Earn ETH',
    'eth_earn_lido_earn_eth_withdrawal_start',
  ],
  earnEthWithdrawalFinish: [
    MATOMO_CATEGORY.earn,
    'Successful finish withdrawal transaction on Lido Earn ETH',
    'eth_earn_lido_earn_eth_withdrawal_finish',
  ],
  earnEthWithdrawalCancel: [
    MATOMO_CATEGORY.earn,
    'Click on "Cancel" withdrawal tab on Lido Earn ETH',
    'eth_earn_lido_earn_eth_withdrawal_cancel',
  ],
  earnEthWithdrawalClaim: [
    MATOMO_CATEGORY.earn,
    'Click on "Claim" withdrawal tab on Lido Earn ETH',
    'eth_earn_lido_earn_eth_withdrawal_claim',
  ],
  earnEthWithdrawalClaimAll: [
    MATOMO_CATEGORY.earn,
    'Click on "Claim all" withdrawal tab on Lido Earn ETH',
    'eth_earn_lido_earn_eth_withdrawal_claim_all',
  ],

  // Earn ETH Common
  earnEthGgTokenUpgrade: [
    MATOMO_CATEGORY.earn,
    'Click on "Upgrade" for GG token on Lido Earn ETH',
    'eth_earn_lido_earn_eth_gg_token_upgrade',
  ],
  earnEthStrethTokenUpgrade: [
    MATOMO_CATEGORY.earn,
    'Click on "Upgrade" for strETH token on Lido Earn ETH',
    'eth_earn_lido_earn_eth_streth_token_upgrade',
  ],
  earnEthDvstethTokenUpgrade: [
    MATOMO_CATEGORY.earn,
    'Click on "Upgrade" for DVstETH token on Lido Earn ETH',
    'eth_earn_lido_earn_eth_dvsteth_token_upgrade',
  ],
  earnEthPerformance: [
    MATOMO_CATEGORY.earn,
    'Click on "Performance" page on Lido Earn ETH',
    'eth_earn_lido_earn_eth_performance',
  ],
  earnEthPerformanceTvlTab: [
    MATOMO_CATEGORY.earn,
    'Click on TVL tab on Performance page on Lido Earn ETH',
    'eth_earn_lido_earn_eth_performance_tvl_tab',
  ],
  earnEthPerformanceTvl1m: [
    MATOMO_CATEGORY.earn,
    'Click on 1m TVL on Performance page on Lido Earn ETH',
    'eth_earn_lido_earn_eth_performance_tvl_1m',
  ],
  earnEthPerformanceTvl3m: [
    MATOMO_CATEGORY.earn,
    'Click on 3m TVL on Performance page on Lido Earn ETH',
    'eth_earn_lido_earn_eth_performance_tvl_3m',
  ],
  earnEthPerformanceApyTab: [
    MATOMO_CATEGORY.earn,
    'Click on APY tab on Performance page on Lido Earn ETH',
    'eth_earn_lido_earn_eth_performance_apy_tab',
  ],
  earnEthPerformanceApy1m: [
    MATOMO_CATEGORY.earn,
    'Click on 1m APY on Performance page on Lido Earn ETH',
    'eth_earn_lido_earn_eth_performance_apy_1m',
  ],
  earnEthPerformanceApy3m: [
    MATOMO_CATEGORY.earn,
    'Click on 3m APY on Performance page on Lido Earn ETH',
    'eth_earn_lido_earn_eth_performance_apy_3m',
  ],
  earnEthStrategy: [
    MATOMO_CATEGORY.earn,
    'Click on "Strategy" page on Lido Earn ETH',
    'eth_earn_lido_earn_eth_strategy',
  ],
  earnEthFaq: [
    MATOMO_CATEGORY.earn,
    'Click on "FAQ" page on Lido Earn ETH',
    'eth_earn_lido_earn_eth_faq',
  ],

  // Earn USD Deposit
  earnUsdDepositTab: [
    MATOMO_CATEGORY.earn,
    'Click on Deposit tab on Lido Earn USD',
    'eth_earn_lido_earn_usd_deposit_tab',
  ],
  earnUsdSelectTokenUsdc: [
    MATOMO_CATEGORY.earn,
    'Select USDC to deposit on Lido Earn USD',
    'eth_earn_lido_earn_usd_select_token_usdc',
  ],
  earnUsdSelectTokenUsdt: [
    MATOMO_CATEGORY.earn,
    'Select USDT to deposit on Lido Earn USD',
    'eth_earn_lido_earn_usd_select_token_usdt',
  ],
  earnUsdSelectTokenUsde: [
    MATOMO_CATEGORY.earn,
    'Select USDe to deposit on Lido Earn USD',
    'eth_earn_lido_earn_usd_select_token_usde',
  ],
  earnUsdDepositMax: [
    MATOMO_CATEGORY.earn,
    'Click on "Max" in input on Deposit tab on Lido Earn USD',
    'eth_earn_lido_earn_usd_deposit_max',
  ],
  earnUsdDepositingStart: [
    MATOMO_CATEGORY.earn,
    'Initiating depositing transaction on Lido Earn USD',
    'eth_earn_lido_earn_usd_depositing_start',
  ],
  earnUsdDepositingFinish: [
    MATOMO_CATEGORY.earn,
    'Successful finish depositing transaction on Lido Earn USD',
    'eth_earn_lido_earn_usd_depositing_finish',
  ],
  earnUsdDepositCancel: [
    MATOMO_CATEGORY.earn,
    'Click on "Cancel" deposit tab on Lido Earn USD',
    'eth_earn_lido_earn_usd_deposit_cancel',
  ],
  earnUsdDepositClaim: [
    MATOMO_CATEGORY.earn,
    'Click on "Claim" deposit tab on Lido Earn USD',
    'eth_earn_lido_earn_usd_deposit_claim',
  ],

  // Earn USD Withdrawal
  earnUsdWithdrawalTab: [
    MATOMO_CATEGORY.earn,
    'Click on Withdrawal tab on Lido Earn USD',
    'eth_earn_lido_earn_usd_withdrawal_tab',
  ],
  earnUsdWithdrawalMax: [
    MATOMO_CATEGORY.earn,
    'Click on "Max" in input on Withdrawal tab on Lido Earn USD',
    'eth_earn_lido_earn_usd_withdrawal_max',
  ],
  earnUsdWithdrawalSelectTokenUsdc: [
    MATOMO_CATEGORY.earn,
    'Select USDC to receive on Withdrawal tab on Lido Earn USD',
    'eth_earn_lido_earn_usd_withdrawal_select_token_usdc',
  ],
  earnUsdWithdrawalSelectTokenUsdt: [
    MATOMO_CATEGORY.earn,
    'Select USDT to receive on Withdrawal tab on Lido Earn USD',
    'eth_earn_lido_earn_usd_withdrawal_select_token_usdt',
  ],
  earnUsdWithdrawalStart: [
    MATOMO_CATEGORY.earn,
    'Initiating withdrawal transaction on Lido Earn USD',
    'eth_earn_lido_earn_usd_withdrawal_start',
  ],
  earnUsdWithdrawalFinish: [
    MATOMO_CATEGORY.earn,
    'Successful finish withdrawal transaction on Lido Earn USD',
    'eth_earn_lido_earn_usd_withdrawal_finish',
  ],
  earnUsdWithdrawalCancel: [
    MATOMO_CATEGORY.earn,
    'Click on "Cancel" withdrawal tab on Lido Earn USD',
    'eth_earn_lido_earn_usd_withdrawal_cancel',
  ],
  earnUsdWithdrawalClaim: [
    MATOMO_CATEGORY.earn,
    'Click on "Claim" withdrawal tab on Lido Earn USD',
    'eth_earn_lido_earn_usd_withdrawal_claim',
  ],
  earnUsdWithdrawalClaimAll: [
    MATOMO_CATEGORY.earn,
    'Click on "Claim all" withdrawal tab on Lido Earn USD',
    'eth_earn_lido_earn_usd_withdrawal_claim_all',
  ],

  // Earn USD Common
  earnUsdPerformance: [
    MATOMO_CATEGORY.earn,
    'Click on "Performance" page on Lido Earn USD',
    'eth_earn_lido_earn_usd_performance',
  ],
  earnUsdPerformanceTvlTab: [
    MATOMO_CATEGORY.earn,
    'Click on TVL tab on Performance page on Lido Earn USD',
    'eth_earn_lido_earn_usd_performance_tvl_tab',
  ],
  earnUsdPerformanceTvl1m: [
    MATOMO_CATEGORY.earn,
    'Click on 1m TVL on Performance page on Lido Earn USD',
    'eth_earn_lido_earn_usd_performance_tvl_1m',
  ],
  earnUsdPerformanceTvl3m: [
    MATOMO_CATEGORY.earn,
    'Click on 3m TVL on Performance page on Lido Earn USD',
    'eth_earn_lido_earn_usd_performance_tvl_3m',
  ],
  earnUsdPerformanceApyTab: [
    MATOMO_CATEGORY.earn,
    'Click on APY tab on Performance page on Lido Earn USD',
    'eth_earn_lido_earn_usd_performance_apy_tab',
  ],
  earnUsdPerformanceApy1m: [
    MATOMO_CATEGORY.earn,
    'Click on 1m APY on Performance page on Lido Earn USD',
    'eth_earn_lido_earn_usd_performance_apy_1m',
  ],
  earnUsdPerformanceApy3m: [
    MATOMO_CATEGORY.earn,
    'Click on 3m APY on Performance page on Lido Earn USD',
    'eth_earn_lido_earn_usd_performance_apy_3m',
  ],
  earnUsdStrategy: [
    MATOMO_CATEGORY.earn,
    'Click on "Strategy" page on Lido Earn USD',
    'eth_earn_lido_earn_usd_strategy',
  ],
  earnUsdFaq: [
    MATOMO_CATEGORY.earn,
    'Click on "FAQ" page on Lido Earn USD',
    'eth_earn_lido_earn_usd_faq',
  ],
});

/** typed keys of `MATOMO_EARN_EVENTS` */
export const MATOMO_EARN_EVENTS_TYPES = toMatomoEventKeys(MATOMO_EARN_EVENTS);
export type MATOMO_EARN_EVENTS_TYPES = keyof typeof MATOMO_EARN_EVENTS;
