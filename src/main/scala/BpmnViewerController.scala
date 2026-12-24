import gitbucket.core.controller.ControllerBase

class BpmnViewerController extends ControllerBase {
  get("/*") {
    val pluginPath = request.getRequestURI.substring(request.getContextPath.length)
    if (pluginPath != "/bpmn/") {
      NotFound()
    } else if (context.loginAccount.isEmpty) {
      Unauthorized()
    } else {
      if (context.loginAccount.isEmpty) {
        Unauthorized()
      } else {
        val assetBase = escapeHtmlAttribute(
          s"${request.getContextPath}/plugin-assets/bpmn-plugin"
        )
        val sampleUrl = s"$assetBase/sample.bpmn"

        contentType = "text/html; charset=utf-8"
        s"""<!doctype html>
          |<html lang="en">
          |<head>
          |  <meta charset="utf-8">
          |  <meta name="viewport" content="width=device-width, initial-scale=1">
          |  <meta name="bpmn-sample-url" content="$sampleUrl">
          |  <title>BPMN Viewer</title>
          |  <link rel="stylesheet" href="$assetBase/assets/viewer.css">
          |</head>
          |<body>
          |  <main class="bpmn-sample-page">
          |    <h1>BPMN Viewer</h1>
          |    <p id="bpmn-status" role="status" aria-live="polite">Loading BPMN diagram...</p>
          |    <div id="bpmn-canvas" class="bpmn-canvas"></div>
          |  </main>
          |  <script type="module" src="$assetBase/assets/viewer.js"></script>
          |</body>
          |</html>""".stripMargin
      }
    }
  }

  private def escapeHtmlAttribute(value: String): String =
    value
      .replace("&", "&amp;")
      .replace("\"", "&quot;")
      .replace("<", "&lt;")
      .replace(">", "&gt;")
}
