/** Matomo event categories: the first field of every event */
export const MATOMO_CATEGORY = {
  staking: 'Ethereum_Staking_Widget',
  stakingConnectWallet: 'Ethereum_Staking_Widget_Selecting_wallet_to_connect',
  stakingErrors: 'Ethereum_Staking_Widget_Errors',
  stakingAfterStakeCta: 'Ethereum_Staking_Widget_After_Staking_CTA',
  stakingInsti: 'Ethereum_Staking_Widget_Insti',
  stakingWithdrawAggregators:
    'Ethereum_Staking_Widget_Withdraw_Use_Aggregators',
  withdrawals: 'Ethereum_Withdrawals_Widget',
  rewards: 'Ethereum_Rewards_Widget',
  earn: 'Ethereum_Earn_Widget',
  swap: 'Ethereum_Swap_Widget',
  lendEthMarket: 'Eth_Lend_UI',
} as const;
