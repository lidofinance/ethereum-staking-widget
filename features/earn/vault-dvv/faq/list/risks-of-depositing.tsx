import { FC } from 'react';
import { Body, TextLink } from '@lidofinance/lido-app-ui';

import { FaqAnswerList, FaqItem } from 'shared/faq';
import { config } from 'config';

// the vault page's risk note opens it
export const RISKS_FAQ_ID = 'risks-of-depositing';

export const RisksOfDepositing: FC = () => {
  return (
    <FaqItem title="What are the risks of depositing DVV?" id={RISKS_FAQ_ID}>
      <Body>
        As with any DeFi products, there are risks. Please note this list is not
        exhaustive:
      </Body>
      <FaqAnswerList>
        <Body as="li">Smart contract risk</Body>
        <Body as="li">Validator slashing risk</Body>
        <Body as="li">
          <TextLink
            size="inherit"
            href={`${config.helpOrigin}/en/articles/5230603-what-are-the-risks-of-staking-with-lido`}
          >
            Other inherited Lido protocol risks
          </TextLink>
        </Body>
      </FaqAnswerList>
      <Body>
        <i>
          Important: The risks described above are not exhaustive. Other risks
          may exist and could arise unexpectedly. While contributors to the
          protocol implement best-in-class security practices and continuously
          monitor risk exposure, no system is entirely risk-free, and some risks
          may remain despite all mitigation efforts. Anyone considering using
          the vault should conduct their own research and seek independent
          professional advice to ensure they fully understand the potential
          risks and implications before participating.
        </i>
      </Body>
    </FaqItem>
  );
};
