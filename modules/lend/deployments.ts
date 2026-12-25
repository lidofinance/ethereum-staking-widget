import { isAddressEqual, type Address, type Hash, type Hex } from 'viem';
import { hoodi, mainnet } from 'viem/chains';

export type LendRateModel =
  | { model: 'adaptive'; implementation: Address; config: Address }
  | { model: 'linearKink'; implementation: Address };

// Code constants, not env: one deployment hosts many vaults and token pairs.
export type LendMarket = {
  // URL slug, unique within a deployment
  id: string;
  loanSymbol: string;
  collateralSymbol: string;
  // the collateral earns stETH staking yield
  stEthYield?: boolean;
  loanToken: Address;
  collateralToken: Address;
  oracle: Address;
  oracleCreationTx?: Hash;
  // the router proxy in front of the rate model
  irm: Address;
  // the model the router resolves to; the RPC proxy allows these addresses
  rateModel: LendRateModel;
  controller: Address;
  guardianSignals: Address;
  vault: Address;
  // Keccak-256 of the ABI-encoded (loanToken, collateralToken, oracle, irm, lltv)
  marketId: Hex;
  lltv: bigint;
  // WAD under lltv where every offered Max stops; 1 pp when unset
  liquidationBuffer?: bigint;
  // collateral below this amount does not mature
  minActivation: bigint;
  loanDecimals: number;
  collateralDecimals: number;
  // display precision of amounts
  amountDecimals: number;
};

// One set per deployment. The general adapter is bound to this token trio.
export type LendBundler = {
  bundler3: Address;
  generalAdapter: Address;
  vaultAdapter: Address;
  weth: Address;
  stEth: Address;
  wstEth: Address;
  // the adapter calls this deployment's core
  coreActions: boolean;
};

export type LendDeployment = {
  chainId: number;
  // the indexer of this core: history, transactions and rewards
  indexerUrl: string;
  core: Address;
  bundler?: LendBundler;
  // adapters of earlier bundlers: their calls are still in the indexer history
  previousAdapters?: Address[];
  markets: LendMarket[];
};

const HOODI_PILOT_2_BUNDLER: LendBundler = {
  bundler3: '0x4bF26080218F3F6B369Def91754c85ef7bb48e41',
  generalAdapter: '0xF69F3Eb42d03c54003687350E051723c1213667A',
  vaultAdapter: '0x405C276b6318c401504c18c3D35C16d9DC096089',
  weth: '0xE69a5c6dd88cA798b93c3C92fc50c51Fd5305eB4',
  stEth: '0x3508A952176b3c15387C97BE809eaffB1982176a',
  wstEth: '0x7E99eE3C66636DE415D2d7C880938F2f40f94De4',
  coreActions: true,
};

const HOODI_PILOT_2_ADAPTIVE_IRM = '0x23Af2804c789a65d33FaA218D1C35b090720E70f';

const HOODI_PILOT_GUARDIAN = '0x17155336C62bf6979F992D9948FdAcB38D5546E2';

