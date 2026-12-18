import { intrinsicApy } from 'modules/lend/math';
import { useLidoApr } from 'shared/hooks/useLidoApr';

import { SpreadValue, type SpreadProps } from './spread-value';

export const Spread = (props: SpreadProps) =>
  props.id === 'eth' ? <StEthSpread {...props} /> : <SpreadValue {...props} />;

const StEthSpread = (props: SpreadProps) => {
  const apr = useLidoApr();
  const intrinsic = apr.isSuccess
    ? intrinsicApy(apr.data.data.smaApr)
    : undefined;
  return (
    <SpreadValue {...props} intrinsic={intrinsic} loading={apr.isLoading} />
  );
};
