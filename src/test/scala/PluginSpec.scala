import org.scalatest.funsuite.AnyFunSuite

class PluginSpec extends AnyFunSuite {
  test("declares the plugin metadata and initial version") {
    val plugin = new Plugin

    assert(plugin.pluginId == "bpmn")
    assert(plugin.pluginName == "BPMN Plugin")
    assert(plugin.description == "GitBucket BPMN plugin")
    assert(plugin.versions.size == 1)
    assert(plugin.controllers.map(_._1) == Seq("/bpmn"))
    assert(plugin.assetsMappings == Seq("/bpmn-plugin/" -> "bpmn-plugin/"))
  }
}
