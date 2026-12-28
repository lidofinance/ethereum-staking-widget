import { TextLink, Typography } from '@lidofinance/lido-app-ui';

type RequestActionProps = {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  testId: string;
};

// the link on the right side of a request row, e.g. "Claim"
export const RequestAction = ({
  label,
  onClick,
  disabled,
  testId,
}: RequestActionProps) => (
  <Typography as="span" variant="description" weight="semibold">
    <TextLink
      size="inherit"
      onClick={onClick}
      disabled={disabled}
      dataTestId={{ root: testId }}
    >
      {label}
    </TextLink>
  </Typography>
);
