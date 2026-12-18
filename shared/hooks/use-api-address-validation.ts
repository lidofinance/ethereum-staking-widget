import { useCallback } from 'react';
import { Address } from 'viem';
import { useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';

import { API_ROUTES } from 'consts/api';
import { config } from 'config';
import { sharedKeys } from 'shared/query-keys';
import { standardFetcher } from 'utils/standardFetcher';
import { FetcherError } from 'utils/fetcherError';

const getApiUrl = (route: string, params?: Record<string, string>) => {
  // Simple: always use full URL with current origin
  const baseUrl = typeof window !== 'undefined' ? window.location.origin : '';
  let url = `${baseUrl}/${route}`;

  // Add query parameters
  if (params && Object.keys(params).length > 0) {
    const searchParams = new URLSearchParams(params);
    url += `?${searchParams.toString()}`;
  }

  return url;
};

export const VALIDATION_RESPONSE_SCHEMA = z.object({ isValid: z.boolean() });

export const useApiAddressValidation = () => {
  const queryClient = useQueryClient();

  const validateAddressAPI = useCallback(
    async (addressToValidate: Address) => {
      // /api/validation answers from the external service OR the blocklist
      // file (server-side fallback) — call it when either is configured
      const validationConfigured =
        config.addressApiValidationEnabled || config.useValidationFile;
      if (!validationConfigured || config.ipfsMode) {
        return { isValid: true };
      }

      const result = await queryClient.query<{ isValid: boolean } | null>({
        queryKey: sharedKeys.addressValidation.api({
          account: addressToValidate,
        }),
        queryFn: async () => {
          try {
            const url = getApiUrl(API_ROUTES.VALIDATION, {
              address: addressToValidate,
            });
            // a malformed response is treated like a failed request (null)
            return VALIDATION_RESPONSE_SCHEMA.parse(
              await standardFetcher<unknown>(url, { method: 'GET' }),
            );
          } catch (error) {
            // any 429 means this client is over a rate limit (Cloudflare,
            // widget or validation API): block instead of falling back
            if (error instanceof FetcherError && error.status === 429) {
              return { isValid: false };
            }
            return null;
          }
        },
        staleTime: 1 * 60 * 1000, // 1 minute
        retry: 1,
      });

      return result;
    },
    [queryClient],
  );

  return validateAddressAPI;
};
