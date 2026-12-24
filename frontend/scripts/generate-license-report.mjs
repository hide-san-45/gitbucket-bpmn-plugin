import { copyFile, cp, mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const scriptDirectory = dirname(fileURLToPath(import.meta.url));
const frontendDirectory = resolve(scriptDirectory, '..');
const projectDirectory = resolve(frontendDirectory, '..');

export async function generateLicenseReport({
  frontendDirectory: baseDirectory = frontendDirectory,
  projectDirectory: outputProjectDirectory = projectDirectory,
  writeDistributionCopy = false,
} = {}) {
  const lock = JSON.parse(await readFile(resolve(baseDirectory, 'package-lock.json'), 'utf8'));
  const rootManifest = JSON.parse(await readFile(resolve(baseDirectory, 'package.json'), 'utf8'));
  const runtimePackages = [];
  const devPackages = [];
  const licensesDirectory = resolve(outputProjectDirectory, 'THIRD_PARTY_LICENSES');

  await mkdir(licensesDirectory, { recursive: true });

  for (const [packagePath, packageInfo] of Object.entries(lock.packages || {})) {
    if (!packagePath.startsWith('node_modules/')) continue;

    const name = packagePath.slice('node_modules/'.length);
    const packageDirectory = resolve(baseDirectory, packagePath);
    const manifestPath = resolve(packageDirectory, 'package.json');
    let manifest = null;

    if (existsSync(manifestPath)) {
      manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
    }

    const rawLicense = manifest?.license
      || (typeof packageInfo.license === 'string' ? packageInfo.license : 'SEE LICENSE FILE');
    const license = manifest?.name === 'bpmn-js'
      ? 'MIT-style; bpmn.io watermark clause'
      : (typeof rawLicense === 'object' ? JSON.stringify(rawLicense) : String(rawLicense));
    let repository = manifest?.repository?.url
      || (typeof manifest?.repository === 'string' ? manifest.repository : packageInfo.resolved || '');
    repository = repository
      .replace(/^git\+/, '')
      .replace(/^git:/, 'https:')
      .replace(/\.git$/, '')
      .replace(/^github:/, 'https://github.com/');
    if (repository && !/^https?:\/\//.test(repository) && !repository.includes('/')) {
      repository = '';
    }
    if (repository && /^[^/]+\/[^/]+$/.test(repository)) {
      repository = `https://github.com/${repository}`;
    }
    const record = {
      name: manifest?.name || name,
      version: manifest?.version || packageInfo.version || 'unknown',
      license,
      repository,
    };

    if (!packageInfo.dev) runtimePackages.push(record);
  }

  const uniqueRuntimePackages = [...new Map(runtimePackages.map((item) => [`${item.name}@${item.version}`, item])).values()]
    .sort((left, right) => left.name.localeCompare(right.name));

  for (const [name, versionRange] of Object.entries(rootManifest.devDependencies || {})) {
    const lockEntry = lock.packages?.[`node_modules/${name}`];
    devPackages.push({
      name,
      version: lockEntry?.version || versionRange,
      license: lockEntry?.license || 'SEE LOCKFILE',
      repository: lockEntry?.resolved || '',
    });
  }

  const line = (record) => `| ${record.name} | ${record.version} | ${record.license} | ${record.repository || 'Not recorded'} |`;

  const runtimeRows = uniqueRuntimePackages.map(line).join('\n');
  const devRows = devPackages.map(line).join('\n');

  const report = `# Third-Party Licenses

This project includes third-party software. This document records dependencies used by the plugin and is separate from the project's [Apache License 2.0](./LICENSE).

## Runtime dependencies bundled in the plugin

| Package | Version | License | Source |
|---|---:|---|---|
${runtimeRows}

## Development dependencies

Development dependencies are used to build or test the plugin but are not runtime dependencies of the generated JAR.

| Package | Version | License | Source |
|---|---:|---|---|
${devRows}

## Bundled npm license files

For each runtime package, the build copies its supplied LICENSE, COPYING, or NOTICE file into THIRD_PARTY_LICENSES/npm/<package>/ in the generated distribution.

## Backend and build dependencies

The plugin uses GitBucket 4.48.0 and the sbt GitBucket Plugin API at build time. GitBucket and its transitive libraries are host application dependencies and are not vendored by this plugin. The plugin does not declare any additional runtime Scala or Java library dependency of its own.

| Component | Version | Scope | License information |
|---|---:|---|---|
| Scala | 2.13.18 | Application/runtime language | [Scala License](https://www.scala-lang.org/license/) |
| GitBucket | 4.48.0 | Provided host dependency | [GitBucket License](https://github.com/gitbucket/gitbucket/blob/master/LICENSE) |
| sbt-gitbucket-plugin | 1.7.0 | Build plugin | [Project repository](https://github.com/gitbucket/sbt-gitbucket-plugin) |
| ScalaTest | 3.2.19 | Test dependency | [Apache-2.0](https://github.com/scalatest/scalatest/blob/main/LICENSE) |

## Updating this information

1. Run "cd frontend && npm ci" after dependency changes.
2. Run "npm run licenses" to regenerate this document.
3. Run "npm run build". The build copies the runtime license files into "frontend/dist/THIRD_PARTY_LICENSES/".
4. Run "sbt clean test assembly" and verify that the generated JAR contains "THIRD_PARTY_LICENSES.md" and "bpmn-plugin/THIRD_PARTY_LICENSES/".
5. Review packages whose license is unknown or marked "SEE LICENSE FILE" and resolve the ambiguity before release.

The dependency inventory is derived from "frontend/package-lock.json" and installed package manifests. Review it when dependencies are added, upgraded, removed, or vendored.
`;

  await writeFile(resolve(outputProjectDirectory, 'THIRD_PARTY_LICENSES.md'), report, 'utf8');

  for (const record of uniqueRuntimePackages) {
    const packagePath = record.name.startsWith('@')
      ? record.name.split('/').join(sep)
      : record.name;
    const packageDirectory = resolve(baseDirectory, 'node_modules', packagePath);

    if (!existsSync(packageDirectory)) continue;

    const destinationDirectory = resolve(licensesDirectory, 'npm', packagePath.replaceAll('/', '__'));
    await mkdir(destinationDirectory, { recursive: true });

    for (const fileName of await readdir(packageDirectory)) {
      if (/^(LICENSE|LICENCE|COPYING|NOTICE)(\.|$)/i.test(fileName)) {
        await copyFile(resolve(packageDirectory, fileName), resolve(destinationDirectory, fileName));
      }
    }
  }

  if (writeDistributionCopy) {
    const distributionDirectory = resolve(baseDirectory, 'dist');
    await mkdir(resolve(distributionDirectory, 'THIRD_PARTY_LICENSES'), { recursive: true });
    await cp(licensesDirectory, resolve(distributionDirectory, 'THIRD_PARTY_LICENSES'), { recursive: true, force: true });
    await writeFile(resolve(distributionDirectory, 'THIRD_PARTY_LICENSES.md'), report, 'utf8');
  }

  return { runtimePackages: uniqueRuntimePackages, devPackages };
}

const invokedDirectly = process.argv[1]
  && import.meta.url === pathToFileURL(resolve(process.argv[1])).href;

if (invokedDirectly) {
  await generateLicenseReport();
}
