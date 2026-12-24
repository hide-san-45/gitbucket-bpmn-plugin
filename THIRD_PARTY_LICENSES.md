# Third-Party Licenses

This project includes third-party software. This document records dependencies used by the plugin and is separate from the project's [Apache License 2.0](./LICENSE).

## Runtime dependencies bundled in the plugin

| Package | Version | License | Source |
|---|---:|---|---|
| @bpmn-io/diagram-js-ui | 0.2.4 | MIT | https://github.com/bpmn-io/diagram-js-ui |
| bpmn-js | 18.33.1 | MIT-style; bpmn.io watermark clause | https://github.com/bpmn-io/bpmn-js |
| bpmn-moddle | 10.4.0 | MIT | https://github.com/bpmn-io/bpmn-moddle |
| clsx | 2.1.1 | MIT | https://github.com/lukeed/clsx |
| diagram-js | 15.30.1 | MIT | https://github.com/bpmn-io/diagram-js |
| diagram-js-direct-editing | 3.6.0 | MIT | https://github.com/bpmn-io/diagram-js-direct-editing |
| didi | 12.0.0 | MIT | https://github.com/nikku/didi |
| domify | 3.0.0 | MIT | https://github.com/sindresorhus/domify |
| htm | 3.1.1 | Apache-2.0 | https://github.com/developit/htm |
| ids | 3.0.2 | MIT | https://github.com/bpmn-io/ids |
| inherits-browser | 0.1.0 | ISC | https://github.com/nikku/inherits-browser |
| min-dash | 5.1.0 | MIT | https://github.com/bpmn-io/min-dash |
| min-dom | 5.3.0 | MIT | https://github.com/bpmn-io/min-dom |
| moddle | 8.2.1 | MIT | https://github.com/bpmn-io/moddle |
| moddle-xml | 13.0.0 | MIT | https://github.com/bpmn-io/moddle-xml |
| object-refs | 0.4.0 | MIT | https://github.com/bpmn-io/object-refs |
| path-intersection | 4.2.1 | MIT | https://github.com/bpmn-io/path-intersection |
| preact | 10.29.8 | MIT | https://github.com/preactjs/preact |
| saxen | 11.2.0 | MIT | https://github.com/nikku/saxen |
| tiny-svg | 4.1.4 | MIT | https://github.com/bpmn-io/tiny-svg |

## Development dependencies

Development dependencies are used to build or test the plugin but are not runtime dependencies of the generated JAR.

| Package | Version | License | Source |
|---|---:|---|---|
| jsdom | 26.1.0 | MIT | https://registry.npmjs.org/jsdom/-/jsdom-26.1.0.tgz |
| vite | 7.3.8 | MIT | https://registry.npmjs.org/vite/-/vite-7.3.8.tgz |
| vitest | 4.1.12 | MIT | https://registry.npmjs.org/vitest/-/vitest-4.1.12.tgz |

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
