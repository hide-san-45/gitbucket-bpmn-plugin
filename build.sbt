name := "gitbucket-bpmn-plugin"
version := "0.1.0-SNAPSHOT"
scalaVersion := "2.13.18"
gitbucketVersion := "4.48.0"

libraryDependencies += "org.scalatest" %% "scalatest" % "3.2.19" % Test

import scala.sys.process._

lazy val frontendBuild = taskKey[File]("Build the bundled BPMN viewer frontend")

frontendBuild := {
  val frontendDirectory = baseDirectory.value / "frontend"

  Seq(Seq("npm", "ci"), Seq("npm", "run", "build")).foreach { command =>
    val exitCode = Process(command, frontendDirectory).!
    if (exitCode != 0) {
      sys.error(s"${command.mkString(" ")} failed with exit code $exitCode")
    }
  }

  val outputDirectory = frontendDirectory / "dist"
  if (!outputDirectory.isDirectory) {
    sys.error(s"Frontend build did not create ${outputDirectory.getAbsolutePath}")
  }
  outputDirectory
}

Compile / resourceGenerators += Def.task {
  val frontendOutput = frontendBuild.value
  val resourceDirectory = (Compile / resourceManaged).value / "bpmn-plugin"
  IO.delete(resourceDirectory)
  IO.copyDirectory(frontendOutput, resourceDirectory)
  IO.copyFile(baseDirectory.value / "THIRD_PARTY_LICENSES.md", resourceDirectory / "THIRD_PARTY_LICENSES.md")
  val thirdPartyLicenseDirectory = baseDirectory.value / "THIRD_PARTY_LICENSES"
  if (thirdPartyLicenseDirectory.isDirectory) {
    IO.copyDirectory(thirdPartyLicenseDirectory, resourceDirectory / "THIRD_PARTY_LICENSES")
  }
  (resourceDirectory ** "*").get.filter(_.isFile)
}.taskValue
