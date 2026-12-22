import { defineCloudflareConfig } from '@opennextjs/cloudflare';

/**
 * OpenNext Cloudflare configuration for event-portal.
 *
 * Production: https://nx.tess-portfolio.workers.dev
 * Preview/Test: Vercel (branch deploys)
 *
 * R2 incremental cache omitted for initial deployment.
 * ISR uses in-worker dummy cache until owner opts into R2.
 */
export default defineCloudflareConfig({});
