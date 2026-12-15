#!/usr/bin/env node
/**
 * Syncs libs/api-fixtures events into api-mock seed file after edits.
 */
import { copyFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = path.join(root, 'libs/api-fixtures/src/events.json');
const dest = path.join(root, 'apps/api-mock/src/data/events.json');
copyFileSync(src, dest);
console.log('Synced events.json → apps/api-mock/src/data/events.json');