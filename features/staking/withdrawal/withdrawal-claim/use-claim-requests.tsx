import { useCallback } from 'react';
import invariant from 'tiny-invariant';
import { useQueryClient, type QueryClient } from '@tanstack/react-query';

import { TOKENS } from 'consts/tokens';
import {
  isStepSettled,
  useDappStatus,
  useTransactionState,
} from 'modules/web3';
import {
  MATOMO_CLICK_EVENTS_TYPES,
  MATOMO_TX_EVENTS_TYPES,
} from 'consts/matomo';
import {
  AWAITING_BLOCK_CONFIRMATION,
  runGuardedSubmit,
  TxAmount,
  txFlowModalStages,
} from 'shared/transaction-stage-modal';
import { stakingKeys } from 'features/staking/query-keys';

import { useTxSubmitTools, type TxSubmitTools } from '../../utils';
import {
  useRequestsChainId,
  type RequestStatusClaimable,
  type WithdrawalRequests,
} from '../requests';
import { CLAIM_KIND, isClaimPending, withoutClaimed } from './claim-state';

const CLAIM_STEP = 'claim';

type ClaimEnvironment = {
  tools: TxSubmitTools;
  /** the chain the requests were read on */
  chainId: number;
  queryClient: QueryClient;
  /** Try again: the owner claims again with the current account and the requests still ready */
  retry: () => void;
};

/** one claim tx; requests in the queue's order, with the hints read with them */
const claimRequests = async (
  requests: readonly RequestStatusClaimable[],
  environment: ClaimEnvironment,
): Promise<{ isSuccess: boolean }> => {
  const { tools, chainId, queryClient, retry } = environment;
  const { withdraw } = tools.lidoSDK;
  const requestsIds = requests.map(({ id }) => id);
  const hints = requests.map(({ hint }) => hint);
  const amount = requests.reduce((sum, r) => sum + r.claimableEth, 0n);
  const amountLine = <TxAmount symbol="ETH" amount={amount} />;
  const claimed = new Set(requests.map(({ stringId }) => stringId));
  // an in-flight read predates the claim: cancelled, so it can't bring the
  // claimed requests back
  const requestsKey = stakingKeys.withdrawal.requests({
    chainId,
    account: tools.account,
  });
  const dropClaimed = async () => {
    await queryClient.cancelQueries({ queryKey: requestsKey });
    queryClient.setQueriesData<WithdrawalRequests>(
      { queryKey: requestsKey },
      (data) => data && withoutClaimed(data, claimed),
    );
  };
  const signTexts = {
    title: 'Confirm claiming',
    subTitle: amountLine,
    description: 'Proceed in your wallet',
  };

  let isLanded = false;
  // the requests and the SDK are of the dapp chain: the wallet sends there
  const result = await runGuardedSubmit(
    {
      name: CLAIM_KIND,
      chainId,
      wagmiConfig: tools.wagmiConfig,
      queryClient,
      startRun: tools.startTransactionRun,
      analytics: {
        start: MATOMO_TX_EVENTS_TYPES.withdrawalClaimStart,
        finish: MATOMO_TX_EVENTS_TYPES.withdrawalClaimFinish,
      },
    },
    async () => {
      // the requests modal is gone: show the claim while it prepares
      tools.dispatchTransactionModal({ type: 'loading', ...signTexts });
      const stages = txFlowModalStages({
        dispatch: tools.dispatchTransactionModal,
        chainId,
        retry,
        analytics: {
          txLink: MATOMO_CLICK_EVENTS_TYPES.claimViewOnEtherscanSuccessTemplate,
        },
        steps: {
          [CLAIM_STEP]: {
            sign: signTexts,
            pending: {
              title: 'Claiming in progress',
              subTitle: amountLine,
              description: AWAITING_BLOCK_CONFIRMATION,
            },
          },
        },
        success: {
          title: 'Claim complete',
          subTitle: amountLine,
          description: 'Claiming completed successfully',
        },
        multisig: {
          title: 'Claim proposed',
          subTitle: amountLine,
          description: 'Confirm the transaction in your multisig wallet',
        },
        failure: { title: 'Claiming transaction failed', subTitle: amountLine },
        rejected: { title: 'Claiming request rejected' },
      });
      const flow = await tools.txFlow({
        transaction: {
          kind: CLAIM_KIND,
          label: 'Claim',
          token: TOKENS.eth,
          amount,
        },

        callsFn: async () => [
          {
            stepId: CLAIM_STEP,
            ...(await withdraw.claim.claimRequestsPopulateTx({
              requestsIds,
              hints,
            })),
          },
        ],
        sendStep: (_step, callback) =>
          withdraw.claim.claimRequests({ requestsIds, hints, callback }),
        ...stages,
        // before the flow ends: the claim no longer counts as on its way then
        onSuccess: async (props) => {
          await dropClaimed();
          return stages.onSuccess?.(props);
        },
      });
      // a stale flow reports no stages, yet its claim may have landed
      isLanded = isStepSettled(flow.ctx, CLAIM_STEP);
      if (isLanded) await dropClaimed();
      return flow;
    },
  );
  // not after a landed claim: a lagging RPC could show the claimed requests
  // ready again
  if (!isLanded) {
    void queryClient.invalidateQueries({
      queryKey: stakingKeys.withdrawal.requests.all,
    });
  }
  return result;
};

type UseClaimRequestsArgs = {
  /** a failed claim's Try again; keep it stable */
  retry: () => void;
};

/** claims with the claim's own tx modal */
export const useClaimRequests = ({ retry }: UseClaimRequestsArgs) => {
  const tools = useTxSubmitTools();
  const chainId = useRequestsChainId();
  const queryClient = useQueryClient();

  return useCallback(
    (requests: readonly RequestStatusClaimable[]) => {
      invariant(tools, 'a claim needs a wallet');
      return claimRequests(requests, { tools, chainId, queryClient, retry });
    },
    [tools, chainId, queryClient, retry],
  );
};

/** a claim of the shown requests is on its way, from the modal or a shortcut */
export const useIsClaiming = () => {
  const { address } = useDappStatus();
  const chainId = useRequestsChainId();
  return useTransactionState((state) =>
    isClaimPending(state, { chainId, address }),
  );
};