// Hoodi deployments are not verified on the explorer: the ABIs in `abi/` are the only source.
const HOODI_PILOT_2: LendDeployment = {
  chainId: hoodi.id,
  indexerUrl: 'https://lend-devnet-indexer.testnet.fi',
  core: '0x3DAa6a62cF303627bC680f706551e0cBAe7fd46B',
  bundler: HOODI_PILOT_2_BUNDLER,
  markets: [
    {
      id: 'eth',
      loanSymbol: 'ETH',
      collateralSymbol: 'stETH',
      stEthYield: true,
      loanToken: '0xE69a5c6dd88cA798b93c3C92fc50c51Fd5305eB4',
      collateralToken: '0x7E99eE3C66636DE415D2d7C880938F2f40f94De4',
      oracle: '0xF7dBBf00a760bE340152B4D8f3698766DbD89F8f',
      oracleCreationTx:
        '0xa698cef4f0fe8f246886105a6b10081c5162f585d12dda8194fa395dd197d468',
      irm: '0x65f7365B20A254d247BEB8197Ee25aCB49e8B48c',
      rateModel: {
        model: 'adaptive',
        implementation: HOODI_PILOT_2_ADAPTIVE_IRM,
        config: '0xf7fce30A9651589873B3553456003c176E3DAc4e',
      },
      controller: '0x9fd36f556893F418334CF94d93B05A38A78d634D',
      guardianSignals: HOODI_PILOT_GUARDIAN,
      vault: '0x6164c61DA999505906ebeD2e99B70BE739578EBA',
      marketId:
        '0x2fe05b1670fb6bac6300d07a953bebb0477abadba24c8b0088c43ed40c7e77be',
      lltv: 980000000000000000n,
      minActivation: 10000000000000000000n,
      loanDecimals: 18,
      collateralDecimals: 18,
      amountDecimals: 4,
    },
    {
      id: 'usdc-dejtrsy',
      loanSymbol: 'USDC',
      collateralSymbol: 'deJTRSY',
      loanToken: '0x97bb030B93faF4684eAC76bA0bf3be5ec7140F36',
      collateralToken: '0x858e4D29a1B893bE2B9F0803C2Fc33e28e476f7a',
      oracle: '0x162812105C02C66d9603e0602c9CE0E7872cDb0B',
      oracleCreationTx:
        '0x22b744f41238b72c219316d667052d30df8ea2cc207793eb6acb5d138e82ce18',
      irm: '0x65f7365B20A254d247BEB8197Ee25aCB49e8B48c',
      rateModel: {
        model: 'adaptive',
        implementation: HOODI_PILOT_2_ADAPTIVE_IRM,
        config: '0x331D385F5F57eDBE975f70ac4518B1638c4141DA',
      },
      controller: '0x755eAAd911CF676f5A357B3901bAF82331Ff5d17',
      guardianSignals: HOODI_PILOT_GUARDIAN,
      vault: '0x02AD9d003b582C49149758B5C91276183e014bb4',
      marketId:
        '0x8d485fd934c9d80687d138ac08a76e667ad932dccd18481ed3fd57c219a6a7eb',
      lltv: 965000000000000000n,
      minActivation: 25000_000000000000000000n,
      loanDecimals: 6,
      collateralDecimals: 18,
      amountDecimals: 2,
    },
    {
      id: 'usdc-dejaaa',
      loanSymbol: 'USDC',
      collateralSymbol: 'deJAAA',
      loanToken: '0x97bb030B93faF4684eAC76bA0bf3be5ec7140F36',
      collateralToken: '0x0ba05B26aC55EFD70acE6fd1a02a01750d6FD8cc',
      oracle: '0x948bec65B927F9A68515A11a6275b88eb22a675b',
      oracleCreationTx:
        '0xf2a05efeebf3e051679719dd603c1e6110a45f141570cd7e0fdee711c319a1d6',
      irm: '0x65f7365B20A254d247BEB8197Ee25aCB49e8B48c',
      rateModel: {
        model: 'adaptive',
        implementation: HOODI_PILOT_2_ADAPTIVE_IRM,
        config: '0x1083750fd982EdcbadbcD242A3f1Cf5C96fAb335',
      },
      controller: '0x822E46d05FcD532E10f7404c4C32C8D7818ECc74',
      guardianSignals: HOODI_PILOT_GUARDIAN,
      vault: '0xC2c3008Eef404393d7030913Ab9D1B31566aCF5a',
      marketId:
        '0xa15f860f2c9c560b68c9da4cd8491a827164c5addb4dc727abe45f00474da555',
      lltv: 940000000000000000n,
      minActivation: 25000_000000000000000000n,
      loanDecimals: 6,
      collateralDecimals: 18,
      amountDecimals: 2,
    },
  ],
};

const HOODI_TESTNET_BUNDLER: LendBundler = {
  bundler3: '0x4bF26080218F3F6B369Def91754c85ef7bb48e41',
  generalAdapter: '0xc38648Cb6488C444809354Fa3ce4f1B66F015C5B',
  vaultAdapter: '0x57b125DB2A901A1031D52a1C8Be8Eb9c2EC79a0C',
  weth: '0xE69a5c6dd88cA798b93c3C92fc50c51Fd5305eB4',
  stEth: '0x3508A952176b3c15387C97BE809eaffB1982176a',
  wstEth: '0x7E99eE3C66636DE415D2d7C880938F2f40f94De4',
  coreActions: true,
};

const HOODI_TESTNET_ADAPTIVE_IRM = '0x781f04920A82504B5AE13E02678dFc696eCca892';

const HOODI_TESTNET_GUARDIAN = '0xF46eB3bf7783825B0ffb5f532C148A261Ec518a9';

const HOODI_TESTNET_TREASURY_GUARDIAN =
  '0x576d79cCBe808Ff0d3DA94D1dCb6bf7b24b7B97f';

