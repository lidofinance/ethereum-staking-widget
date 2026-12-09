import { FC } from 'react';
import { Body } from '@lidofinance/lido-app-ui';

import { FaqAnswerList, FaqItem } from 'shared/faq';

// the vault page's risk note opens it
export const RISKS_FAQ_ID = 'risks-of-depositing';

export const RisksOfDepositing: FC = () => {
  return (
    <FaqItem
      id={RISKS_FAQ_ID}
      title="What are the risks outlined in the vault, and what’s the approach for their mitigation?"
    >
      <Body>
        As with any DeFi application, there are inherent risks. In this case,
        the vault is exposed to risks that can generally be categorized into two
        areas: <strong>protocol-level (technical) risk</strong> and{' '}
        <strong>strategy-level (operational) risk.</strong>
      </Body>
      <FaqAnswerList as="ol">
        <Body as="li">
          <Body weight="semibold">
            Protocol-Level Risk (Smart Contract and Platform Risk)
          </Body>
          These are risks arising from vulnerabilities or failures in the smart
          contracts used by the vault itself or by the third-party DeFi
          protocols it integrates with. The vault attempts to mitigate this risk
          by interacting only with protocols that have undergone extensive
          security audits, have robust practices, and have demonstrated
          reliability through long-term, large-scale usage.
        </Body>
        <Body as="li">
          <Body weight="semibold">Strategy-Level Risk (Operational Risk)</Body>
          These are risks related to how the vault allocates assets in various
          DeFi strategies. Current strategies include ETH lending, leveraged
          staking, and liquidity provision in ETH–wstETH pairs. Each has
          associated risks and mitigation measures:
          <FaqAnswerList>
            <Body as="li">
              Lending Risk: Lending ETH in third-party protocols carries the
              risk of bad debt or insolvency events at the protocol level. This
              risk is mitigated by using lending protocols like Aave who have
              deep liquidity and deep experience in risk management.
            </Body>
            <Body as="li">
              Leverage Risk: Leveraged staking may introduce the risk of
              liquidation. This risk is mitigated by using correlated tokens
              (e.g., using wstETH as collateral to borrow ETH) which reduces the
              impact of market price volatility such as the risk of liquidation
              due to changes in the value of the underlying assets.
              Additionally, the specific leverage ratio is routinely monitored
              by the DeFi curation team to remain within safe thresholds.
            </Body>
            <Body as="li">
              Liquidity Provision Risk: Providing liquidity on decentralized
              exchanges (DEXs) can result in value loss due to changes in the
              relative prices of assets (impermanent loss). This risk is
              mitigated by using correlated pairs like wstETH and ETH where
              deviations in the price ratio are minimal, which reduces price
              divergence risk.
            </Body>
          </FaqAnswerList>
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
