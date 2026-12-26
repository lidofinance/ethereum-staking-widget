import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest';

vi.mock('utils/standardFetcher', () => ({
  standardFetcher: vi.fn(),
}));

import {
  validateSignTypedData,
  validateCowSwapOrderMessage,
} from '../validate-typed-message';
import { TRANSACTION_ERROR } from '../../consts';
import { standardFetcher } from 'utils/standardFetcher';

import mainnetNetwork from 'networks/mainnet.json';
import sepoliaNetwork from 'networks/sepolia.json';

import {
  ATTACKER,
  CHAIN_MAINNET,
  CHAIN_SEPOLIA,
  MAINNET_CTX,
  MAINNET_TX_CONFIG,
  SEPOLIA_CTX,
  SIGNER,
  TEST_APP_CODE,
  hashFullAppData,
} from '../../__tests__/fixtures';

// All addresses from network configs (source of truth)
const COW_SETTLEMENT = mainnetNetwork.contracts.cowSettlement.toLowerCase();
const STETH = mainnetNetwork.contracts.lido.toLowerCase();
const WSTETH = mainnetNetwork.contracts.wsteth.toLowerCase();
const WETH = mainnetNetwork.contracts.weth.toLowerCase();
const USDC = mainnetNetwork.contracts.usdc.toLowerCase();
const USDT = mainnetNetwork.contracts.usdt.toLowerCase();
const USDS = mainnetNetwork.contracts.usds.toLowerCase();
const WBTC = mainnetNetwork.contracts.wbtc.toLowerCase();
const FEE_RECIPIENT = mainnetNetwork.contracts.daoAgent.toLowerCase();

const SEPOLIA_STETH = sepoliaNetwork.contracts.lido.toLowerCase();
const SEPOLIA_COW_SETTLEMENT =
  sepoliaNetwork.contracts.cowSettlement.toLowerCase();
const SEPOLIA_WETH = sepoliaNetwork.contracts.weth.toLowerCase();
const SEPOLIA_FEE_RECIPIENT = sepoliaNetwork.contracts.daoAgent.toLowerCase();

const ETH_ADDRESS = '0xeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee';

// ---- App data response helper ----

const REAL_APP_DATA_HASH =
  '0x04c6e64bf43a255e35ceb6178cc12b21d3feb190c8cf003927f868dcd1a6c189';

type AppDataOverrides = {
  appCode?: string;
  orderClass?: string;
  volumeBps?: number;
  slippageBips?: number;
  smartSlippage?: boolean;
  enableWaitForCow?: boolean;
  extraMetadata?: Record<string, unknown>;
};

const buildAppDataResponse = (
  feeRecipient: string,
  overrides: AppDataOverrides = {},
) => {
  const fullAppData = JSON.stringify({
    appCode: overrides.appCode ?? 'Lido dApp Staking',
    metadata: {
      orderClass: { orderClass: overrides.orderClass ?? 'market' },
      partnerFee: {
        recipient: feeRecipient,
        volumeBps: overrides.volumeBps ?? 30,
      },
      quote: {
        slippageBips: overrides.slippageBips ?? 100,
        smartSlippage: overrides.smartSlippage ?? false,
      },
      widget: {
        appCode: 'Lido dApp Staking',
        environment: 'mainnet',
      },
      ...(overrides.enableWaitForCow === undefined
        ? {}
        : { enableWaitForCow: overrides.enableWaitForCow }),
      ...overrides.extraMetadata,
    },
    version: '1.0.0',
  });
  return { fullAppData };
};

// Default appData document the fetch mock returns, and its canonical hash.
// Orders must carry this hash in their appData field to pass validation.
const DEFAULT_APP_DATA_RESPONSE = buildAppDataResponse(FEE_RECIPIENT);
const APP_DATA = hashFullAppData(DEFAULT_APP_DATA_RESPONSE.fullAppData);

// ---- EIP-712 type definitions ----

const EIP712_DOMAIN_TYPES = [
  { name: 'name', type: 'string' },
  { name: 'version', type: 'string' },
  { name: 'chainId', type: 'uint256' },
  { name: 'verifyingContract', type: 'address' },
] as const;