const HOODI_TESTNET: LendDeployment = {
  chainId: hoodi.id,
  indexerUrl: 'https://lido-lend-indexer.testnet.fi',
  core: '0x78d3262E82A35d290507bCF9B4834735DdA6b854',
  bundler: HOODI_TESTNET_BUNDLER,
  previousAdapters: [
    HOODI_PILOT_2_BUNDLER.generalAdapter,
    HOODI_PILOT_2_BUNDLER.vaultAdapter,
  ],
  markets: [
    {
      id: 'eth',
      loanSymbol: 'ETH',
      collateralSymbol: 'stETH',
      stEthYield: true,
      loanToken: '0xE69a5c6dd88cA798b93c3C92fc50c51Fd5305eB4',
      collateralToken: '0x7E99eE3C66636DE415D2d7C880938F2f40f94De4',
      oracle: '0x2ae747342805632E4909c1230AC2124937074545',
      oracleCreationTx:
        '0x330f5c3585ca2380beeb5e32f796987b7f3ba6e27da92db4b68649cf697840aa',
      irm: '0x88b624325385B3db69Db73A65DAdbaa15DE4406d',
      rateModel: {
        model: 'adaptive',
        implementation: HOODI_TESTNET_ADAPTIVE_IRM,
        config: '0xe01a9F7FB41B7557f00Db1B485bb51cda1A2a003',
      },
      controller: '0x567032366c3Ccc84Af77647fffb3e7a00B8b3008',
      guardianSignals: HOODI_TESTNET_GUARDIAN,
      vault: '0xA5597eF950A9BAA5e00f7138E0fdC9F8bA5a43eE',
      marketId:
        '0x6a1c794db6232d046223fa809c14c59be90eedeb58ba10b9ee00d36e5b8f2f35',
      lltv: 950000000000000000n,
      minActivation: 10000000000000000000n,
      loanDecimals: 18,
      collateralDecimals: 18,
      amountDecimals: 4,
    },
    {
      id: 'usdc-dejtrsy',
      loanSymbol: 'USDC',
      collateralSymbol: 'deJTRSY',
      loanToken: '0x97bb030B93faF4684eAC76bA0bf3be5ec7140F36',
      collateralToken: '0x858e4D29a1B893bE2B9F0803C2Fc33e28e476f7a',
      oracle: '0x0E72534C88AdE58a8B7f238776FFCa58976d5257',
      oracleCreationTx:
        '0x04c5a3b346598647c3f69868a6a4ebce683ec804ba41fac4c7087c6d20b70207',
      irm: '0x88b624325385B3db69Db73A65DAdbaa15DE4406d',
      rateModel: {
        model: 'adaptive',
        implementation: HOODI_TESTNET_ADAPTIVE_IRM,
        config: '0x66F2351c03eFF5C8d56C535369088e644203FBD9',
      },
      controller: '0x0cCa1ee02b2B96A82e6Db25CE8545074A2B343b8',
      guardianSignals: HOODI_TESTNET_TREASURY_GUARDIAN,
      vault: '0x83e7517160E7Af0e9AA1728D1b863268Eb16d8A1',
      marketId:
        '0x42f25dace2f1190febf7b308acb952eeaf708d7d158ee85bbb89079ce0d54e4a',
      lltv: 965000000000000000n,
      minActivation: 25000_000000000000000000n,
      loanDecimals: 6,
      collateralDecimals: 18,
      amountDecimals: 2,
    },
    {
      id: 'usdc-dejaaa',
      loanSymbol: 'USDC',
      collateralSymbol: 'deJAAA',
      loanToken: '0x97bb030B93faF4684eAC76bA0bf3be5ec7140F36',
      collateralToken: '0x0ba05B26aC55EFD70acE6fd1a02a01750d6FD8cc',
      oracle: '0xc6F2a2b48187167058D85cF8782Db8449c603eEe',
      oracleCreationTx:
        '0xd571431617fe830ee1e6719c94cb5e2a0cd9cd9dd2df356f263da89db4d17192',
      irm: '0x88b624325385B3db69Db73A65DAdbaa15DE4406d',
      rateModel: {
        model: 'adaptive',
        implementation: HOODI_TESTNET_ADAPTIVE_IRM,
        config: '0x60871ADFD0C5D364ecb7a6375EaAbf0C9c1FCe55',
      },
      controller: '0x4FcA79FA545bFE66f84957675E3D26a42a4C0Bcc',
      guardianSignals: HOODI_TESTNET_TREASURY_GUARDIAN,
      vault: '0x939AD2d08985E4Ba3D089897d0694740973Fb0A9',
      marketId:
        '0x81570639c5d3923684238c6f55110e9ce46b5b59097560ca37432d188f54401f',
      lltv: 940000000000000000n,
      minActivation: 25000_000000000000000000n,
      loanDecimals: 6,
      collateralDecimals: 18,
      amountDecimals: 2,
    },
  ],
};

