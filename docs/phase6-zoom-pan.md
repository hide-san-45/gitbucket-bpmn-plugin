# Phase 6: BPMN Viewer Zoom and Pan

## Implementation Overview

The existing read-only Viewer is retained, with a control toolbar added before
the Viewer container. In file views the toolbar is shown only in Diagram mode,
and fit is not run against the hidden container during Source/Diagram
switching. The sample page uses the same `BpmnViewer` toolbar.

The diagram viewport is full width, has a height of `min(75vh, 760px)` and a
minimum height of 400px, and clips overflow. On mobile screens its height is
adjusted to 65vh. The bpmn.io watermark and GitBucket global CSS are not
modified.

## bpmn-js / diagram-js APIs

Dependency versions are bpmn-js 18.33.1 and diagram-js 15.30.1. The standard
bpmn-js `Viewer` does not include the navigation module, so the official
diagram-js `MoveCanvas` module is added through `additionalModules`. When the
diagram has focus, dragging a diagram element moves the Canvas. The module
prevents selection during dragging and accidental clicks.

Zoom uses the public Canvas API obtained through `viewer.get('canvas')`.

- Zoom in/out: `canvas.zoom(scale, point)`. Each action changes the zoom by a
  factor of 1.2; the minimum is 0.2 and the maximum is 5.
- Fit: `canvas.zoom('fit-viewport')`. If the result is below the minimum, it is
  limited to 0.2.
- Reset: `canvas.viewbox(box)` centers the diagram in the viewport and sets the
  zoom to 1.
- Zoom level display: `canvas.zoom()` returns the actual zoom level, and the
  display is updated on each `canvas.viewbox.changed` event.

Wheel zoom registers events only on the Viewer container. It calls
`preventDefault()` and zooms around the pointer only while Ctrl is pressed.
Normal wheel scrolling remains available to the page. diagram-js's
`ZoomScroll` is not enabled because it also captures unmodified wheel events.

## Controls and Accessibility

The toolbar order is Zoom Out, zoom level, Zoom In, Fit, and Reset. Each button
has an English accessible name and tooltip. Buttons are reachable with Tab and
have a visible focus indicator. The `+`, `-`, `0`, and `f` shortcuts are
handled only when the Viewer Canvas has focus; text inputs and
contenteditable areas are not intercepted.

The Canvas uses grab/grabbing cursors and suppresses selection. These styles
and the toolbar are scoped to plugin-specific classes.

## Lifecycle

- The Viewer fits and draws the diagram after loading XML.
- Source mode hides the Diagram and toolbar. Returning to Diagram fits the
  viewport.
- When available, ResizeObserver notifies the visible Canvas of size changes
  and avoids calculating sizes while hidden. Unsupported environments use
  `window.resize`.
- Destroying the Viewer removes wheel, keyboard, and viewbox listeners,
  ResizeObserver, and the toolbar.
- The file Viewer also removes mode-switch listeners on `pagehide`.

## Verification Status

### Automated Tests

Frontend unit tests cover zoom steps and bounds, Fit/Reset, zoom-level display,
Ctrl+Wheel zoom around the pointer, normal wheel behavior, shortcuts and
input-field exclusions, toolbar controls, ResizeObserver and listener cleanup
on destruction, and Diagram/Source switching. MoveCanvas tests use synthetic
mouse events. The test suite mocks bpmn-js and Canvas; it does not verify actual
rendering or mouse dragging in a browser.

Recorded results from 2026-12-09:

- `cd frontend && npm test`: 19 tests passed
- `cd frontend && npm run build`: passed
- `sbt clean compile test package`: passed; 2 Scala tests passed
- Generated JAR: `target/scala-2.13/gitbucket-bpmn-plugin_2.13-0.1.0-SNAPSHOT.jar`
- JAR contents: verified Viewer JS/CSS, bpmn-js fonts, sample BPMN, and license
- Live GitBucket environment: not verified. A local browser could not connect
  to the temporary verification page, and actual browser interaction was not
  tested.

### Items Not Verified in a Live Environment

Browser verification against GitBucket 4.48.0 was not performed. After
deploying the JAR, manually verify:

1. Fit, zoom in/out, Reset, and zoom-level display with small and large BPMN
   diagrams.
2. Diagram elements can be moved by dragging and dragging does not trigger
   navigation.
3. Ctrl+Wheel zooms only over the Viewer, while normal wheel input scrolls the
   GitBucket page.
4. Source/Diagram switching, browser resizing, and absence of console errors
   after page navigation.
5. Tab/Shift+Tab navigation, tooltips, focus indicators, and keyboard
   shortcuts.

Usability and compatibility in a GitBucket 4.48.0 browser, including actual
drag behavior, remain unverified.
