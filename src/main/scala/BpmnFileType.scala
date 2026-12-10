import java.util.Locale

object BpmnFileType {
  def isSupported(path: String): Boolean = {
    val normalizedPath = path.toLowerCase(Locale.ROOT)
    normalizedPath.endsWith(".bpmn") || normalizedPath.endsWith(".bpmn20.xml")
  }
}