const ORDER_TYPES = [
  { name: 'sellToken', type: 'address' },
  { name: 'buyToken', type: 'address' },
  { name: 'receiver', type: 'address' },
  { name: 'sellAmount', type: 'uint256' },
  { name: 'buyAmount', type: 'uint256' },
  { name: 'validTo', type: 'uint32' },
  { name: 'appData', type: 'bytes32' },
  { name: 'feeAmount', type: 'uint256' },
  { name: 'kind', type: 'string' },
  { name: 'partiallyFillable', type: 'bool' },
  { name: 'sellTokenBalance', type: 'string' },
  { name: 'buyTokenBalance', type: 'string' },
] as const;

// ---- Param builders ----

type OrderOverrides = {
  signer?: string;
  chainId?: number;
  verifyingContract?: string;
  sellToken?: string;
  buyToken?: string;
  receiver?: string;
  domainName?: string;
  version?: string;
  primaryType?: string;
  kind?: string;
  partiallyFillable?: boolean;
  sellTokenBalance?: string;
  buyTokenBalance?: string;
  validTo?: number;
  appData?: string;
  sellAmount?: string;
  buyAmount?: string;
  feeAmount?: string;
};

const buildTypedDataParams = (overrides: OrderOverrides = {}) => {
  const signer = overrides.signer ?? SIGNER;
  // Within MAX_ORDER_AGE_SECONDS (30 min) so the validTo check passes
  const defaultValidTo = Math.floor(Date.now() / 1000) + 600;
  const order = {
    domain: {
      name: overrides.domainName ?? 'Gnosis Protocol',
      version: overrides.version ?? 'v2',
      chainId: overrides.chainId ?? CHAIN_MAINNET,
      verifyingContract: overrides.verifyingContract ?? COW_SETTLEMENT,
    },
    message: {
      sellToken: overrides.sellToken ?? STETH,
      buyToken: overrides.buyToken ?? WETH,
      sellAmount: overrides.sellAmount ?? '1000000000000000000',
      buyAmount: overrides.buyAmount ?? '950000000000000000',
      validTo: overrides.validTo ?? defaultValidTo,
      kind: overrides.kind ?? 'sell',
      partiallyFillable: overrides.partiallyFillable ?? false,
      appData: overrides.appData ?? APP_DATA,
      receiver: overrides.receiver ?? signer,
      feeAmount: overrides.feeAmount ?? '0',
      sellTokenBalance: overrides.sellTokenBalance ?? 'erc20',
      buyTokenBalance: overrides.buyTokenBalance ?? 'erc20',
    },
    primaryType: overrides.primaryType ?? 'Order',
    types: {
      EIP712Domain: EIP712_DOMAIN_TYPES,
      Order: ORDER_TYPES,
    },
  };
  return [signer, JSON.stringify(order)];
};

type CancelOverrides = {
  signer?: string;
  chainId?: number;
  verifyingContract?: string;
  orderUid?: string;
};

const buildCancelParams = (overrides: CancelOverrides = {}) => {
  const signer = overrides.signer ?? SIGNER;
  const order = {
    domain: {
      name: 'Gnosis Protocol',
      version: 'v2',
      chainId: overrides.chainId ?? CHAIN_MAINNET,
      verifyingContract: overrides.verifyingContract ?? COW_SETTLEMENT,
    },
    message: {
      orderUids: [overrides.orderUid ?? '0x1234'],
    },
    primaryType: 'OrderCancellations',
    types: {
      EIP712Domain: EIP712_DOMAIN_TYPES,
      OrderCancellations: [{ name: 'orderUids', type: 'bytes[]' }],
    },
  };
  return [signer, JSON.stringify(order)];
};

// ---- Setup / teardown ----

beforeEach(() => {
  vi.mocked(standardFetcher).mockResolvedValue(DEFAULT_APP_DATA_RESPONSE);
});

afterEach(() => vi.resetAllMocks());

// ================================================================

