# Phase 5: GitBucket ファイル閲覧画面への BPMN 表示

## アーキテクチャと UI 統合

GitBucket 4.48.0 の公式 `Plugin.renderers` 拡張点を使用します。GitBucket の標準 blob route が
既に解決したリビジョン、ファイルパス、ファイル内容を `RenderRequest` として renderer に渡すため、
独自のファイル取得 API やリポジトリ閲覧 route の置き換えはありません。

```text
GitBucket Repository
    -> GitBucket 標準 blob route とアクセス制御
    -> BPMN 拡張子判定
    -> RenderRequest の認可済み XML
    -> BpmnViewer
    -> bpmn-js
    -> ブラウザー描画
```

`bpmn` renderer は `.bpmn` を処理します。GitBucket の拡張子選択は最終拡張子を使うため、`xml`
renderer も登録し、`.bpmn20.xml` のみ BPMN viewer を表示します。それ以外の XML は GitBucket の
標準 `DefaultRenderer` に委譲し、BPMN として扱いません。大文字・小文字を区別しません。

ファイル内容は UTF-8 bytes を Base64 化して HTML に埋め込み、ブラウザーで復元します。HTML/XML を
実行可能な markup として挿入しません。Source 表示は DOM の `textContent` を使います。

## Revision と認可

ファイル内容の取得・branch/tag/commit 解決は GitBucket 標準 blob route が行います。renderer は
その `RenderRequest` に含まれるファイルパス、内容、選択 revision、repository context を使用します。
専用 unauthenticated endpoint や独自認証は追加しません。ファイルの閲覧権限は GitBucket の
repository route に委ねます。容量上限を超えた場合のリンクも GitBucket 標準 raw route です。

## Viewer と表示モード

既存の `BpmnViewer` を再利用し、Diagram モードを初期表示します。Source モードでは XML を
`textContent` として表示し、markup や埋め込み script として実行しません。表示モードの変更は
ページ遷移なしで行います。Diagram に戻ると viewport に fit し、`pagehide` 時に viewer を破棄します。

CSS はサンプルページまたは `.bpmn-file-viewer` の範囲に限定しています。bpmn-js の標準 watermark
を隠す処理はありません。

## エラーとサイズ制限

- XML の読み込み・描画・初期化に失敗した場合、詳細は console に記録し、画面には一般的なメッセージを表示します。
- 描画に失敗しても、認可済み XML の Source モードは利用できます。
- 5 MiB を超える BPMN ファイルはブラウザーで描画せず、GitBucket 標準 raw file へのリンクを表示します。
- 非 BPMN XML は BPMN viewer に渡さず、GitBucket 標準 renderer に委譲します。

## ビルドとテスト

```shell
cd frontend
npm ci
npm test
npm run build
cd ..
sbt clean compile
sbt test
sbt package
```

Frontend のテストは viewer の初期化・fit・破棄、Diagram/Source 切替、XML の安全なテキスト表示、
描画エラー時の Source 利用を検査します。Scala テストは拡張子判定と plugin 登録を検査します。
これらの単体テストは GitBucket 4.48.0 の実環境におけるブラウザー描画や認可を証明するものではありません。

2026-12-09 の実行結果:

- `npm ci`: 成功
- `npm run build`: 成功
- `npm test`: 10 tests passed
- `sbt clean compile test package`: 成功、Scala tests 2 passed
- 生成 JAR: `target/scala-2.13/gitbucket-bpmn-plugin_2.13-0.1.0-SNAPSHOT.jar`
- JAR 内容: `viewer.js`、`viewer.css`、bpmn-js fonts、sample BPMN、license を確認

## 手動ランタイム検証

GitBucket 4.48.0 の稼働環境で、プラグイン JAR を `plugins` に配置して再起動後、ログインして以下を確認してください。

1. `.bpmn`、大文字拡張子の `.BPMN`、`.bpmn20.xml` を開き、既定で図が表示される。
2. Source と Diagram を切り替え、XML が文字列として表示される。
3. 不正 BPMN XML で汎用エラーが表示され、Source 表示を継続できる。
4. `.xml` と `.txt` は BPMN viewer を表示しない。
5. branch、tag、commit の各 revision で内容が選択中の revision と一致する。
6. 権限のない利用者が repository 内容を取得できない。
7. JavaScript console、Network panel、GitBucket server log に予期しないエラーがない。

この実装作業では `127.0.0.1:8080` に接続できず、実 GitBucket サーバーとブラウザーでの
ランタイム検証を実施していません。上記の実環境確認は未検証です。
