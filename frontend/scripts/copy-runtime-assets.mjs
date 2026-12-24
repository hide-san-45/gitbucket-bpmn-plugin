import { copyFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { generateLicenseReport } from './generate-license-report.mjs';

const scriptDirectory = dirname(fileURLToPath(import.meta.url));
const projectDirectory = resolve(scriptDirectory, '..');
const outputDirectory = resolve(projectDirectory, 'dist');

await mkdir(outputDirectory, { recursive: true });
await generateLicenseReport({ writeDistributionCopy: true });
await Promise.all([
  copyFile(
    resolve(projectDirectory, 'test/fixtures/simple-process.bpmn'),
    resolve(outputDirectory, 'sample.bpmn'),
  ),
  copyFile(
    resolve(projectDirectory, 'node_modules/bpmn-js/LICENSE'),
    resolve(outputDirectory, 'bpmn-js-LICENSE'),
  ),
]);
