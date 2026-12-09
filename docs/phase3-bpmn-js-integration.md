# Phase 3: bpmn-js Viewer 統合

## 概要とアーキテクチャ

- Scala 側は `/bpmn` にサンプル表示ページを登録します。ページは
  `ControllerBase` の `context.loginAccount` を確認し、未ログイン利用者には
  GitBucket 標準の `Unauthorized` 応答を返します。
- ブラウザー側は GitBucket の `/plugin-assets` route から Viewer の JavaScript、
  CSS、サンプル BPMN XML を取得します。CDN や外部実行時依存はありません。
- Viewer コンポーネントは GitBucket API に依存せず、DOM 要素と BPMN XML 文字列を
 受け取る再利用可能な読み取り専用モジュールです。
- サンプルページは統合確認用です。Git リポジトリ内のファイル取得は Phase 4 以降です。

GitBucket 4.48.0 の `Plugin` API にある `controllers` と `assetsMappings` を使用し、
静的リソースを `/plugin-assets/bpmn-plugin/` の名前空間に配置します。
context path はサーバーから取得してページ内の asset URL に付加するため、
GitBucket がサブパスで稼働する構成にも対応します。

## 依存関係とライセンス

| 用途 | 固定バージョン |
|---|---:|
| bpmn-js Viewer | 18.33.1 |
| Vite | 7.3.8 |
| Vitest | 4.1.12 |
| jsdom | 26.1.0 |

`frontend/package-lock.json` で依存グラフを固定しています。bpmn-js は bpmn.io
license で提供されます。配布物にはインストール済み npm package からコピーした
`bpmn-js-LICENSE` を含め、bpmn-js 標準のロゴ・attribution 表示を CSS で隠さず残します。

実行時に参照する JavaScript、スタイル、フォントは bpmn-js と Vite のローカル
バンドルです。外部 CDN、外部スクリプト、inline script は使いません。将来 BPMN XML
を受け取る機能を追加する際も、XML を HTML として挿入せず、表示テキストを DOM の
`textContent` として扱う方針です。

## Frontend 構成

```text
frontend/
  package.json
  package-lock.json
  vite.config.js
  src/
    BpmnViewer.js
    index.js
    styles.css
  test/
    BpmnViewer.test.js
    fixtures/
      simple-process.bpmn
      multiple-tasks.bpmn
      invalid.bpmn
  scripts/
    copy-runtime-assets.mjs
```

Vite は `assets/viewer.js` と `assets/viewer.css` を生成し、ビルド後スクリプトが
サンプル fixture と bpmn-js license を dist に追加します。サンプルはテスト fixture
をそのままコピーし、二重管理を避けています。

## Viewer API

```javascript
const viewer = new BpmnViewer(container);
await viewer.loadXML(xml);
viewer.destroy();
```

- `constructor(container)`: 指定要素に bpmn-js Viewer を初期化します。
- `loadXML(xml)`: `importXML` で非同期に読み込み、成功時に viewport に fit します。
  XML が不正な場合はコンテナに安全なテキストのエラーを表示し、Promise を reject
  します。複数回の呼び出しは順番に処理され、先行する失敗の後も次のロードを行えます。
- `destroy()`: Viewer とエラー表示要素を破棄します。繰り返し呼び出しても安全です。

編集・保存 API はありません。コンポーネントのエラー出力は `textContent` を使い、
XML や parser error を HTML として評価しません。

## ビルドとテスト

Frontend のテスト:

```shell
cd frontend
npm ci
npm test
npm run build
```

Scala テストと JAR 作成:

```shell
sbt clean test assembly
```

sbt の `Compile / resourceGenerators` は frontend 依存を `npm ci` で復元し、Vite を
実行して `frontend/dist` を `bpmn-plugin/` 以下の managed resources にコピーします。
このため手動コピーは不要です。生成物の `frontend/node_modules` と `frontend/dist` は
Git 管理対象外であり、JAR には `node_modules` を含めません。

Frontend の Vitest は Viewer API を mock し、初期化、XML import 呼び出し、エラー表示、
連続ロード、破棄を検査します。これらの mock test はブラウザーでの実グラフィック描画を
検証するものではありません。fixture は BPMN 2.0 model/DI 構造を持つサンプルです。
今回の検証では bpmn-js 同梱の bpmn-moddle で有効 fixture 2 件を parse し、どちらも
warning 0 件、invalid fixture は parse error になることを確認しました。

## GitBucket 統合確認ページ

ログイン済みユーザーが `<context path>/bpmn/` を開くと、Scala controller が
`<context path>/plugin-assets/bpmn-plugin/` 以下のビルド成果物を参照するページを返します。
ページはサンプルを `fetch` して Viewer に渡し、読み込み状態とエラーを表示します。

ページ route はログインを要求します。plugin-assets servlet は GitBucket の静的 asset
route であり、同梱 JS/CSS/サンプル XML は公開可能な静的データのみです。認証情報や
リポジトリデータを含めません。

## Runtime 検証

GitBucket 4.48.0 を起動した実環境でページを開き、図が見えること、同一 context path
配下から JS/CSS/sample が取得されること、ブラウザー console とサーバーログにエラーが
ないことを確認してください。JAR の存在だけではブラウザー描画の検証になりません。

この実装環境では `127.0.0.1:8080` に GitBucket が起動していなかったため、ログイン後の
ページ表示と実ブラウザー描画は未検証です。Frontend mock test、Scala test、JAR への
resource 格納は確認済みです。配備先での手動確認は次のとおりです。

1. JAR を GitBucket 4.48.0 の `plugins` に配置し、再起動する。
2. ログインして `<context path>/bpmn/` を開き、サンプル図が表示されることを確認する。
3. Network panel で `/plugin-assets/bpmn-plugin/` 配下の JS、CSS、フォント、sample XML
   が成功応答になることを確認する。
4. 未ログインで `/bpmn/` を開いた場合に認証応答となること、console/server log に
   plugin loading または描画エラーがないことを確認する。

## Phase 4 への拡張

Phase 4 では、GitBucket の repository routing または repository menu/controller extension
を用い、ログイン済みユーザーの repository/file context と GitBucket の既存認可を維持した
ファイル取得経路を追加します。取得した BPMN XML は現在の Viewer の `loadXML` API に渡せます。
フロントエンドの Viewer は repository URL や GitBucket API を直接組み立てず、認可済みの
ページ側から取得 XML を受け取る構成を保ちます。編集・保存は別要件として扱います。
