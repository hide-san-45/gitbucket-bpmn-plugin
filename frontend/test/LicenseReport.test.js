import { describe, expect, it } from 'vitest';
import { readFile } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { generateLicenseReport } from '../scripts/generate-license-report.mjs';

const testDirectory = dirname(fileURLToPath(import.meta.url));
const frontendDirectory = resolve(testDirectory, '..');
const projectDirectory = resolve(frontendDirectory, '..');

describe('third-party license report', () => {
  it('includes direct runtime dependencies and the maintenance process', async () => {
    await generateLicenseReport({
      frontendDirectory,
      projectDirectory,
    });

    const report = await readFile(resolve(projectDirectory, 'THIRD_PARTY_LICENSES.md'), 'utf8');

    expect(report).toContain('| bpmn-js | 18.33.1 | MIT-style; bpmn.io watermark clause |');
    expect(report).toContain('| diagram-js | 15.30.1 |');
    expect(report).toContain('## Updating this information');
  });

  it('includes license files for runtime packages in the distribution', async () => {
    await generateLicenseReport({
      frontendDirectory,
      projectDirectory,
      writeDistributionCopy: true,
    });

    const bpmnLicense = await readFile(
      resolve(frontendDirectory, 'dist/THIRD_PARTY_LICENSES/npm/bpmn-js/LICENSE'),
      'utf8',
    );

    expect(bpmnLicense.length).toBeGreaterThan(0);
  });
});
