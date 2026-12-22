/**
 * Cross-app deployment origins (Hobby defaults). Override via env in each runtime.
 */

export const DEPLOYMENT_URL_DEFAULTS = {
  eventPortal: 'https://nx-event-portal.vercel.app',
  eventPortalWorker: 'https://nx.tess-portfolio.workers.dev',
  apiStackVercel: 'https://nx-event-stack-api.vercel.app/api',
  apiStackRender: 'https://nx-event-stack-nest.onrender.com/api',
  storefront: 'https://metalcraft-storefront-eta.vercel.app',
  plinth: 'https://plinth.tess-portfolio.workers.dev',
  aiSearch: 'https://ai.tess-portfolio.workers.dev',
  eventCms: 'https://event-cms.nx-playground.local',
  localPortal: 'http://localhost:3000',
  localApi: 'http://localhost:3001/api',
  localCms: 'http://localhost:3002',
  localAuth: 'http://localhost:3004',
} as const;

export type DeploymentUrlEnv = NodeJS.ProcessEnv | Record<string, string | undefined>;

function readEnv(env: DeploymentUrlEnv | undefined, key: string): string {
  const value = env?.[key];
  return typeof value === 'string' ? value.trim() : '';
}

/** Strip trailing slashes; empty input stays empty. */
export function normalizeDeploymentOrigin(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return '';
  let end = trimmed.length;
  while (end > 0 && trimmed.charCodeAt(end - 1) === 47) {
    end -= 1;
  }
  return end === trimmed.length ? trimmed : trimmed.slice(0, end);
}

export function resolveEventPortalBaseUrl(
  env: DeploymentUrlEnv | undefined = typeof process !== 'undefined'
    ? process.env
    : undefined
): string {
  const fromEnv =
    readEnv(env, 'PORTAL_PUBLIC_URL') ||
    readEnv(env, 'NEXT_PUBLIC_SITE_URL') ||
    readEnv(env, 'NEXT_PUBLIC_EVENT_PORTAL_BASE_URL');
  if (fromEnv) return normalizeDeploymentOrigin(fromEnv);
  const vercelProject = readEnv(env, 'VERCEL_PROJECT_PRODUCTION_URL');
  if (vercelProject) {
    return normalizeDeploymentOrigin(`https://${vercelProject}`);
  }
  const vercelUrl = readEnv(env, 'VERCEL_URL');
  if (vercelUrl) {
    const host = vercelUrl.replace(/^https?:\/\//, '');
    return normalizeDeploymentOrigin(`https://${host}`);
  }
  return DEPLOYMENT_URL_DEFAULTS.eventPortal;
}

export function resolveApiBaseUrl(
  env: DeploymentUrlEnv | undefined = typeof process !== 'undefined'
    ? process.env
    : undefined
): string {
  const fromEnv =
    readEnv(env, 'NEXT_PUBLIC_API_BASE_URL') ||
    readEnv(env, 'VITE_API_BASE_URL') ||
    readEnv(env, 'REACT_APP_API_URL') ||
    readEnv(env, 'EVENT_STACK_NEST_URL');
  if (fromEnv) return normalizeDeploymentOrigin(fromEnv);
  return DEPLOYMENT_URL_DEFAULTS.localApi;
}

export function resolveStorefrontBaseUrl(
  env: DeploymentUrlEnv | undefined = typeof process !== 'undefined'
    ? process.env
    : undefined
): string {
  const fromEnv = readEnv(env, 'NEXT_PUBLIC_STOREFRONT_BASE_URL');
  return fromEnv
    ? normalizeDeploymentOrigin(fromEnv)
    : DEPLOYMENT_URL_DEFAULTS.storefront;
}

export function resolvePlinthBaseUrl(
  env: DeploymentUrlEnv | undefined = typeof process !== 'undefined'
    ? process.env
    : undefined
): string {
  const fromEnv = readEnv(env, 'NEXT_PUBLIC_PLINTH_BASE_URL');
  return fromEnv
    ? normalizeDeploymentOrigin(fromEnv)
    : DEPLOYMENT_URL_DEFAULTS.plinth;
}

export function resolveAiSearchBaseUrl(
  env: DeploymentUrlEnv | undefined = typeof process !== 'undefined'
    ? process.env
    : undefined
): string {
  const fromEnv =
    readEnv(env, 'AI_SEARCH_PORTAL_URL') ||
    readEnv(env, 'NEXT_PUBLIC_AI_SEARCH_PORTAL_URL') ||
    readEnv(env, 'NEXT_PUBLIC_AI_SEARCH_BASE_URL');
  return fromEnv
    ? normalizeDeploymentOrigin(fromEnv)
    : DEPLOYMENT_URL_DEFAULTS.aiSearch;
}

/** Example Plinth lot deep link for CMS forms (not a live lot id). */
export function exampleStorefrontPlinthLotUrl(
  env: DeploymentUrlEnv | undefined = typeof process !== 'undefined'
    ? process.env
    : undefined
): string {
  const base = resolveStorefrontBaseUrl(env);
  return `${base}/en/lots/lot-1`;
}

/** Default CORS origins for Nest when CORS_ORIGIN is unset. */
export function defaultEventStackCorsOrigins(
  env: DeploymentUrlEnv | undefined = typeof process !== 'undefined'
    ? process.env
    : undefined
): string[] {
  const portal = resolveEventPortalBaseUrl(env);
  return [
    portal,
    DEPLOYMENT_URL_DEFAULTS.localPortal,
    DEPLOYMENT_URL_DEFAULTS.localCms,
    DEPLOYMENT_URL_DEFAULTS.localAuth,
  ];
}