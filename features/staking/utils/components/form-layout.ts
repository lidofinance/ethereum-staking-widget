import styled from 'styled-components';

import { FormController } from 'shared/hook-form/form-controller';
import { MOBILE_MEDIA } from 'styles/constants';

// a staking card form: its parts stacked
export const StyledFormController = styled(FormController)`
  display: flex;
  width: 100%;
  flex-direction: column;
  gap: var(--lido-app-ui-space-16);

  ${MOBILE_MEDIA} {
    gap: var(--lido-app-ui-space-20);
  }
`;

// a staking card tab: its form, with the note under it
export const TabContent = styled.div`
  display: flex;
  width: 100%;
  flex-direction: column;
  align-items: center;
  gap: var(--lido-app-ui-space-12);
`;
