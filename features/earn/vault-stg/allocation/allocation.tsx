import { AllocationCard } from 'features/earn/shared/metavault-allocation';
import { METAVAULT_ALLOCATION_TOOLTIP } from 'features/earn/shared/vault-page';

import { useSTGAllocation } from './hooks/use-stg-allocation';

export const Allocation = () => {
  const { data, isLoading } = useSTGAllocation();

  return (
    <AllocationCard
      data={data}
      isLoading={isLoading}
      isError={false}
      updatedTooltip={METAVAULT_ALLOCATION_TOOLTIP}
    />
  );
};
