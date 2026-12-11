import { useEffect } from 'react';
import { useSearchParams, type SetURLSearchParams } from 'react-router';
import type {
  FieldPathByValue,
  FieldValues,
  Path,
  PathValue,
  UseFormReturn,
  UseFormSetValue,
} from 'react-hook-form';
import { parseEther } from 'viem';

import { getSingleQueryParam } from 'utils/get-single-query-param';

type QueryParamsEdit = {
  /** applied link params, so a reload keeps the user's own choice */
  drop?: readonly string[];
  set?: Readonly<Record<string, string>>;
};

let pending: { drop: Set<string>; set: Record<string, string> } | null = null;

/**
 * Edits the URL query in place: drops and sets params. Edits of one render
 * go in one replace: a second replace would cancel the first, or undo it
 */
export const editQueryParams = (
  setSearchParams: SetURLSearchParams,
  { drop = [], set = {} }: QueryParamsEdit,
) => {
  if (pending) {
    drop.forEach((key) => pending?.drop.add(key));
    Object.assign(pending.set, set);
    return;
  }
  const edit = { drop: new Set(drop), set: { ...set } };
  pending = edit;
  queueMicrotask(() => {
    pending = null;
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current);
        edit.drop.forEach((key) => next.delete(key));
        Object.entries(edit.set).forEach(([key, value]) =>
          next.set(key, value),
        );
        return next;
      },
      { replace: true, preventScrollReset: true },
    );
  });
};

export const useReferralQueryValue = () => {
  const [searchParams] = useSearchParams();
  return getSingleQueryParam(searchParams, 'ref') ?? null;
};

type UseQueryParamsReferralFormArgs<T extends FieldValues> = Pick<
  UseFormReturn<T>,
  'setValue'
>;

/**
 * fills the referral field from `?ref=`; `field` is a `string | null`
 * field, `referral` by default
 */
export const useQueryParamsReferralForm = <T extends FieldValues>(
  { setValue }: UseQueryParamsReferralFormArgs<T>,
  field = 'referral' as FieldPathByValue<T, string | null>,
) => {
  const referral = useReferralQueryValue();

  useEffect(() => {
    if (!referral) return;
    try {
      setValue(field, referral as PathValue<T, typeof field>);
    } catch (error) {
      console.warn('Error setting referral value from query params', error);
    }
  }, [referral, setValue, field]);
};

type UseQueryParamsTokenFormArgs<T extends { token: string }> = {
  setValue: UseFormSetValue<T>;
  // Lowercase token key from the URL -> token value of the form
  tokens: Readonly<Record<string, T['token']>>;
};

export const useQueryParamsTokenForm = <T extends { token: string }>({
  setValue,
  tokens,
}: UseQueryParamsTokenFormArgs<T>) => {
  const [searchParams, setSearchParams] = useSearchParams();

  useEffect(() => {
    const token = getSingleQueryParam(searchParams, 'token');
    if (token === undefined) return;
    try {
      editQueryParams(setSearchParams, { drop: ['token'] });
      // Own keys only: the maps are plain objects, so a name like
      // `constructor` would otherwise resolve through the prototype
      const key = token.toLowerCase();
      const formToken = Object.hasOwn(tokens, key) ? tokens[key] : undefined;
      if (typeof formToken === 'string') {
        setValue('token' as Path<T>, formToken as PathValue<T, Path<T>>);
      }
    } catch (error) {
      console.warn('Error setting token value from query params', error);
    }
  }, [searchParams, setSearchParams, setValue, tokens]);
};

type UseQueryParamsAmountFormArgs<T extends FieldValues> = Pick<
  UseFormReturn<T>,
  'setValue'
>;

/**
 * fills the amount field from `?amount=` (in ether), then drops the param;
 * `field` is a `bigint | null` field, `amount` by default
 */
export const useQueryParamsAmountForm = <T extends FieldValues>(
  { setValue }: UseQueryParamsAmountFormArgs<T>,
  field = 'amount' as FieldPathByValue<T, bigint | null>,
) => {
  const [searchParams, setSearchParams] = useSearchParams();

  useEffect(() => {
    const amount = getSingleQueryParam(searchParams, 'amount');
    if (amount === undefined) return;
    try {
      editQueryParams(setSearchParams, { drop: ['amount'] });
      const amountBigInt = parseEther(amount);
      setValue(field, amountBigInt as PathValue<T, typeof field>);
    } catch (error) {
      console.warn('Error setting amount value from query params', error);
    }
  }, [searchParams, setSearchParams, setValue, field]);
};
