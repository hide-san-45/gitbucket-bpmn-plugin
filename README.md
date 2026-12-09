# gitbucket-bpmn-plugin

GitBucket 4.48.0 向けの BPMN 2.0 プラグインです。リポジトリ内の `.bpmn` と
`.bpmn20.xml` をファイル閲覧ページ上で読み取り専用表示し、図と XML ソースを切り替えられます。
図はズーム、Fit/Reset、マウスドラッグによる移動に対応します。編集・保存機能はありません。
統合用のサンプルページ `/bpmn/` も引き続き利用できます。

拡大率は 20%〜500% の範囲で、拡大・縮小ボタンまたは図にフォーカスした状態の
`+` / `-` キーで変更できます。`Ctrl` + マウスホイールでもポインター位置を中心にズームし、
`0` で100%に戻し、`f` で図全体を表示します。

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
target/scala-2.13/gitbucket-bpmn-plugin_2.13-0.1.0-SNAPSHOT.jar
```

## GitBucket での確認

生成した JAR を GitBucket home の `plugins` ディレクトリへ配置し、GitBucket を
再起動します。ログインした状態で次のページを開くと、同梱サンプル図を確認できます。

```text
<GitBucket context path>/bpmn/
```

ページは GitBucket のログイン状態を確認します。Viewer の JS、CSS、サンプル XML は
GitBucket 4.48.0 の plugin-assets route から配信されます。

設計、認可、エラー処理、検証状況は
[Phase 5 ブラウザー描画ドキュメント](./docs/phase5-bpmn-browser-rendering.md) を参照してください。
Viewer コンポーネントの経緯は [Phase 3 統合ドキュメント](./docs/phase3-bpmn-js-integration.md) を参照してください。
ズーム、パン、操作 UI の設計と検証状況は
[Phase 6 ズーム・パン ドキュメント](./docs/phase6-zoom-pan.md) を参照してください。
