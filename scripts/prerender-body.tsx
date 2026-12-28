import type { ComponentType } from 'react';

type FaqListLoader = () => Promise<ComponentType>;

// the question lists only: their wrappers read the wallet and the remote config
const stakeFaq: FaqListLoader = () =>
  import('../features/staking/stake/faq/stake-faq-list').then(
    (module) => module.StakeFaqList,
  );
const wrapFaq: FaqListLoader = () =>
  import('../features/staking/wrap/faq/wrap-faq-list').then(
    (module) => module.WrapFaqList,
  );
const withdrawFaq: FaqListLoader = () =>
  import('../features/staking/withdrawal/faq/withdraw-faq-list').then(
    (module) => module.WithdrawFaqList,
  );
const earnEthFaq: FaqListLoader = () =>
  import('../features/earn/vault-eth/faq/faq').then(
    (module) => module.EarnEthFaq,
  );
const earnUsdFaq: FaqListLoader = () =>
  import('../features/earn/vault-usd/faq/faq').then(
    (module) => module.EarnUsdFaq,
  );
const dvvFaq: FaqListLoader = () =>
  import('../features/earn/vault-dvv/faq/dvv-faq').then(
    (module) => module.DVVFaq,
  );
const ggvFaq: FaqListLoader = () =>
  import('../features/earn/vault-ggv/faq/ggv-faq').then(
    (module) => module.GGVFaq,
  );
const stgFaq: FaqListLoader = () =>
  import('../features/earn/vault-stg/faq/stg-faq').then(
    (module) => module.STGFaq,
  );

const FAQ_LIST_BY_PATH: Partial<Record<string, FaqListLoader>> = {
  '/': stakeFaq,
  '/stake/wrap': wrapFaq,
  '/stake/withdraw': withdrawFaq,
  '/earn/eth/deposit': earnEthFaq,
  '/earn/eth/withdraw': earnEthFaq,
  '/earn/usd/deposit': earnUsdFaq,
  '/earn/usd/withdraw': earnUsdFaq,
  '/earn/dvv/withdraw': dvvFaq,
  '/earn/ggv/withdraw': ggvFaq,
  '/earn/strategy/withdraw': stgFaq,
};

export const FAQ_PATHS = Object.keys(FAQ_LIST_BY_PATH);

type PageText = {
  heading: string;
  description: string;
};

/**
 * The page as static text for `#root`: its heading, description and FAQ.
 * Hidden from sight; the app replaces it on mount.
 */
export const renderBodyHtml = async (
  path: string,
  { heading, description }: PageText,
): Promise<string> => {
  const loadFaqList = FAQ_LIST_BY_PATH[path];

  // loaded here, not at the top: these stay out of the chunks the app loads
  const [
    { renderToStaticMarkup },
    { MemoryRouter },
    { VisuallyHidden },
    { StaticFaqText },
    FaqList,
  ] = await Promise.all([
    import('react-dom/server'),
    import('react-router'),
    import('@lidofinance/lido-app-ui'),
    import('../shared/faq/static-faq-text'),
    loadFaqList?.(),
  ]);

  const html = renderToStaticMarkup(
    <MemoryRouter initialEntries={[path]}>
      <VisuallyHidden as="main">
        <h1>{heading}</h1>
        <p>{description}</p>
        {FaqList && (
          <StaticFaqText>
            <FaqList />
          </StaticFaqText>
        )}
      </VisuallyHidden>
    </MemoryRouter>,
  );
  if (FaqList && !html.includes('<h3>')) {
    throw new Error(`prerender: the FAQ of ${path} rendered no questions`);
  }
  return html;
};
