/** what one transaction's requests may be */
export type RequestLimits = {
  /** per request, in the token withdrawn */
  minPerRequest: bigint;
  maxPerRequest: bigint;
  /** requests one transaction may carry */
  maxRequestCount: number;
};

export type RequestSplit =
  | { isValid: true; requests: bigint[] }
  | { isValid: false; reason: 'tooManyRequests'; count: number }
  /** `missing`: what the amount lacks for its last request to be valid */
  | { isValid: false; reason: 'lastRequestTooSmall'; missing: bigint };

/** requests `amount` needs: full ones of `maxPerRequest`, then the rest */
export const countRequests = (amount: bigint, maxPerRequest: bigint) =>
  Number(amount / maxPerRequest) + (amount % maxPerRequest > 0n ? 1 : 0);

/** `amount` as the queue takes it: requests of at most `maxPerRequest`, the
 * last holding the rest; validation and submit share it */
export const splitIntoRequests = (
  amount: bigint,
  { minPerRequest, maxPerRequest, maxRequestCount }: RequestLimits,
): RequestSplit => {
  const count = countRequests(amount, maxPerRequest);
  if (count > maxRequestCount) {
    return { isValid: false, reason: 'tooManyRequests', count };
  }
  const rest = amount % maxPerRequest;
  if (rest > 0n && rest < minPerRequest) {
    return {
      isValid: false,
      reason: 'lastRequestTooSmall',
      missing: minPerRequest - rest,
    };
  }
  const requests = Array.from({ length: count }, (_, index) =>
    index === count - 1 && rest > 0n ? rest : maxPerRequest,
  );
  return { isValid: true, requests };
};
