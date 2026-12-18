// Checks the deploy job's S3 steps keep the live site intact during and after a deploy.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';

const WORKFLOW = fileURLToPath(new URL('../../../.github/workflows/deploy-personal-site.yaml', import.meta.url));
const steps = parse(readFileSync(WORKFLOW, 'utf8')).jobs.deploy.steps;

const syncs = steps
  .map((step, index) => ({ index, name: step.name ?? `step ${index}`, run: step.run ?? '' }))
  .filter((s) => /aws s3 (sync|cp)/.test(s.run));

const failures = [];
const uploads = syncs.filter((s) => !s.run.includes('--delete'));
const deletes = syncs.filter((s) => s.run.includes('--delete'));
const htmlUpload = uploads.find((s) => s.run.includes('--include "*.html"'));
const assetUpload = uploads.find((s) => s.run.includes('dist/_astro'));
const staticUpload = uploads.find((s) => s.run.includes('--exclude "*.html"'));

if (!htmlUpload || !assetUpload || !staticUpload) {
  failures.push('expected separate uploads for _astro assets, other static files and HTML, none with --delete');
} else if (!(assetUpload.index < staticUpload.index && staticUpload.index < htmlUpload.index)) {
  failures.push('upload order must be _astro assets, then other static files, then HTML');
}

const lastUpload = Math.max(...uploads.map((s) => s.index));
for (const d of deletes) {
  if (d.index < lastUpload) failures.push(`"${d.name}" deletes before every upload has finished`);
  if (/dist\/_astro|_astro\b(?!\/\*")/.test(d.run) && !d.run.includes('--exclude "_astro/*"')) {
    failures.push(`"${d.name}" deletes hashed _astro assets; visitors holding the previous HTML would lose CSS`);
  }
}

if (failures.length) {
  console.error(`check-deploy-workflow: ${failures.length} failure(s)`);
  for (const f of failures) console.error(`  - ${f}`);
  process.exit(1);
}
console.log(`check-deploy-workflow: OK (${uploads.length} uploads, ${deletes.length} delete passes)`);
