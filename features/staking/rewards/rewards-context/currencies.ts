import Cookies from 'js-cookie';

export const CURRENCIES = [
  { id: 'usd', code: 'USD', symbol: '$' },
  { id: 'eur', code: 'EUR', symbol: '€' },
  { id: 'gbp', code: 'GBP', symbol: '£' },
] as const;

export type Currency = (typeof CURRENCIES)[number];
export type CurrencyId = Currency['id'];

export const DEFAULT_CURRENCY: Currency = CURRENCIES[0];

export const findCurrency = (id: string | undefined) =>
  CURRENCIES.find((currency) => currency.id === id);

// shared with the other rewards page: the choice carries over
const CURRENCY_COOKIE = 'lido-currency';

export const readCurrencyCookie = () =>
  findCurrency(Cookies.get(CURRENCY_COOKIE));

export const writeCurrencyCookie = (id: CurrencyId) =>
  Cookies.set(CURRENCY_COOKIE, id, {
    expires: 365,
    secure: process.env.NODE_ENV !== 'development',
    sameSite: 'strict',
  });
