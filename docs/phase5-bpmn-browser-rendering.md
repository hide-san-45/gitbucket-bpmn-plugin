# Phase 5: BPMN Rendering in GitBucket File Views

## Architecture and UI Integration

The implementation uses GitBucket 4.48.0's official `Plugin.renderers`
extension point. GitBucket's standard blob route resolves the revision, file
path, and file content, then passes them to the renderer as a `RenderRequest`.
The plugin does not add a separate file retrieval API or replace repository
browsing routes.

```text
GitBucket Repository
    -> GitBucket standard blob route and access control
    -> BPMN extension detection
    -> Authorized XML in RenderRequest
    -> BpmnViewer
    -> bpmn-js
    -> Browser rendering
```

The `bpmn` renderer handles `.bpmn` files. Because GitBucket selects a renderer
using the final extension, the plugin also registers the `xml` renderer and
shows the BPMN Viewer only for `.bpmn20.xml`. Other XML files are delegated to
GitBucket's standard `DefaultRenderer` and are not treated as BPMN. Extension
matching is case-insensitive.

File content is Base64-encoded from UTF-8 bytes and embedded in HTML, then
decoded in the browser. HTML/XML is never inserted as executable markup. The
Source view displays the XML using DOM `textContent`.

The Japanese process name and markup-like XML text in
[`BpmnFileViewer.test.js`](../frontend/test/BpmnFileViewer.test.js) are
intentional regression data: they verify that multilingual user content is
preserved and XML is not interpreted as markup. They are test data, not
plugin-owned UI or development documentation.

## Revision and Authorization

The standard GitBucket blob route retrieves file content and resolves
branch/tag/commit revisions. The renderer uses the file path, content, selected
revision, and repository context in its `RenderRequest`. No dedicated
unauthenticated endpoint or custom authentication is added. File access is
delegated to GitBucket's repository route. The link shown when a file exceeds
the size limit also uses GitBucket's standard raw route.

## Viewer and Display Modes

The existing `BpmnViewer` is reused, with Diagram mode selected by default.
Source mode displays XML through `textContent` and does not execute it as
markup or an embedded script. Mode changes do not navigate away from the page.
Switching back to Diagram fits the viewport. The Viewer is destroyed on
`pagehide`.

CSS is scoped to the sample page or `.bpmn-file-viewer`. The bpmn-js standard
watermark is not hidden.

## Errors and Size Limit

- If XML loading, rendering, or initialization fails, details are logged to the
  console and a generic message is shown in the UI.
- The authorized XML remains available in Source mode if rendering fails.
- BPMN files larger than 5 MiB are not rendered in the browser; a link to the
  GitBucket standard raw file is shown.
- Non-BPMN XML is not passed to the BPMN Viewer and is delegated to GitBucket's
  standard renderer.

## Build and Test

```shell
cd frontend
npm ci
npm test
npm run build
cd ..
sbt clean compile
sbt test
sbt package
```

Frontend tests check Viewer initialization, fit and destruction, Diagram/Source
switching, safe text display of XML, and Source availability after rendering
errors. Scala tests check extension detection and plugin registration. These
unit tests do not verify browser rendering or authorization in a live GitBucket
4.48.0 environment.

Recorded results from 2026-12-09:

- `npm ci`: passed
- `npm run build`: passed
- `npm test`: 10 tests passed
- `sbt clean compile test package`: passed; 2 Scala tests passed
- Generated JAR: `target/scala-2.13/gitbucket-bpmn-plugin_2.13-0.1.0-SNAPSHOT.jar`
- JAR contents: verified `viewer.js`, `viewer.css`, bpmn-js fonts, sample BPMN,
  and license

## Manual Runtime Verification

In a running GitBucket 4.48.0 environment, deploy the plugin JAR, restart
GitBucket, log in, and verify:

1. `.bpmn`, uppercase `.BPMN`, and `.bpmn20.xml` open in Diagram mode by default.
2. Source and Diagram can be switched, and XML is displayed as text.
3. Invalid BPMN XML shows a generic error and Source remains available.
4. `.xml` and `.txt` files do not show the BPMN Viewer.
5. Content for each branch, tag, or commit matches the selected revision.
6. Users without permission cannot retrieve repository content.
7. There are no unexpected errors in the JavaScript console, Network panel, or
   GitBucket server log.

The implementation environment could not connect to `127.0.0.1:8080`, so
runtime verification with an actual GitBucket server and browser was not
performed. The checks above remain unverified in a live environment.