describe('validateSignTypedData', () => {
  describe('happy path', () => {
    it('allows valid stETH → WETH order on mainnet', async () => {
      const result = await validateSignTypedData(
        buildTypedDataParams(),
        MAINNET_CTX,
      );
      expect(result.allowed).toBe(true);
    });

    it('allows wstETH → USDC order', async () => {
      const result = await validateSignTypedData(
        buildTypedDataParams({ sellToken: WSTETH, buyToken: USDC }),
        MAINNET_CTX,
      );
      expect(result.allowed).toBe(true);
    });

    it('allows stETH → USDT order', async () => {
      const result = await validateSignTypedData(
        buildTypedDataParams({ buyToken: USDT }),
        MAINNET_CTX,
      );
      expect(result.allowed).toBe(true);
    });

    it('allows stETH → USDS order', async () => {
      const result = await validateSignTypedData(
        buildTypedDataParams({ buyToken: USDS }),
        MAINNET_CTX,
      );
      expect(result.allowed).toBe(true);
    });

    it('allows stETH → WBTC order', async () => {
      const result = await validateSignTypedData(
        buildTypedDataParams({ buyToken: WBTC }),
        MAINNET_CTX,
      );
      expect(result.allowed).toBe(true);
    });

    it('allows stETH → ETH (0xeeee) order', async () => {
      const result = await validateSignTypedData(
        buildTypedDataParams({ buyToken: ETH_ADDRESS }),
        MAINNET_CTX,
      );
      expect(result.allowed).toBe(true);
    });

    it('allows valid order on Sepolia', async () => {
      const sepoliaAppData = buildAppDataResponse(SEPOLIA_FEE_RECIPIENT);
      vi.mocked(standardFetcher).mockResolvedValue(sepoliaAppData);
      const result = await validateSignTypedData(
        buildTypedDataParams({
          chainId: CHAIN_SEPOLIA,
          verifyingContract: SEPOLIA_COW_SETTLEMENT,
          sellToken: SEPOLIA_STETH,
          buyToken: SEPOLIA_WETH,
          appData: hashFullAppData(sepoliaAppData.fullAppData),
        }),
        SEPOLIA_CTX,
      );
      expect(result.allowed).toBe(true);
    });

    it('normalises checksummed signer address', async () => {
      const checksummed = '0xF39Fd6e51aad88F6f4ce6aB8827279cffFb92266';
      const result = await validateSignTypedData(
        buildTypedDataParams({ signer: checksummed }),
        {
          chainId: CHAIN_MAINNET,
          signer: checksummed,
          networkTxConfig: MAINNET_TX_CONFIG,
          appCode: TEST_APP_CODE,
        },
      );
      expect(result.allowed).toBe(true);
    });

    it('allows order with real production appData', async () => {
      vi.mocked(standardFetcher).mockResolvedValue({
        fullAppData: JSON.stringify({
          appCode: 'Lido Staking Widget',
          metadata: {
            orderClass: {
              orderClass: 'market',
            },
            partnerFee: {
              recipient: '0x3e40d73eb977dc6a537af587d48316fee66e9c8c',
              volumeBps: 30,
            },
            quote: {
              slippageBips: 300,
              smartSlippage: true,
            },
            widget: {
              appCode: 'CoW Swap',
              environment: 'production',
            },
          },
          version: '1.14.0',
        }),
      });
      const result = await validateSignTypedData(
        buildTypedDataParams({ appData: REAL_APP_DATA_HASH }),
        // hash is from a real order placed under the legacy appCode
        { ...MAINNET_CTX, appCode: 'Lido Staking Widget' },
      );
      expect(result.allowed).toBe(true);
    });
  });

  describe('result shape', () => {
    it('returns parsed order message as result on success', async () => {
      const result = await validateSignTypedData(
        buildTypedDataParams(),
        MAINNET_CTX,
      );
      expect(result.allowed).toBe(true);
      if (!result.allowed) return;
      expect(result.result).toBeDefined();
      if (!result.result) return;
      expect(result.result.sellToken).toBe(STETH);
      expect(result.result.buyToken).toBe(WETH);
      expect(result.result.sellAmount).toBe(1000000000000000000n);
      expect(result.result.buyAmount).toBe(950000000000000000n);
      expect(result.result.feeAmount).toBe(0n);
      expect(result.result.kind).toBe('sell');
      expect(result.result.partiallyFillable).toBe(false);
    });
  });

  describe('invalid params', () => {
    it('rejects undefined params', async () => {
      const result = await validateSignTypedData(undefined, MAINNET_CTX);
      expect(result.allowed).toBe(false);
      expect(result.reason).toBeDefined();
    });

    it('rejects non-array params', async () => {
      const result = await validateSignTypedData({}, MAINNET_CTX);
      expect(result.allowed).toBe(false);
    });

    it('rejects when signer element is not an address', async () => {
      const result = await validateSignTypedData(
        ['not-an-address', '{}'],
        MAINNET_CTX,
      );
      expect(result.allowed).toBe(false);
    });

    it('rejects when typed data element is not a JSON string', async () => {
      const result = await validateSignTypedData(
        [SIGNER, 'not-json{{{'],
        MAINNET_CTX,
      );
      expect(result.allowed).toBe(false);
      expect(result.reason).toBeDefined();
    });

    it('rejects when typed data JSON has wrong domain name', async () => {
      const result = await validateSignTypedData(
        buildTypedDataParams({ domainName: 'Evil Protocol' }),
        MAINNET_CTX,
      );
      expect(result.allowed).toBe(false);
    });

    it('rejects when typed data JSON has wrong version', async () => {
      const result = await validateSignTypedData(
        buildTypedDataParams({ version: 'v1' }),
        MAINNET_CTX,
      );
      expect(result.allowed).toBe(false);
    });

    it('rejects when primaryType is not Order', async () => {
      const result = await validateSignTypedData(
        buildTypedDataParams({ primaryType: 'Transfer' }),
        MAINNET_CTX,
      );
      expect(result.allowed).toBe(false);
    });

    it('rejects when kind is not sell', async () => {
      const result = await validateSignTypedData(
        buildTypedDataParams({ kind: 'buy' }),
        MAINNET_CTX,
      );
      expect(result.allowed).toBe(false);
    });

    it('rejects when partiallyFillable is true', async () => {
      const result = await validateSignTypedData(
        buildTypedDataParams({ partiallyFillable: true }),
        MAINNET_CTX,
      );
      expect(result.allowed).toBe(false);
    });

    it('rejects when sellTokenBalance is not erc20', async () => {
      const result = await validateSignTypedData(
        buildTypedDataParams({ sellTokenBalance: 'external' }),
        MAINNET_CTX,
      );
      expect(result.allowed).toBe(false);
    });

    it('rejects when sellAmount is not a valid bigint string', async () => {
      // bigintStringSchema rejects a non-numeric amount (BigInt() throws).
      const result = await validateSignTypedData(
        buildTypedDataParams({ sellAmount: 'not-a-number' }),
        MAINNET_CTX,
      );
      expect(result.allowed).toBe(false);
      expect(result.reason).toBeDefined();
    });

    it('rejects when sellAmount is a negative bigint string', async () => {
      const result = await validateSignTypedData(
        buildTypedDataParams({ sellAmount: '-1' }),
        MAINNET_CTX,
      );
      expect(result.allowed).toBe(false);
    });
  });

  describe('signer / chain / contract checks', () => {
    it('rejects when params signer differs from ctx.signer', async () => {
      const result = await validateSignTypedData(
        buildTypedDataParams({ signer: ATTACKER }),
        MAINNET_CTX,
      );
      expect(result.allowed).toBe(false);
      expect(result.reason).toBeDefined();
    });

    it('rejects when domain chainId differs from ctx.chainId', async () => {
      const result = await validateSignTypedData(
        buildTypedDataParams({ chainId: CHAIN_SEPOLIA }),
        MAINNET_CTX,
      );
      expect(result.allowed).toBe(false);
      expect(result.reason).toBeDefined();
    });

    it('rejects when verifyingContract is not CoW Settlement', async () => {
      const result = await validateSignTypedData(
        buildTypedDataParams({ verifyingContract: ATTACKER }),
        MAINNET_CTX,
      );
      expect(result.allowed).toBe(false);
      expect(result.reason).toBeDefined();
    });
  });

  describe('token allowlist', () => {
    it('rejects sell token not in allowlist', async () => {
      const result = await validateSignTypedData(
        buildTypedDataParams({ sellToken: WETH }),
        MAINNET_CTX,
      );
      expect(result.allowed).toBe(false);
      expect(result.reason).toBeDefined();
    });

    it('rejects buy token not in allowlist', async () => {
      const result = await validateSignTypedData(
        buildTypedDataParams({ buyToken: STETH }),
        MAINNET_CTX,
      );
      expect(result.allowed).toBe(false);
      expect(result.reason).toBeDefined();
    });

    it('rejects order selling a token for itself', async () => {
      const ctx = {
        ...MAINNET_CTX,
        networkTxConfig: {
          ...MAINNET_TX_CONFIG,
          buyTokens: new Set([...MAINNET_TX_CONFIG.buyTokens, STETH]),
        },
      } as typeof MAINNET_CTX;
      const result = await validateSignTypedData(
        buildTypedDataParams({ sellToken: STETH, buyToken: STETH }),
        ctx,
      );
      expect(result).toEqual({
        allowed: false,
        reason: TRANSACTION_ERROR(2039),
      });
    });

    it.each([
      ['1 wei', '1'],
      ['100 stETH', '100000000000000000000'],
    ])('rejects order with %s signed fee', async (_, feeAmount) => {
      const result = await validateSignTypedData(
        buildTypedDataParams({ feeAmount }),
        MAINNET_CTX,
      );
      expect(result).toEqual({
        allowed: false,
        reason: TRANSACTION_ERROR(2050),
      });
    });

    it('rejects arbitrary attacker address as sell token', async () => {
      const result = await validateSignTypedData(
        buildTypedDataParams({ sellToken: ATTACKER }),
        MAINNET_CTX,
      );
      expect(result.allowed).toBe(false);
    });

    it('rejects mainnet sell token on Sepolia', async () => {
      const result = await validateSignTypedData(
        buildTypedDataParams({
          chainId: CHAIN_SEPOLIA,
          verifyingContract: SEPOLIA_COW_SETTLEMENT,
          sellToken: STETH,
          buyToken: SEPOLIA_WETH,
        }),
        SEPOLIA_CTX,
      );
      expect(result.allowed).toBe(false);
      expect(result.reason).toBeDefined();
    });
  });

  describe('receiver validation', () => {
    it('rejects when receiver differs from signer', async () => {
      const result = await validateSignTypedData(
        buildTypedDataParams({ receiver: ATTACKER }),
        MAINNET_CTX,
      );
      expect(result.allowed).toBe(false);
      expect(result.reason).toBeDefined();
    });

    it('rejects real stETH→ETH order with receiver replaced by attacker', async () => {
      vi.mocked(standardFetcher).mockResolvedValue({
        fullAppData: JSON.stringify({
          appCode: 'Lido dApp Staking',
          metadata: {
            orderClass: { orderClass: 'market' },
            partnerFee: {
              recipient: '0x3e40d73eb977dc6a537af587d48316fee66e9c8c',
              volumeBps: 30,
            },
            quote: { slippageBips: 300, smartSlippage: true },
            widget: { appCode: 'CoW Swap', environment: 'production' },
          },
          version: '1.14.0',
        }),
      });
      // Real order with receiver swapped to attacker; receiver check fires before validTo check
      const result = await validateSignTypedData(
        buildTypedDataParams({
          sellToken: STETH,
          buyToken: ETH_ADDRESS,
          sellAmount: '4497656450651374',
          buyAmount: '3757899892262334',
          feeAmount: '0',
          validTo: 1780074458,
          appData: REAL_APP_DATA_HASH,
          receiver: ATTACKER,
        }),
        MAINNET_CTX,
      );
      expect(result.allowed).toBe(false);
      expect(result.reason).toBeDefined();
    });
  });

  describe('validTo checks', () => {
    it('rejects expired validTo', async () => {
      const expiredValidTo = Math.floor(Date.now() / 1000) - 60;
      const result = await validateSignTypedData(
        buildTypedDataParams({ validTo: expiredValidTo }),
        MAINNET_CTX,
      );
      expect(result.allowed).toBe(false);
      expect(result.reason).toBeDefined();
    });

    it('rejects validTo too far in future (> MAX_ORDER_AGE_SECONDS = 1800s)', async () => {
      const tooFarValidTo = Math.floor(Date.now() / 1000) + 1800 + 600;
      const result = await validateSignTypedData(
        buildTypedDataParams({ validTo: tooFarValidTo }),
        MAINNET_CTX,
      );
      expect(result.allowed).toBe(false);
      expect(result.reason).toBeDefined();
    });
  });

  describe('appData validation', () => {
    it('rejects when fetch fails (network error)', async () => {
      vi.mocked(standardFetcher).mockRejectedValue(new Error('Network error'));
      const result = await validateSignTypedData(
        buildTypedDataParams(),
        MAINNET_CTX,
      );
      expect(result.allowed).toBe(false);
      expect(result.reason).toBeDefined();
    });

    it('rejects when appData appCode differs from integration appCode', async () => {
      vi.mocked(standardFetcher).mockResolvedValue(
        buildAppDataResponse(FEE_RECIPIENT, { appCode: 'Evil App' }),
      );
      const result = await validateSignTypedData(
        buildTypedDataParams(),
        MAINNET_CTX,
      );
      expect(result.allowed).toBe(false);
      expect(result.reason).toBe(TRANSACTION_ERROR(2038));
    });

    it('rejects default appCode for integration with another appCode', async () => {
      const result = await validateSignTypedData(buildTypedDataParams(), {
        ...MAINNET_CTX,
        appCode: 'Lido Swap',
      });
      expect(result.allowed).toBe(false);
      expect(result.reason).toBe(TRANSACTION_ERROR(2038));
    });

    it('allows order with appCode of the integration', async () => {
      const appData = buildAppDataResponse(FEE_RECIPIENT, {
        appCode: 'Lido Swap',
      });
      vi.mocked(standardFetcher).mockResolvedValue(appData);
      const result = await validateSignTypedData(
        buildTypedDataParams({
          appData: hashFullAppData(appData.fullAppData),
        }),
        { ...MAINNET_CTX, appCode: 'Lido Swap' },
      );
      expect(result.allowed).toBe(true);
    });

    it('rejects when partnerFee.volumeBps is wrong', async () => {
      vi.mocked(standardFetcher).mockResolvedValue(
        buildAppDataResponse(FEE_RECIPIENT, { volumeBps: 50 }),
      );
      const result = await validateSignTypedData(
        buildTypedDataParams(),
        MAINNET_CTX,
      );
      expect(result.allowed).toBe(false);
      expect(result.reason).toBeDefined();
    });

    it('rejects when slippageBips > 300', async () => {
      vi.mocked(standardFetcher).mockResolvedValue(
        buildAppDataResponse(FEE_RECIPIENT, { slippageBips: 301 }),
      );
      const result = await validateSignTypedData(
        buildTypedDataParams(),
        MAINNET_CTX,
      );
      expect(result.allowed).toBe(false);
      expect(result.reason).toBeDefined();
    });

    it('rejects when orderClass is not market', async () => {
      vi.mocked(standardFetcher).mockResolvedValue(
        buildAppDataResponse(FEE_RECIPIENT, { orderClass: 'limit' }),
      );
      const result = await validateSignTypedData(
        buildTypedDataParams(),
        MAINNET_CTX,
      );
      expect(result.allowed).toBe(false);
      expect(result.reason).toBeDefined();
    });

    it('rejects when partner fee recipient mismatches feeRecipient', async () => {
      vi.mocked(standardFetcher).mockResolvedValue(
        buildAppDataResponse(ATTACKER),
      );
      const result = await validateSignTypedData(
        buildTypedDataParams(),
        MAINNET_CTX,
      );
      expect(result.allowed).toBe(false);
      expect(result.reason).toBeDefined();
    });

    it('allows a market order that opts out of wait for CoW', async () => {
      const appData = buildAppDataResponse(FEE_RECIPIENT, {
        enableWaitForCow: false,
      });
      vi.mocked(standardFetcher).mockResolvedValue(appData);
      const result = await validateSignTypedData(
        buildTypedDataParams({
          appData: hashFullAppData(appData.fullAppData),
        }),
        MAINNET_CTX,
      );
      expect(result.allowed).toBe(true);
    });

    it('rejects an order that waits for CoW', async () => {
      const appData = buildAppDataResponse(FEE_RECIPIENT, {
        enableWaitForCow: true,
      });
      vi.mocked(standardFetcher).mockResolvedValue(appData);
      const result = await validateSignTypedData(
        buildTypedDataParams({
          appData: hashFullAppData(appData.fullAppData),
        }),
        MAINNET_CTX,
      );
      expect(result.allowed).toBe(false);
      expect(result.reason).toBe(TRANSACTION_ERROR(2013));
    });

    it.each(['enableFastPath', 'validFrom'])(
      'rejects appData with the unknown metadata key %s',
      async (key) => {
        const appData = buildAppDataResponse(FEE_RECIPIENT, {
          extraMetadata: { [key]: key === 'validFrom' ? 1 : true },
        });
        vi.mocked(standardFetcher).mockResolvedValue(appData);
        const result = await validateSignTypedData(
          buildTypedDataParams({
            appData: hashFullAppData(appData.fullAppData),
          }),
          MAINNET_CTX,
        );
        expect(result.allowed).toBe(false);
        expect(result.reason).toBe(TRANSACTION_ERROR(2012));
      },
    );

    describe('CoW utm and referrer metadata', () => {
      const validateOrderWithMetadata = async (
        extraMetadata: Record<string, unknown>,
        feeRecipient = FEE_RECIPIENT,
      ) => {
        const appData = buildAppDataResponse(feeRecipient, { extraMetadata });
        vi.mocked(standardFetcher).mockResolvedValue(appData);
        return validateSignTypedData(
          buildTypedDataParams({
            appData: hashFullAppData(appData.fullAppData),
          }),
          MAINNET_CTX,
        );
      };

      it.each([
        ['utm with one key', { utm: { utmSource: 'x' } }],
        [
          'utm with several keys, one outside the standard set',
          { utm: { utmSource: 'x', utmCampaign: 'y', utmFoo: 'z' } },
        ],
        ['empty utm', { utm: {} }],
        [
          'utm with an empty string value',
          { utm: { utmSource: 'x', utmContent: '' } },
        ],
        ['referrer code', { referrer: { code: 'FRIEND-2026' } }],
        [
          'utm together with referrer code',
          { utm: { utmSource: 'x' }, referrer: { code: 'FRIEND-2026' } },
        ],
      ])('allows an order with %s', async (_, extraMetadata) => {
        const result = await validateOrderWithMetadata(extraMetadata);
        expect(result.allowed).toBe(true);
      });

      it.each([
        ['with a number as a value', { utmSource: 1 }],
        ['with a nested object as a value', { utmSource: { nested: 'x' } }],
        ['with null as a value', { utmSource: null }],
        ['that is an array', ['x']],
        ['that is a string', 'x'],
      ])('rejects utm %s', async (_, utm) => {
        const result = await validateOrderWithMetadata({ utm });
        expect(result.allowed).toBe(false);
        expect(result.reason).toBe(TRANSACTION_ERROR(2013));
      });

      it('rejects utm with a __proto__ key', async () => {
        // the schema drops this key, so the hash differs from the order
        const result = await validateOrderWithMetadata({
          utm: JSON.parse('{"utmSource":"x","__proto__":"y"}'),
        });
        expect(result.allowed).toBe(false);
        expect(result.reason).toBe(TRANSACTION_ERROR(2012));
      });

      it('rejects referrer with an extra field', async () => {
        const result = await validateOrderWithMetadata({
          referrer: { code: 'FRIEND-2026', extra: 1 },
        });
        expect(result.allowed).toBe(false);
        expect(result.reason).toBe(TRANSACTION_ERROR(2012));
      });

      it.each([
        ['without a code', {}],
        ['with a number as the code', { code: 1 }],
      ])('rejects referrer %s', async (_, referrer) => {
        const result = await validateOrderWithMetadata({ referrer });
        expect(result.allowed).toBe(false);
        expect(result.reason).toBe(TRANSACTION_ERROR(2013));
      });

      it('still checks the partner fee recipient of an order with utm', async () => {
        const result = await validateOrderWithMetadata(
          { utm: { utmSource: 'x' } },
          ATTACKER,
        );
        expect(result.allowed).toBe(false);
        expect(result.reason).toBe(TRANSACTION_ERROR(2010));
      });
    });

    it('rejects when computed appData hash mismatches order.appData', async () => {
      // Fetch returns the valid default document, but the order carries a
      // different appData hash than the one the validator derives from it.
      const wrongHash =
        '0x1111111111111111111111111111111111111111111111111111111111111111';
      const result = await validateSignTypedData(
        buildTypedDataParams({ appData: wrongHash }),
        MAINNET_CTX,
      );
      expect(result.allowed).toBe(false);
      expect(result.reason).toBeDefined();
    });
  });
});

