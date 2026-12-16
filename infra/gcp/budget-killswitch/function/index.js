import functions from '@google-cloud/functions-framework';
import { ServicesClient } from '@google-cloud/run';
import { request } from 'node:https';

const run = new ServicesClient();

function parseBudgetBytes(data) {
  try {
    return JSON.parse(data.toString('utf8'));
  } catch {
    return null;
  }
}

function shouldTrip(inner) {
  if (!inner) return true;
  const text = JSON.stringify(inner).toLowerCase();
  if (text.includes('forecast')) return false;
  return text.includes('exceeded') || text.includes('"percent":1') || text.includes('100');
}

function openGitHubIssue(issue) {
  const token = process.env.GITHUB_BUDGET_PAT?.trim();
  const repo = process.env.GITHUB_REPOSITORY?.trim() ?? 'tessOu56/nx-playground';
  if (!token) {
    console.warn('GITHUB_BUDGET_PAT unset; skip GitHub issue');
    return Promise.resolve();
  }
  const [owner, name] = repo.split('/');
  const body = JSON.stringify({ title: issue.title, body: issue.body });
  return new Promise((resolve, reject) => {
    const req = request(
      {
        hostname: 'api.github.com',
        path: `/repos/${owner}/${name}/issues`,
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/vnd.github+json',
          'Content-Type': 'application/json',
          'User-Agent': 'nx-playground-budget-killswitch',
          'Content-Length': Buffer.byteLength(body),
        },
      },
      res => {
        const chunks = [];
        res.on('data', c => chunks.push(c));
        res.on('end', () => {
          const raw = Buffer.concat(chunks).toString('utf8');
          if (res.statusCode && res.statusCode >= 300) {
            reject(new Error(`GitHub ${res.statusCode}: ${raw}`));
            return;
          }
          resolve(raw);
        });
      }
    );
    req.on('error', reject);
    req.write(body);
    req.end();
  });
}

functions.cloudEvent('budgetKillSwitch', async cloudEvent => {
  const projectId = process.env.GCP_PROJECT_ID;
  const region = process.env.GCP_REGION ?? 'asia-east1';
  const serviceId = process.env.GCP_CLOUD_RUN_SERVICE ?? 'nx-event-stack-nest';

  const raw = cloudEvent.data?.message?.data
    ? Buffer.from(cloudEvent.data.message.data, 'base64')
    : Buffer.from(JSON.stringify(cloudEvent.data ?? {}));
  const inner = parseBudgetBytes(raw);

  if (!shouldTrip(inner)) {
    console.log('Budget notification ignored (forecast or below kill threshold)');
    return;
  }

  const name = `projects/${projectId}/locations/${region}/services/${serviceId}`;
  const [service] = await run.getService({ name });
  service.template ??= {};
  service.template.scaling ??= {};
  service.template.scaling.maxInstanceCount = 0;

  await run.updateService({ service });
  console.log(`Scaled ${serviceId} max instances to 0`);

  await openGitHubIssue({
    title: `[budget] Cloud Run API scaled to zero (${projectId})`,
    body: [
      'Automated budget kill switch fired for the Nest event-stack API.',
      '',
      `Project: ${projectId}`,
      `Service: ${serviceId} (${region})`,
      'Action: Cloud Run maxInstanceCount set to 0.',
      '',
      `Restore: gcloud run services update ${serviceId} --region=${region} --max-instances=2`,
    ].join('\n'),
  });
});