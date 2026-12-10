# Phase 3: bpmn-js Viewer Integration

## Overview and Architecture

- The Scala side registers a sample page at `/bpmn`. The page checks
  `ControllerBase`'s `context.loginAccount` and returns GitBucket's standard
  `Unauthorized` response to users who are not logged in.
- The browser retrieves the Viewer JavaScript, CSS, and sample BPMN XML from
  GitBucket's `/plugin-assets` route. There are no CDN or external runtime
  dependencies.
- The Viewer component is a reusable read-only module that has no dependency on
  the GitBucket API and accepts DOM elements and a BPMN XML string.
- The sample page is for integration checks. Retrieving files from Git
  repositories is handled in Phase 4 and later.

The plugin uses the `controllers` and `assetsMappings` extension points from the
GitBucket 4.48.0 `Plugin` API. Static resources are placed under the
`/plugin-assets/bpmn-plugin/` namespace. The context path is obtained from the
server and appended to asset URLs in the page, supporting GitBucket deployments
under a subpath.

## Dependencies and Licenses

| Purpose | Pinned version |
|---|---:|
| bpmn-js Viewer | 18.33.1 |
| Vite | 7.3.8 |
| Vitest | 4.1.12 |
| jsdom | 26.1.0 |

The dependency graph is pinned in `frontend/package-lock.json`. bpmn-js is
provided under the bpmn.io license. The distribution includes `bpmn-js-LICENSE`,
copied from the installed npm package, and retains the standard bpmn-js logo and
attribution rather than hiding them with CSS.

Runtime JavaScript, styles, and fonts are bundled locally from bpmn-js and Vite.
There are no external CDNs, external scripts, or inline scripts. If BPMN XML
input is added in the future, XML must not be inserted as HTML; displayed text
must be handled through DOM `textContent`.

## Frontend Structure

```text
frontend/
  package.json
  package-lock.json
  vite.config.js
  src/
    BpmnViewer.js
    index.js
    styles.css
  test/
    BpmnViewer.test.js
    fixtures/
      simple-process.bpmn
      multiple-tasks.bpmn
      invalid.bpmn
  scripts/
    copy-runtime-assets.mjs
```

Vite generates `assets/viewer.js` and `assets/viewer.css`. A post-build script
adds the sample fixture and bpmn-js license to `dist`. The sample is copied
directly from the test fixture to avoid maintaining duplicate content.

## Viewer API

```javascript
const viewer = new BpmnViewer(container);
await viewer.loadXML(xml);
viewer.destroy();
```

- `constructor(container)`: initializes a bpmn-js Viewer in the specified
  element.
- `loadXML(xml)`: loads XML asynchronously using `importXML` and fits the
  viewport on success. If the XML is invalid, a safe text error is displayed
  in the container and the Promise is rejected. Multiple calls are processed in
  order, and a later load can proceed after an earlier failure.
- `destroy()`: destroys the Viewer and error element. It is safe to call
  repeatedly.

There is no editing or saving API. Errors are written with `textContent`; XML
and parser errors are never evaluated as HTML.

## Build and Test

Frontend tests:

```shell
cd frontend
npm ci
npm test
npm run build
```

Scala tests and JAR creation:

```shell
sbt clean test assembly
```

sbt's `Compile / resourceGenerators` restores frontend dependencies with
`npm ci`, runs Vite, and copies `frontend/dist` to managed resources under
`bpmn-plugin/`. No manual copying is needed. Generated `frontend/node_modules`
and `frontend/dist` directories are excluded from Git, and `node_modules` is
not included in the JAR.

Frontend Vitest tests mock the Viewer API and check initialization, XML import,
error display, sequential loads, and destruction. These mock tests do not
verify actual graphical rendering in a browser. The fixtures contain sample
BPMN 2.0 model/DI structures. In the recorded verification, bpmn-js's bundled
bpmn-moddle parsed two valid fixtures with zero warnings and reported a parse
error for the invalid fixture.

## GitBucket Integration Sample Page

When a logged-in user opens `<context path>/bpmn/`, the Scala controller returns
a page that references build artifacts under
`<context path>/plugin-assets/bpmn-plugin/`. The page fetches the sample and
passes it to the Viewer, displaying loading status and errors.

The page route requires login. The plugin-assets servlet is GitBucket's static
asset route; the bundled JavaScript, CSS, and sample XML contain only public
static data and no credentials or repository data.

## Runtime Verification

In a running GitBucket 4.48.0 environment, open the page and verify that the
diagram is visible, JavaScript/CSS/sample assets load from the same context
path, and there are no browser-console or server-log errors. The presence of
the JAR alone does not verify browser rendering.

GitBucket was not running at `127.0.0.1:8080` in the implementation
environment, so the logged-in page and actual browser rendering were not
verified. Frontend mock tests, Scala tests, and resources in the JAR were
verified. For manual verification in a deployment environment:

1. Place the JAR in the `plugins` directory of GitBucket 4.48.0 and restart it.
2. Log in, open `<context path>/bpmn/`, and verify that the sample diagram
   appears.
3. In the Network panel, verify successful responses for JavaScript, CSS,
   fonts, and sample XML under `/plugin-assets/bpmn-plugin/`.
4. Open `/bpmn/` while logged out and verify an authorization response; check
   the console and server log for plugin-loading or rendering errors.

## Extension in Phase 4

Phase 4 adds a file retrieval path using GitBucket repository routing or a
repository menu/controller extension, while preserving the logged-in user's
repository/file context and GitBucket's existing authorization. Retrieved BPMN
XML can be passed to the current Viewer `loadXML` API. The frontend Viewer does
not construct repository URLs or call the GitBucket API directly; it continues
to receive retrieved XML from the authorized page. Editing and saving remain a
separate requirement.
