import java.nio.charset.StandardCharsets
import java.util.Base64

import gitbucket.core.plugin.{DefaultRenderer, RenderRequest, Renderer}
import play.twirl.api.{Html, HtmlFormat}

class BpmnFileRenderer extends Renderer {
  private val maxDiagramSizeBytes = 5 * 1024 * 1024

  override def render(request: RenderRequest): Html = {
    val fileName = request.filePath.lastOption.getOrElse("")
    if (!BpmnFileType.isSupported(fileName)) {
      DefaultRenderer.render(request)
    } else {
      val xml = request.fileContent
      if (xml.length > maxDiagramSizeBytes) {
        oversizedPage(request)
      } else {
        val xmlBytes = xml.getBytes(StandardCharsets.UTF_8)
        if (xmlBytes.length > maxDiagramSizeBytes) {
          oversizedPage(request)
        } else {
          viewerMarkup(xmlBytes, request)
        }
      }
    }
  }

  private def viewerMarkup(xmlBytes: Array[Byte], request: RenderRequest): Html = {
    val contextPath = request.context.request.getContextPath
    val assetBase = escapeHtmlAttribute(s"$contextPath/plugin-assets/bpmn-plugin")
    val rawUrl = rawFileUrl(request)
    val encodedXml = Base64.getEncoder.encodeToString(xmlBytes)

    Html(
      s"""<section class="bpmn-file-viewer" data-bpmn-file-viewer>
         |  <div class="bpmn-mode-tabs" role="tablist" aria-label="BPMN 表示モード">
         |    <button type="button" role="tab" aria-selected="true" data-bpmn-mode="diagram">図</button>
         |    <button type="button" role="tab" aria-selected="false" data-bpmn-mode="source">ソース</button>
         |  </div>
         |  <p class="bpmn-status" data-bpmn-status role="status" aria-live="polite">図を読み込み中です。</p>
         |  <p class="bpmn-asset-fallback" data-bpmn-fallback>
         |    Viewer を読み込めない場合は<a href="${escapeHtmlAttribute(rawUrl)}">GitBucket で XML を開く</a>ことができます。
         |  </p>
         |  <div class="bpmn-canvas" data-bpmn-diagram></div>
         |  <pre class="bpmn-source" data-bpmn-source hidden><code></code></pre>
         |  <script type="application/json" data-bpmn-xml>$encodedXml</script>
         |  <link rel="stylesheet" href="$assetBase/assets/viewer.css">
         |  <script type="module" src="$assetBase/assets/viewer.js"></script>
         |</section>""".stripMargin
    )
  }

  private def oversizedPage(request: RenderRequest): Html = {
    Html(
      s"""<section class="bpmn-file-viewer">
         |  <p role="status">この BPMN ファイルは表示上限の 5 MiB を超えているため、図として表示できません。</p>
         |  <a href="${escapeHtmlAttribute(rawFileUrl(request))}">GitBucket でファイルを開く</a>
         |</section>""".stripMargin
    )
  }

  private def rawFileUrl(request: RenderRequest): String = {
    val rawPath = (request.branch :: request.filePath).mkString("/")
    s"${gitbucket.core.view.helpers.url(request.repository)(request.context)}/raw/${gitbucket.core.view.helpers.encodeRefName(rawPath)}"
  }

  private def escapeHtmlAttribute(value: String): String =
    HtmlFormat.escape(value).body
}
