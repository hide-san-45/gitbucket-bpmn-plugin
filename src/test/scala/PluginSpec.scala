import org.scalatest.funsuite.AnyFunSuite

class PluginSpec extends AnyFunSuite {
  test("declares the plugin metadata and initial version") {
    val plugin = new Plugin

    assert(plugin.pluginId == "bpmn")
    assert(plugin.pluginName == "BPMN Plugin")
    assert(plugin.description == "GitBucket BPMN plugin")
    assert(plugin.versions.size == 1)
    assert(plugin.controllers.map(_._1) == Seq("/bpmn/*"))
    assert(plugin.renderers.map(_._1) == Seq("bpmn", "xml"))
    assert(plugin.assetsMappings == Seq("/bpmn-plugin/" -> "bpmn-plugin/"))
  }

  test("detects BPMN file extensions case-insensitively without matching other XML files") {
    assert(BpmnFileType.isSupported("process.bpmn"))
    assert(BpmnFileType.isSupported("nested/process.BPMN"))
    assert(BpmnFileType.isSupported("process.bpmn20.xml"))
    assert(BpmnFileType.isSupported("process.BPMN20.XML"))
    assert(!BpmnFileType.isSupported("process.xml"))
    assert(!BpmnFileType.isSupported("process.txt"))
  }
}
