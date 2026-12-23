import { MATOMO_CATEGORY } from './matomo-categories';
import { defineMatomoEvents, toMatomoEventKeys } from './matomo-event-keys';

// The category and the names match the reports the analytics team reads.
export const MATOMO_LEND_EVENTS = defineMatomoEvents({
  lendEthHeroLend: [
    MATOMO_CATEGORY.lendEthMarket,
    'Click ”Lend” in hero card',
    'eth_lend_lend',
  ],
  lendEthHeroWithdraw: [
    MATOMO_CATEGORY.lendEthMarket,
    'Click “Withdraw” in hero card',
    'eth_lend_withdraw',
  ],
  lendEthWithdrawalStart: [
    MATOMO_CATEGORY.lendEthMarket,
    'Click on “Withdraw” (Manage position popup)',
    'eth_lend_withdrawal_start',
  ],
  lendEthWithdrawalFinish: [
    MATOMO_CATEGORY.lendEthMarket,
    '“Withdraw submitted” popup',
    'eth_lend_withdrawal_finish',
  ],
  lendEthHeroManageCollateral: [
    MATOMO_CATEGORY.lendEthMarket,
    'Click “Manage collateral” in hero card',
    'eth_lend_manage_collateral',
  ],
  lendEthSupplyCollateralStart: [
    MATOMO_CATEGORY.lendEthMarket,
    'Click on “Supply collateral” (Manage collateral popup)',
    'eth_lend_supply_collateral_start',
  ],
  lendEthSupplyCollateralFinish: [
    MATOMO_CATEGORY.lendEthMarket,
    'Successful Collateral supply popup',
    'eth_lend_supply_collateral_finish',
  ],
  lendEthWithdrawCollateralStart: [
    MATOMO_CATEGORY.lendEthMarket,
    'Click on “Withdraw collateral” button in a popup',
    'eth_lend_withdraw_collateral_start',
  ],
  lendEthWithdrawCollateralFinish: [
    MATOMO_CATEGORY.lendEthMarket,
    'Successful Withdraw collateral tx popup',
    'eth_lend_withdraw_collateral_finish',
  ],
  lendEthLendingStart: [
    MATOMO_CATEGORY.lendEthMarket,
    'Click on “Lend” button (Manage position popup)',
    'eth_lend_lending_start',
  ],
  lendEthLendingFinish: [
    MATOMO_CATEGORY.lendEthMarket,
    'Show “Deposit submitted” popup',
    'eth_lend_lending_finish',
  ],
});

/** typed keys of `MATOMO_LEND_EVENTS` */
export const MATOMO_LEND_EVENTS_TYPES = toMatomoEventKeys(MATOMO_LEND_EVENTS);
export type MATOMO_LEND_EVENTS_TYPES = keyof typeof MATOMO_LEND_EVENTS;
