import { WalletCardStyle } from './styles';
import { WalletCardComponent } from './types';

export const Card: WalletCardComponent = (props) => {
  return <WalletCardStyle color="accent" {...props} />;
};