describe('validateSignTypedData — order cancellation (OrderCancellations)', () => {
  it('allows a valid cancellation on mainnet', async () => {
    const result = await validateSignTypedData(
      buildCancelParams(),
      MAINNET_CTX,
    );
    expect(result.allowed).toBe(true);
  });

  it('rejects cancellation when domain chainId differs from ctx.chainId', async () => {
    const result = await validateSignTypedData(
      buildCancelParams({ chainId: CHAIN_SEPOLIA }),
      MAINNET_CTX,
    );
    expect(result.allowed).toBe(false);
    expect(result.reason).toBe(TRANSACTION_ERROR(2057));
  });

  it('rejects cancellation when verifyingContract is not CoW Settlement', async () => {
    const result = await validateSignTypedData(
      buildCancelParams({ verifyingContract: ATTACKER }),
      MAINNET_CTX,
    );
    expect(result.allowed).toBe(false);
    expect(result.reason).toBe(TRANSACTION_ERROR(2021));
  });

  it('rejects cancellation with more than one order UID', async () => {
    // schema requires exactly one order UID
    const order = {
      domain: {
        name: 'Gnosis Protocol',
        version: 'v2',
        chainId: CHAIN_MAINNET,
        verifyingContract: COW_SETTLEMENT,
      },
      message: { orderUids: ['0x1234', '0x5678'] },
      primaryType: 'OrderCancellations',
      types: {
        EIP712Domain: EIP712_DOMAIN_TYPES,
        OrderCancellations: [{ name: 'orderUids', type: 'bytes[]' }],
      },
    };
    const result = await validateSignTypedData(
      [SIGNER, JSON.stringify(order)],
      MAINNET_CTX,
    );
    expect(result.allowed).toBe(false);
  });
});

