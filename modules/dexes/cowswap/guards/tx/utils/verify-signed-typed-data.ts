import {
  BaseError,
  encodeDeployData,
  erc6492SignatureValidatorAbi,
  erc6492SignatureValidatorByteCode,
  ExecutionRevertedError,
  hashTypedData,
  hexToBool,
  isAddressEqual,
  isHex,
  recoverAddress,
  type Client,
  type Hex,
  type TypedDataDefinition,
} from 'viem';
import { call } from 'viem/actions';

import { typedMessageSchema } from './validate-typed-message';

// `unverified`: the RPC failed, the signature is neither accepted nor rejected
export type SignedTypedDataCheck = 'valid' | 'mismatch' | 'unverified';

const isRevert = (error: unknown): boolean =>
  error instanceof BaseError &&
  !!error.walk((cause) => cause instanceof ExecutionRevertedError);

// smart account signatures (EIP-1271, EIP-6492), checked by the validator contract run in eth_call;
// viem verifyHash reads a failed RPC as an invalid signature, so the call is made here
const checkContractSignature = async (
  publicClient: Client,
  signer: Hex,
  hash: Hex,
  signature: Hex,
): Promise<SignedTypedDataCheck> => {
  let result: Hex | undefined;
  try {
    ({ data: result } = await call(publicClient, {
      data: encodeDeployData({
        abi: erc6492SignatureValidatorAbi,
        args: [signer, hash, signature],
        bytecode: erc6492SignatureValidatorByteCode,
      }),
    }));
  } catch (error) {
    // a revert is the contract's answer: the signature is invalid
    return isRevert(error) ? 'mismatch' : 'unverified';
  }

  try {
    return result && hexToBool(result) ? 'valid' : 'mismatch';
  } catch {
    return 'mismatch';
  }
};

// the wallet's signature must be over the typed data the guard validated
export const verifySignedTypedData = async (
  params: unknown,
  signature: unknown,
  publicClient: Client,
): Promise<SignedTypedDataCheck> => {
  const parseResult = typedMessageSchema.safeParse(params);
  if (!parseResult.success || !isHex(signature)) return 'mismatch';

  const [signer, typedData] = parseResult.data;
  const { EIP712Domain: _domainTypes, ...types } = typedData.types;

  let hash: Hex;
  try {
    const signedTypedData: TypedDataDefinition = {
      domain: typedData.domain,
      types,
      primaryType: typedData.primaryType,
      message: typedData.message,
    };
    hash = hashTypedData(signedTypedData);
  } catch {
    return 'mismatch';
  }

  // EOA signatures are checked locally, without an RPC call
  const recoveredSigner = await recoverAddress({ hash, signature }).catch(
    () => undefined,
  );
  if (recoveredSigner && isAddressEqual(recoveredSigner, signer)) {
    return 'valid';
  }

  return checkContractSignature(publicClient, signer, hash, signature);
};
