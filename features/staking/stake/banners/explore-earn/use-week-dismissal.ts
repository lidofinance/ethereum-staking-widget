import { useCallback, useEffect, useState } from 'react';
import Cookies from 'js-cookie';

const DISMISSAL_DAYS = 7;

/**
 * Dismissed for a week, by a cookie that expires. Unknown (undefined) until
 * read on the client: the server render cannot see the cookie
 */
export const useWeekDismissal = (cookieName: string) => {
  const [isDismissed, setIsDismissed] = useState<boolean>();

  useEffect(() => {
    setIsDismissed(Cookies.get(cookieName) !== undefined);
  }, [cookieName]);

  const dismiss = useCallback(() => {
    Cookies.set(cookieName, '1', {
      expires: DISMISSAL_DAYS,
      secure: process.env.NODE_ENV !== 'development',
      sameSite: 'strict',
    });
    setIsDismissed(true);
  }, [cookieName]);

  return { isDismissed, dismiss };
};