describe('validateCowSwapOrderMessage — prefetched appData', () => {
  // A valid, in-window order message (bigint amounts) used to exercise the
  // prefetched-appData branch directly.
  const buildOrderMessage = () => ({
    sellToken: STETH as `0x${string}`,
    buyToken: WETH as `0x${string}`,
    sellAmount: 1000000000000000000n,
    buyAmount: 950000000000000000n,
    validTo: Math.floor(Date.now() / 1000) + 600,
    kind: 'sell' as const,
    partiallyFillable: false as const,
    appData: APP_DATA,
    receiver: SIGNER,
    feeAmount: 0n,
    sellTokenBalance: 'erc20' as const,
    buyTokenBalance: 'erc20' as const,
  });

  it('rejects when prefetched appData fails schema validation', async () => {
    const result = await validateCowSwapOrderMessage(
      buildOrderMessage(),
      MAINNET_CTX,
      { not: 'valid-app-data' } as never,
    );
    expect(result.allowed).toBe(false);
    expect(result.reason).toBeDefined();
    // Fetch must not be used when appData is supplied inline.
    expect(vi.mocked(standardFetcher)).not.toHaveBeenCalled();
  });
});

describe('validateCowSwapOrderMessage — hooks in appData', () => {
  const validHook = {
    callData: '0x1234' as const,
    dappId: 'test-dapp',
    gasLimit: '21000',
    target: '0x1111111111111111111111111111111111111111' as const,
  };

  const buildAppDataWithHooks = (
    feeRecipient: string,
    hooks: { pre?: (typeof validHook)[]; post?: (typeof validHook)[] },
  ) => {
    const fullAppData = JSON.stringify({
      appCode: 'Lido dApp Staking',
      metadata: {
        orderClass: { orderClass: 'market' },
        partnerFee: { recipient: feeRecipient, volumeBps: 30 },
        quote: { slippageBips: 100, smartSlippage: false },
        widget: { appCode: 'Lido dApp Staking', environment: 'mainnet' },
        hooks,
      },
      version: '1.0.0',
    });
    return { fullAppData };
  };

  it('rejects order when pre-hooks are present', async () => {
    vi.mocked(standardFetcher).mockResolvedValue(
      buildAppDataWithHooks(FEE_RECIPIENT, { pre: [validHook] }),
    );
    const result = await validateSignTypedData(
      buildTypedDataParams(),
      MAINNET_CTX,
    );
    expect(result.allowed).toBe(false);
    expect(result.reason).toBeDefined();
  });

  it('rejects order when post-hooks are present', async () => {
    vi.mocked(standardFetcher).mockResolvedValue(
      buildAppDataWithHooks(FEE_RECIPIENT, { post: [validHook] }),
    );
    const result = await validateSignTypedData(
      buildTypedDataParams(),
      MAINNET_CTX,
    );
    expect(result.allowed).toBe(false);
    expect(result.reason).toBeDefined();
  });

  it('allows order when hooks field is absent', async () => {
    // Default mock has no hooks — already covered but explicitly test
    const result = await validateSignTypedData(
      buildTypedDataParams(),
      MAINNET_CTX,
    );
    expect(result.allowed).toBe(true);
  });

  it('allows order when hooks object is present but both pre and post are empty arrays', async () => {
    const appData = buildAppDataWithHooks(FEE_RECIPIENT, { pre: [], post: [] });
    vi.mocked(standardFetcher).mockResolvedValue(appData);
    const result = await validateSignTypedData(
      buildTypedDataParams({ appData: hashFullAppData(appData.fullAppData) }),
      MAINNET_CTX,
    );
    expect(result.allowed).toBe(true);
  });
});
