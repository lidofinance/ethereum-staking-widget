import { useEffect } from 'react';

type UseRevalidateOnNewDataArgs = {
  /** everything the checks read, as one value: a change starts a check */
  checkedData: string;
  /** true when the form has something to check */
  hasAmount: () => boolean;
  isSubmitting: boolean;
  trigger: () => Promise<boolean>;
};

/**
 * Checks the form again when the data its checks read changes: a stale
 * error would keep the submit blocked. The values of a pending transaction
 * stay as they were sent.
 */
export const useRevalidateOnNewData = ({
  checkedData,
  hasAmount,
  isSubmitting,
  trigger,
}: UseRevalidateOnNewDataArgs) => {
  useEffect(() => {
    if (hasAmount() && !isSubmitting) void trigger();
    // only new data starts a check, not the submit state
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [checkedData]);
};