const MAINNET_BUNDLER: LendBundler = {
  bundler3: '0x0056b888E90a1b783311351B54B782dE5de61e87',
  generalAdapter: '0x0C6151F0205A6Edf143b42C4f7B4E97a8f099260',
  vaultAdapter: '0xb1A64663B5390Ecf1a582df7e19d0a6753d1B84A',
  weth: '0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2',
  stEth: '0xae7ab96520DE3A18E5e111B5EaAb095312D7fE84',
  wstEth: '0x7f39C581F595B53c5cb19bD0b3f8dA6c935E2Ca0',
  coreActions: true,
};
const MAINNET: LendDeployment = {
  chainId: mainnet.id,
  indexerUrl: 'https://lend-indexer.lido.fi',
  core: '0x026a770badc7126c7252Ef8d407E5b9C56147491',
  bundler: MAINNET_BUNDLER,
  markets: [
    {
      id: 'eth',
      loanSymbol: 'ETH',
      collateralSymbol: 'stETH',
      stEthYield: true,
      loanToken: '0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2',
      collateralToken: '0x7f39C581F595B53c5cb19bD0b3f8dA6c935E2Ca0',
      oracle: '0x20a078F9940dC05C46De4153D1bCbd54D2b5b151',
      oracleCreationTx:
        '0x227d11ff29c521f7af9fa21c1e623a4b4e604cad568b506de18e5e3e17b5c860',
      irm: '0x81B7cC9523B30429110282d90db2fa90ff443d91',
      rateModel: {
        model: 'adaptive',
        implementation: '0xf6f1565F4fD3d29E6bDAb86764A50BCde381422f',
        config: '0x6076f89f5Cd68c526C73eA1F730d9ce8f05301a6',
      },
      controller: '0xCF1B266d320CA9c0d4e13eF2C46465962F040e88',
      guardianSignals: '0xc8a8CBBF4c55980F85332fD8470DF0fC52d690aC',
      vault: '0xd8765FA896be3D30A49B9a7d95453E34E2c7A056',
      marketId:
        '0xe4af8961b4e5a779b85d8c461be1007e4b78a7933976e0a5f23121682020de29',
      lltv: 980000000000000000n,
      minActivation: 10000000000000000000n,
      loanDecimals: 18,
      collateralDecimals: 18,
      amountDecimals: 4,
    },
  ],
};

export const LEND_DEPLOYMENTS = {
  'hoodi-pilot-2': HOODI_PILOT_2,
  'hoodi-testnet': HOODI_TESTNET,
  mainnet: MAINNET,
};

export type LendDeploymentKey = keyof typeof LEND_DEPLOYMENTS;

// the deployment of a chain when LEND_DEPLOYMENT does not name one
const DEFAULT_LEND_DEPLOYMENT: Partial<Record<number, LendDeploymentKey>> = {
  [hoodi.id]: 'hoodi-testnet',
  [mainnet.id]: 'mainnet',
};

const isLendDeploymentKey = (key: string): key is LendDeploymentKey =>
  Object.hasOwn(LEND_DEPLOYMENTS, key);

/** the indexer host without a trailing slash; the override wins over the deployment */
export const resolveLendIndexerUrl = (
  deployment: LendDeployment | undefined,
  override: string | undefined,
) => (override || deployment?.indexerUrl)?.replace(/\/$/, '');

// A key that is unknown or belongs to another chain resolves to the chain default.
export const resolveLendDeployment = (
  chainId: number,
  key: string | undefined,
): LendDeployment | undefined => {
  const requested =
    key && isLendDeploymentKey(key) ? LEND_DEPLOYMENTS[key] : undefined;
  if (requested?.chainId === chainId) return requested;
  const defaultKey = DEFAULT_LEND_DEPLOYMENT[chainId];
  return defaultKey ? LEND_DEPLOYMENTS[defaultKey] : undefined;
};

/** true for an adapter of the bundler of the deployment, the earlier ones included */
export const isLendAdapter = (
  { bundler, previousAdapters = [] }: LendDeployment,
  address: Address | null | undefined,
) =>
  !!address &&
  [
    ...(bundler ? [bundler.generalAdapter, bundler.vaultAdapter] : []),
    ...previousAdapters,
  ].some((adapter) => isAddressEqual(adapter, address));

/** who sends a call of the account to the core: the account, or the adapter in a bundle */
export const listLendCallers = (
  account: Address,
  bundler: LendBundler | undefined,
): Address[] => (bundler ? [account, bundler.generalAdapter] : [account]);

/** true when the bundler wraps and unwraps stETH for the collateral of the market */
export const canUseStEthCollateral = (
  market: Pick<LendMarket, 'collateralToken'>,
  bundler: Pick<LendBundler, 'wstEth' | 'coreActions'> | undefined,
) =>
  !!bundler?.coreActions &&
  isAddressEqual(market.collateralToken, bundler.wstEth);
