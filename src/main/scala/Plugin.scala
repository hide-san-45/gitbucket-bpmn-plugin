import io.github.gitbucket.solidbase.model.Version

class Plugin extends gitbucket.core.plugin.Plugin {
  override val pluginId = "bpmn"
  override val pluginName = "BPMN Plugin"
  override val description = "GitBucket BPMN plugin"
  override val versions = List(new Version("0.1.0"))

  override val controllers = Seq(
    "/bpmn/*" -> new BpmnViewerController
  )

  override val renderers = Seq(
    "bpmn" -> new BpmnFileRenderer,
    "xml" -> new BpmnFileRenderer
  )

  override val assetsMappings = Seq(
    "/bpmn-plugin/" -> "bpmn-plugin/"
  )
}
