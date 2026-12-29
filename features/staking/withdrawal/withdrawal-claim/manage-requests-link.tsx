import { TextLink } from '@lidofinance/lido-app-ui';

import { useClaim } from './claim-context';

type ManageRequestsLinkProps = {
  /** what goes first, e.g. closing the modal the link sits in */
  onClick?: () => void;
};

/** opens the requests modal; needs the `ClaimProvider` above */
export const ManageRequestsLink = ({ onClick }: ManageRequestsLinkProps) => {
  const { openModal } = useClaim();
  return (
    <TextLink
      onClick={() => {
        onClick?.();
        openModal();
      }}
      dataTestId={{ root: 'manageRequestsLink' }}
    >
      Manage requests
    </TextLink>
  );
};
