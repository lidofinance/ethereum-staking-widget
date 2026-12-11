import { useForm } from 'react-hook-form';
import {
  Body,
  Button,
  Card,
  H3,
  Input,
  Stack,
  TextLink,
  toast,
} from '@lidofinance/lido-app-ui';

import { useUserConfig } from 'config/user-config';
import { wagmiChainMap } from 'modules/web3/consts/chains';
import {
  RPCErrorType,
  checkRpcUrl,
  getRpcCheckAddress,
} from 'utils/check-rpc-url';

import type { CHAIN_ID } from 'consts/chains';

const RPC_ERROR_TEXTS = {
  [RPCErrorType.URL_IS_NOT_VALID]: 'Given string is not valid url',
  [RPCErrorType.URL_IS_NOT_WORKING]: 'Given url is not working',
  [RPCErrorType.NETWORK_DOES_NOT_MATCH]:
    'Url is working, but network does not match',
};

type RpcUrlFormValues = {
  rpcUrl: string;
};

type RpcUrlFormProps = {
  chainId: CHAIN_ID;
};

// one form per chain: a user on an L2 can replace the endpoint its forms use
const RpcUrlForm = ({ chainId }: RpcUrlFormProps) => {
  const { savedUserConfig, setRpcUrl } = useUserConfig();
  const chainName = wagmiChainMap[chainId]?.name ?? `chain ${chainId}`;
  const { register, handleSubmit, reset, formState } =
    useForm<RpcUrlFormValues>({
      mode: 'onChange',
      defaultValues: { rpcUrl: savedUserConfig.rpcUrls[chainId] ?? '' },
    });

  const validateRpcUrl = async (rpcUrl: string) => {
    if (!rpcUrl) return true;
    const result = await checkRpcUrl(
      rpcUrl,
      chainId,
      getRpcCheckAddress(chainId),
    );
    return result === true || RPC_ERROR_TEXTS[result];
  };

  const save = ({ rpcUrl }: RpcUrlFormValues) => {
    setRpcUrl(chainId, rpcUrl);
    toast({ title: `${chainName} RPC has been saved`, status: 'success' });
  };

  const resetToDefault = () => {
    reset({ rpcUrl: '' });
    setRpcUrl(chainId);
    toast({ title: `${chainName} RPC has been reset`, status: 'success' });
  };

  return (
    <Card as="form" gap={20} align="stretch" onSubmit={handleSubmit(save)}>
      <Input
        label={`${chainName} RPC URL`}
        error={formState.errors.rpcUrl?.message}
        {...register('rpcUrl', { required: true, validate: validateRpcUrl })}
      />
      <Stack direction={{ base: 'row', smDown: 'column' }} gap={12}>
        <Button variant="outline" fullWidth onClick={resetToDefault}>
          Reset to defaults
        </Button>
        <Button
          type="submit"
          fullWidth
          loading={formState.isValidating}
          disabled={!formState.isValid}
        >
          Save
        </Button>
      </Stack>
    </Card>
  );
};

export const SettingsForm = () => {
  const { supportedChainIds } = useUserConfig();

  return (
    <Stack gap={20}>
      {supportedChainIds.map((chainId) => (
        <RpcUrlForm key={chainId} chainId={chainId as CHAIN_ID} />
      ))}
      <Card gap={12}>
        <H3>What are these settings for?</H3>
        <Body color="secondary">
          This website relies on a JSON RPC connection. For more reliable
          operation, consider specifying your own. You can get one at{' '}
          <TextLink size="inherit" href="https://ethereumnodes.com/">
            ethereumnodes.com
          </TextLink>
          .
        </Body>
        <Body color="secondary">
          The settings are saved in your browser&apos;s local storage.
        </Body>
      </Card>
    </Stack>
  );
};
