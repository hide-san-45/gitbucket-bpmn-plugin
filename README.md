# gitbucket-bpmn-plugin

GitBucket 4.48.0 向けの BPMN 2.0 プラグインです。Phase 3 では、bpmn-js
Viewer を使った読み取り専用の図表示と、ログイン必須のサンプルページを提供します。
リポジトリ内ファイルの参照・編集・保存はまだ実装していません。

## 必要環境

- Java 17 以降
- sbt 1.13.0（`project/build.properties` で指定）
- Node.js 20.19 以降、npm
- GitBucket 4.48.0

## テストとビルド

Frontend の単体テストとビルドを個別に実行する場合:

```shell
cd frontend
npm ci
npm test
npm run build
```

プラグインのテストと JAR 作成:

```shell
sbt clean test assembly
```

sbt は frontend の依存関係を `npm ci` で再現し、Viewer のビルド成果物を
プラグインリソースへ自動で取り込みます。`node_modules` は JAR に含まれません。
生成される JAR は次の場所です。

```text
target/scala-2.13/gitbucket-bpmn-plugin-0.1.0-SNAPSHOT.jar
```

## GitBucket での確認

生成した JAR を GitBucket home の `plugins` ディレクトリへ配置し、GitBucket を
再起動します。ログインした状態で次のページを開くと、同梱サンプル図を確認できます。

```text
<GitBucket context path>/bpmn/
```

ページは GitBucket のログイン状態を確認します。Viewer の JS、CSS、サンプル XML は
GitBucket 4.48.0 の plugin-assets route から配信されます。

詳細は [Phase 3 統合ドキュメント](./docs/phase3-bpmn-js-integration.md) を参照してください。
