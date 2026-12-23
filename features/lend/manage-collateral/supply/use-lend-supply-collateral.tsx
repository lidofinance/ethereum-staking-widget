import { useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import invariant from 'tiny-invariant';

import {
  buildLendSupplyCollateral,
  buildLendSupplyCollateralStEth,
  publicLendMarketQuery,
  useSendLendPlan,
  walletLendCollateralWalletQueryOptions,
  walletLendPositionQueryOptions,
  type LendMarketReadArgs,
  type SendLendPlanArgs,
} from 'modules/lend';
import { readFreshPublicQuery } from 'modules/query';
import { TxWouldRevertError, useDappStatus } from 'modules/web3';
import { TxAmount } from 'shared/transaction-stage-modal';

import {
  isStEthCollateralToken,
  listLendCollateralTokens,
  type LendCollateralTokens,
} from '../collateral-tokens';
import { findSupplyRefusal } from './supply-rules';

import type { LendSupplyCollateralFormValidatedValues } from './types';

const POSITION_UNAVAILABLE =
  'Could not read your position. Try again in a moment.';

type UseLendSupplyCollateralArgs = {
  // undefined without a deployment on the chain
  readArgs: LendMarketReadArgs | undefined;
  tokens: LendCollateralTokens | undefined;
  analytics?: SendLendPlanArgs['analytics'];
  onRetry?: () => void;
};

/** supplies collateral to the position of the account */
export const useLendSupplyCollateral = ({
  readArgs,
  tokens,
  analytics,
  onRetry,
}: UseLendSupplyCollateralArgs) => {
  const sendLendPlan = useSendLendPlan();
  const queryClient = useQueryClient();
  const { address } = useDappStatus();

  return useCallback(
    async ({ amount, token }: LendSupplyCollateralFormValidatedValues) => {
      invariant(
        readArgs && tokens && address,
        'needs a market and a connected wallet',
      );
      const { deployment, market } = readArgs;
      const { core, bundler } = deployment;
      invariant(
        listLendCollateralTokens(tokens).includes(token),
        'the market does not take this token',
      );
      const isStEth = isStEthCollateralToken(token, tokens);

      let plan;
      if (isStEth) {
        invariant(bundler, 'stETH needs the bundler');
        // the whole stETH amount is wrapped; all of it reaches the position
        plan = buildLendSupplyCollateralStEth({
          market,
          bundler,
          account: address,
          stEthAmount: amount,
        });
      } else {
        plan = buildLendSupplyCollateral({
          core,
          market,
          account: address,
          assets: amount,
        });
      }

      // The rules of the form, on the state of the chain now. A deposit
      // under the threshold does not revert: it would wait on the position,
      // so only this check stops it.
      const checkBeforeSubmit = async () => {
        // the market first: the position is read at the block of its snapshot
        const marketNow = await readFreshPublicQuery(
          queryClient,
          publicLendMarketQuery(readArgs),
        );
        const [positionNow, walletNow] = await Promise.all([
          queryClient.query({
            ...walletLendPositionQueryOptions(readArgs, address),
            staleTime: 0,
          }),
          queryClient.query({
            ...walletLendCollateralWalletQueryOptions(readArgs, address),
            staleTime: 0,
          }),
        ]);
        if (!positionNow.buckets)
          throw new TxWouldRevertError(POSITION_UNAVAILABLE);
        const refusal = findSupplyRefusal({
          amount,
          token,
          isStEth,
          stEthRate: walletNow.stEth?.rate,
          buckets: positionNow.buckets,
          minDeposit: marketNow.activation.minDepositAmount,
          minActivation: marketNow.activation.minActivationAmount,
          hasInstantActivation: walletNow.hasInstantActivation,
          collateralDecimals: market.collateralDecimals,
        });
        if (refusal) throw new TxWouldRevertError(refusal);
      };

      const amountLine = (
        <TxAmount
          symbol={token}
          amount={amount}
          decimals={market.collateralDecimals}
        />
      );

      const { isSuccess } = await sendLendPlan({
        kind: 'lend-supply-collateral',
        chainId: deployment.chainId,
        account: address,
        plan,
        action: 'Supply collateral',
        amountLine,
        submitTitles: {
          sign: 'Confirm collateral supply',
          pending: 'Collateral supply in progress',
        },
        getApprovalLine: (approval) => (
          <TxAmount
            symbol={token}
            amount={approval.amount}
            decimals={market.collateralDecimals}
          />
        ),
        success: { title: 'Supply collateral submitted', subTitle: amountLine },
        tokenSymbol: token,
        analytics,
        checkBeforeSubmit,
        onRetry,
      });
      return isSuccess;
    },
    [readArgs, tokens, address, sendLendPlan, queryClient, analytics, onRetry],
  );
};
