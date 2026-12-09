# gitbucket-bpmn-plugin

A minimal GitBucket plugin project targeting GitBucket 4.48.0. BPMN diagram
rendering is not implemented yet.

## Requirements

- Java 17 or newer
- sbt 1.13.0 (the sbt launcher reads this version from `project/build.properties`)
- GitBucket 4.48.0

## Build and test

Run the test suite and assemble the plugin:

```shell
sbt clean test assembly
```

The plugin JAR is written to:

```text
target/scala-2.13/gitbucket-bpmn-plugin-0.1.0-SNAPSHOT.jar
```

## Install in GitBucket

Copy the assembled JAR into the `plugins` directory under the GitBucket home
directory (by default `~/.gitbucket/plugins/`), then restart GitBucket:

```shell
mkdir -p ~/.gitbucket/plugins
cp target/scala-2.13/gitbucket-bpmn-plugin-0.1.0-SNAPSHOT.jar \
  ~/.gitbucket/plugins/
```

If GitBucket uses a custom home directory, copy the JAR to
`<GITBUCKET_HOME>/plugins/` instead. Confirm that GitBucket starts without
plugin-loading errors; the plugin currently contributes metadata only and adds
no UI or BPMN rendering behavior.
