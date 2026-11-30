// Shared production runner for yarn start, Docker and Kubernetes.
process.env.NODE_ENV = 'production';
process.env.COLLECT_METRICS = 'true';
process.env.RUN_STARTUP_CHECKS = 'true';
process.env.RUN_SECRET_ENV_LOGGING = 'true';

// Initialize the logger after setting the production environment and before
// loading Next.js. The server runs in this same process (PID 1 in Docker).
await import('next-logger');
await import('../server.mjs');
