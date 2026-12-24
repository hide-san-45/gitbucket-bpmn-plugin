# gitbucket-bpmn-plugin

A BPMN 2.0 plugin for GitBucket 4.48.0. It renders `.bpmn` and `.bpmn20.xml`
files in repository file views as read-only diagrams and lets users switch
between the diagram and XML source. Diagrams support zooming, fit/reset, and
mouse-drag panning. Editing and saving are not supported. The integrated sample
page at `/bpmn/` remains available.

Zoom ranges from 20% to 500%. Use the zoom buttons or press `+` / `-` while the
diagram is focused. `Ctrl` + mouse wheel zooms around the pointer, `0` resets
zoom to 100%, and `f` fits the diagram to the viewport.

## Requirements

- Java 17 or later
- sbt 1.13.0 (specified in `project/build.properties`)
- Node.js 20.19 or later and npm
- GitBucket 4.48.0

## Test and Build

To run the frontend tests and build separately:

```shell
cd frontend
npm ci
npm test
npm run build
```

To test the plugin and create its JAR:

```shell
sbt clean test assembly
```

sbt restores frontend dependencies with `npm ci` and automatically includes the
Viewer build artifacts in the plugin resources. `node_modules` is not included
in the JAR. The generated JAR is located at:

```text
target/scala-2.13/gitbucket-bpmn-plugin_2.13-0.1.0-SNAPSHOT.jar
```

## Verify in GitBucket

Place the generated JAR in the `plugins` directory under the GitBucket home
directory, then restart GitBucket. While logged in, open the following page to
view the bundled sample diagram:

```text
<GitBucket context path>/bpmn/
```

The page checks the GitBucket login state. The Viewer JavaScript, CSS, and sample
XML are served from the GitBucket 4.48.0 plugin-assets route.

For design, authorization, error handling, and verification details, see the
[Phase 5 browser rendering documentation](./docs/phase5-bpmn-browser-rendering.md).
For the Viewer component background, see the
[Phase 3 integration documentation](./docs/phase3-bpmn-js-integration.md).
For the design and verification of zoom, pan, and controls, see the
[Phase 6 zoom and pan documentation](./docs/phase6-zoom-pan.md).

## License

This project is licensed under the Apache License 2.0. See [LICENSE](./LICENSE).
Third-party dependency names, versions, licenses, and bundled notices are documented in
[THIRD_PARTY_LICENSES.md](./THIRD_PARTY_LICENSES.md).
