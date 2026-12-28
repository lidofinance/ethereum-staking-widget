export const ROUTES = {
  api: {
    configManifest: '/api/config-manifest',
    cspReport: '/api/csp-report',
    geo: '/api/geo',
    portfolioPositions: '/api/portfolio/positions',
    portfolioRewards: '/api/portfolio/rewards',
    portfolioTransactions: '/api/portfolio/transactions',
    rewards: '/api/rewards',
    rpc: '/api/rpc',
    validation: '/api/validation',
    health: '/api/health',
    readiness: '/api/readiness',
    metrics: '/api/metrics',
  },
  health: '/health',
} as const;
