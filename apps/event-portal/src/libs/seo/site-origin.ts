/**
 * Canonical public site origin for SEO, AEO, sitemaps, and OG URLs.
 *
 * Reads `NEXT_PUBLIC_SITE_URL` (then `PORTAL_PUBLIC_URL` /
 * `NEXT_PUBLIC_EVENT_PORTAL_BASE_URL`) and falls back to
 * `DEPLOYMENT_URL_DEFAULTS.eventPortalWorker`.
 * Never derived from the inbound Host header. Loopback, localhost, and
 * preview hosts never leak into canonical, Open Graph, or JSON-LD.
 */

import {
  DEPLOYMENT_URL_DEFAULTS,
  normalizeDeploymentOrigin,
  type DeploymentUrlEnv,
} from '@nx-playground/constants';

export type SiteOrigin = `${'http' | 'https'}://${string}`;

const PRODUCTION_ORIGIN = DEPLOYMENT_URL_DEFAULTS.eventPortalWorker;

function runtimeEnv(): DeploymentUrlEnv {
  const g = globalThis as { process?: { env?: DeploymentUrlEnv } };
  return g.process?.env ?? {};
}

function toSiteOrigin(value: string): SiteOrigin {
  const origin = new URL(value).origin;
  if (origin.startsWith('https://') || origin.startsWith('http://')) {
    return origin as SiteOrigin;
  }
  throw new Error('Site origin must resolve to an http(s) origin');
}

function isLoopbackHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  return (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === '0.0.0.0' ||
    host === '::1' ||
    host === '[::1]' ||
    host.endsWith('.localhost')
  );
}

function isPreviewHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  return (
    host.endsWith('.vercel.app') ||
    host.endsWith('.pages.dev') ||
    host.endsWith('.trycloudflare.com') ||
    host.endsWith('.cloudflarepreview.com')
  );
}

function isUsablePublicOrigin(value: string): boolean {
  try {
    const url = new URL(value);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return false;
    if (isLoopbackHost(url.hostname)) return false;
    if (isPreviewHost(url.hostname)) return false;
    return true;
  } catch {
    return false;
  }
}

const ENV_KEYS = [
  'NEXT_PUBLIC_SITE_URL',
  'PORTAL_PUBLIC_URL',
  'NEXT_PUBLIC_EVENT_PORTAL_BASE_URL',
] as const;

/** Resolve the configured public origin (testable; ignores Host). */
export function resolveSiteOrigin(
  env: DeploymentUrlEnv = runtimeEnv()
): SiteOrigin {
  for (const key of ENV_KEYS) {
    const raw = env[key];
    if (typeof raw !== 'string' || !raw.trim()) continue;
    const stripped = normalizeDeploymentOrigin(raw);
    if (isUsablePublicOrigin(stripped)) {
      return toSiteOrigin(stripped);
    }
  }
  return toSiteOrigin(PRODUCTION_ORIGIN);
}

/** Configured public origin. Never derived from the inbound Host header. */
export function getSiteOrigin(): SiteOrigin {
  return resolveSiteOrigin();
}

/** Absolute URL on the canonical origin (`path` should start with `/`). */
export function absoluteUrl(path: string): string {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return new URL(normalized, `${getSiteOrigin()}/`).toString();
}

/** Locale-prefixed path (`path` is locale-neutral, `''` or `/events`). */
export function localePath(locale: string, path: string): string {
  if (!path || path === '/') return `/${locale}`;
  const suffix = path.startsWith('/') ? path : `/${path}`;
  return `/${locale}${suffix}`;
}

export function absoluteLocaleUrl(locale: string, path: string): string {
  return absoluteUrl(localePath(locale, path));
}
