import {
  hashTypedData,
  isAddressEqual,
  isHex,
  recoverAddress,
  type Client,
  type TypedDataDefinition,
} from 'viem';
import { verifyHash } from 'viem/actions';

import { typedMessageSchema } from './validate-typed-message';

// the wallet's signature must be over the typed data the guard validated
export const verifySignedTypedData = async (
  params: unknown,
  signature: unknown,
  publicClient: Client,
): Promise<boolean> => {
  const parseResult = typedMessageSchema.safeParse(params);
  if (!parseResult.success || !isHex(signature)) return false;

  const [signer, typedData] = parseResult.data;
  const { EIP712Domain: _domainTypes, ...types } = typedData.types;

  try {
    const signedTypedData: TypedDataDefinition = {
      domain: typedData.domain,
      types,
      primaryType: typedData.primaryType,
      message: typedData.message,
    };
    const hash = hashTypedData(signedTypedData);

    // EOA signatures are checked locally, without an RPC call
    const recoveredSigner = await recoverAddress({ hash, signature }).catch(
      () => undefined,
    );
    if (recoveredSigner && isAddressEqual(recoveredSigner, signer)) return true;

    // smart account signatures (EIP-1271, EIP-6492)
    return await verifyHash(publicClient, {
      address: signer,
      hash,
      signature,
    });
  } catch {
    return false;
  }
};
