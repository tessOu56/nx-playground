'use strict';

const { existsSync, readFileSync } = require('fs');
const { resolve } = require('path');
const { PrismaClient } = require('@prisma/client');

const REGISTRATION_DISCLAIMER =
  '此處模擬報名，不會扣款；票價為現場費用。';

/** Curated prod Neon demo (ep-broad-moon). Local dev seeds all fixtures when unset. */
const PROD_DEMO_ALWAYS_IDS = new Set([
  'event_mc_anvil_open',
  'event_mc_tokyo_showcase',
  'event_mc_ticket_tbd',
  'event_nestjs',
  'event_summer',
]);

function loadRootEnv(cwd = process.cwd()) {
  for (const name of ['.env', '.env.local']) {
    const filePath = resolve(cwd, name);
    if (!existsSync(filePath)) continue;
    for (const raw of readFileSync(filePath, 'utf8').split(/\r?\n/)) {
      const line = raw.trim();
      if (!line || line.startsWith('#')) continue;
      const eq = line.indexOf('=');
      if (eq <= 0) continue;
      const key = line.slice(0, eq).trim();
      if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(key)) continue;
      if (process.env[key] !== undefined) continue;
      let value = line.slice(eq + 1).trim();
      if (
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))
      ) {
        value = value.slice(1, -1);
      }
      process.env[key] = value;
    }
  }
}

function assertPostgresUrl(url) {
  if (!url || !String(url).trim()) {
    throw new Error(
      'DATABASE_URL is required. Use the existing Neon event-stack URL or local docker postgres (make db-up). SQLite is not the product path.',
    );
  }
  const trimmed = String(url).trim();
  if (
    trimmed.startsWith('file:') ||
    trimmed.includes('mode=memory') ||
    !/^postgres(ql)?:\/\//i.test(trimmed)
  ) {
    throw new Error(
      'DATABASE_URL must be postgresql (Neon or local docker). SQLite file: URLs are not allowed.',
    );
  }
  return trimmed;
}

function readJson(relPath) {
  return JSON.parse(readFileSync(resolve(__dirname, relPath), 'utf8'));
}

function isProdDemoSeed() {
  return process.env.SEED_MODE === 'prod-demo';
}

function includeEventForSeed(event) {
  if (!isProdDemoSeed()) return true;
  if (PROD_DEMO_ALWAYS_IDS.has(event.id)) return true;
  if (event.source === 'metalcraft' && event.status === 'published') return true;
  if (event.source === 'sample' && event.status === 'published') return true;
  return false;
}

function enrichEventData(data) {
  const base =
    data && typeof data === 'object' && !Array.isArray(data)
      ? { ...data }
      : {};
  return {
    ...base,
    registrationDisclaimer: REGISTRATION_DISCLAIMER,
  };
}

async function seedIdentityDemo(prisma) {
  if (!isProdDemoSeed()) return;
  const organizerId = 'seed_demo_organizer';
  const adminId = 'seed_demo_admin';
  for (const row of [
    {
      id: organizerId,
      name: 'Demo Organizer',
      email: 'organizer@seed.demo.local',
      role: 'organizer',
    },
    {
      id: adminId,
      name: 'Demo Admin',
      email: 'admin@seed.demo.local',
      role: 'admin',
    },
  ]) {
    await prisma.identityUser.upsert({
      where: { id: row.id },
      create: {
        id: row.id,
        name: row.name,
        email: row.email,
        emailVerified: true,
      },
      update: { name: row.name, email: row.email },
    });
    await prisma.userRole.upsert({
      where: { userId_role: { userId: row.id, role: row.role } },
      create: { userId: row.id, role: row.role },
      update: {},
    });
  }
  console.log('Identity demo rows: organizer@seed.demo.local, admin@seed.demo.local');
}

async function main() {
  loadRootEnv();
  assertPostgresUrl(process.env.DATABASE_URL);
  const usersSeed = readJson('../../../libs/api-fixtures/src/users.json');
  const eventsSeed = readJson('../../../libs/api-fixtures/src/events.json');
  const prisma = new PrismaClient();
  const modeLabel = isProdDemoSeed() ? 'prod-demo' : 'full-fixtures';
  try {
    console.log(`Seeding (${modeLabel}) from libs/api-fixtures...`);

    await prisma.ticket.deleteMany();
    await prisma.order.deleteMany();
    await prisma.eventEmbedding.deleteMany();
    await prisma.event.deleteMany();
    await prisma.form.deleteMany();
    await prisma.user.deleteMany();

    for (const user of usersSeed.users) {
      await prisma.user.create({
        data: {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          status: user.status,
        },
      });
    }

    await prisma.form.create({
      data: {
        id: eventsSeed.form.id,
        name: eventsSeed.form.name,
        schema: JSON.stringify(eventsSeed.form.schema),
      },
    });

    const events = eventsSeed.events.filter(includeEventForSeed);
    for (const event of events) {
      await prisma.event.create({
        data: {
          id: event.id,
          title: event.title,
          description: event.description,
          location: event.location,
          startDate: new Date(event.startDate),
          endDate: new Date(event.endDate),
          maxAttendees: event.maxAttendees,
          status: event.status,
          formId: event.formId,
          region: event.region ?? null,
          timezone: event.timezone ?? null,
          source: event.source ?? null,
          sourceUrl: event.sourceUrl ?? null,
          externalId: event.externalId ?? null,
          contentHash: event.contentHash ?? null,
          tags: Array.isArray(event.tags) ? event.tags : [],
          priceText: event.priceText ?? null,
          lastSeenAt: event.lastSeenAt ? new Date(event.lastSeenAt) : null,
          data: enrichEventData(event.data),
        },
      });
    }

    await seedIdentityDemo(prisma);

    console.log(
      `Seed completed: ${events.length} events, ${usersSeed.users.length} users, 1 form`,
    );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch(error => {
  console.error('Seed failed:', error);
  process.exit(1);
});