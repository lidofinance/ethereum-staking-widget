import type { GetStaticProps, GetStaticPropsResult, Redirect } from 'next';
import type { ParsedUrlQuery } from 'querystring';

import Metrics from 'utilsApi/metrics';
import { fetchExternalManifest } from './fetch-external-manifest';

import { config } from 'config';
import {
  getConfiguredManifestKey,
  getFallbackedManifestEntry,
  shouldRedirectToRoot,
} from 'config/external-config';
import {
  AddressValidationFile,
  loadValidationFile,
} from './load-validation-file';

import type { ManifestEntry } from 'config/external-config';

type PreviewData = { manifest: ManifestEntry };

type PrefetchManifestProp = {
  ___prefetch_manifest___?: object;
  __validation_file__?: AddressValidationFile;
};

export const getDefaultStaticProps = <
  P extends { [key: string]: any } = { [key: string]: any },
  Q extends ParsedUrlQuery = ParsedUrlQuery,
>(
  // the route it serves: redirected home while its feature or page is off;
  // null for none
  currentPath: string | null,
  custom?: GetStaticProps<P, Q, PreviewData>,
): GetStaticProps<P & PrefetchManifestProp, Q, PreviewData> => {
  return async (context) => {
    const validationFile = await loadValidationFile();

    /// common props
    const { ___prefetch_manifest___ } = await fetchExternalManifest();
    const props = {
      ...(___prefetch_manifest___ ? { ___prefetch_manifest___ } : {}),
      ...(validationFile ? { __validation_file__: validationFile } : {}),
    };

    const base: GetStaticPropsResult<typeof props> = {
      props,
      // because next only remembers first value, default to short revalidation period
      revalidate: config.DEFAULT_REVALIDATION,
    };

    let result = base as GetStaticPropsResult<
      P & {
        ___prefetch_manifest___?: object;
        __validation_file__?: AddressValidationFile;
      }
    >;

    if (
      currentPath &&
      shouldRedirectToRoot(currentPath, ___prefetch_manifest___)
    ) {
      result = {
        ...base,
        redirect: { destination: '/', permanent: false } as Redirect,
      };
    }

    /// custom getStaticProps
    if (custom) {
      const ssrManifest = getFallbackedManifestEntry(
        ___prefetch_manifest___,
        getConfiguredManifestKey(),
      );

      const { props: customProps, ...rest } = (await custom({
        ...context,
        previewData: {
          manifest: ssrManifest,
        },
      })) as any;
      result = {
        ...rest,
        ...result,
        props: { ...base.props, ...customProps },
      };

      // Fix error: `redirect` and `notFound` can not both be returned from getStaticProps at the same time.
      if ('notFound' in result && 'redirect' in result) {
        delete (result as any).notFound;
      }
    }

    /// metrics
    console.debug(
      `[getDefaultStaticProps] running revalidation, next revalidation in ${result.revalidate}`,
    );
    Metrics.request.ssrCounter
      .labels({ revalidate: String(result.revalidate) })
      .inc(1);

    return result;
  };
};
