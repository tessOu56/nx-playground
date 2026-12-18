#!/usr/bin/env node
/**
 * Reproducible event-portal perf snapshot (build size + API Cache-Control + optional Lighthouse).
 *
 * Usage:
 *   node scripts/perf/measure-portal.mjs --label after --port 3099
 *   node scripts/perf/measure-portal.mjs --label before --skip-build
 */
import { spawnSync } from 'node:child_process';
import { spawnSync as spawnSyncFs } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const artifactsDir = join(root, 'docs/case-studies/artifacts');

function parseArgs(argv) {
  const args = { label: 'snapshot', port: 3099, skipBuild: false };
  for (let i = 2; i < argv.length; i += 1) {
    if (argv[i] === '--label') args.label = argv[++i];
    else if (argv[i] === '--port') args.port = Number(argv[++i]);
    else if (argv[i] === '--skip-build') args.skipBuild = true;
  }
  return args;
}

function folderBytes(path) {
  const du = spawnSyncFs('du', ['-sb', path], { encoding: 'utf8' });
  if (du.status !== 0) return null;
  const match = du.stdout.trim().match(/^(\d+)/);
  return match ? Number(match[1]) : null;
}

async function fetchHeaders(path, port) {
  const response = await fetch(`http://127.0.0.1:${port}${path}`);
  return {
    status: response.status,
    cacheControl: response.headers.get('cache-control'),
  };
}

async function main() {
  const { label, port, skipBuild } = parseArgs(process.argv);
  await mkdir(artifactsDir, { recursive: true });

  if (!skipBuild) {
    const build = spawnSync(
      'pnpm',
      ['exec', 'nx', 'build', '@nx-playground/event-portal', '--skip-nx-cache'],
      {
        cwd: root,
        env: {
          ...process.env,
          NEXT_PUBLIC_SITE_URL: `http://127.0.0.1:${port}`,
          BETTER_AUTH_URL: `http://127.0.0.1:${port}`,
          BETTER_AUTH_SECRET:
            process.env.BETTER_AUTH_SECRET ?? 'ci-only-better-auth-secret',
          EVENT_STACK_LABELLED_DEMO_BFF: '1',
        },
        stdio: 'inherit',
      }
    );
    if (build.status !== 0) process.exit(build.status ?? 1);
  }

  const staticBytes = folderBytes(
    join(root, 'apps/event-portal/.next/static')
  );

  let apiHeaders = {};
  try {
    apiHeaders = {
      'GET /api/events?limit=5': await fetchHeaders('/api/events?limit=5', port),
      'GET /api/health': await fetchHeaders('/api/health', port),
    };
  } catch (error) {
    apiHeaders = {
      error:
        error instanceof Error
          ? error.message
          : 'Server not reachable; start next start on the port',
    };
  }

  const payload = {
    label,
    measuredAt: new Date().toISOString(),
    environment: {
      node: process.version,
      port,
      EVENT_STACK_LABELLED_DEMO_BFF: '1',
    },
    build: {
      nextStaticBytes: staticBytes,
    },
    apiHeaders,
  };

  const outPath = join(artifactsDir, `${label}-measurements.json`);
  await writeFile(outPath, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
  process.stdout.write(`Wrote ${outPath}\n`);
}

main().catch(error => {
  console.error(error);
  process.exit(1);
});