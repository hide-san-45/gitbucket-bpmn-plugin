# Phase 6: BPMN Viewer のズームとパン

## 実装概要

既存の読み取り専用 Viewer を維持したまま、Viewer コンテナーの直前に操作ツールバーを追加します。
ファイル閲覧画面では Diagram モードだけにツールバーを表示し、Source/Diagram 切替時は隠れている
コンテナーに対して fit を実行しません。サンプルページも同じ `BpmnViewer` のツールバーを使います。

図の表示領域は幅100%、高さ `min(75vh, 760px)`、最小高さ400pxで固定し、外側への描画を隠します。
モバイル幅では高さを65vhに調整します。bpmn.io watermark や GitBucket のグローバル CSS は変更しません。

## bpmn-js / diagram-js API

依存バージョンは bpmn-js 18.33.1、diagram-js 15.30.1 です。bpmn-js の標準 `Viewer` は
ナビゲーションモジュールを含まないため、diagram-js の公式 `MoveCanvas` モジュールを
`additionalModules` で追加します。図にフォーカスがある状態で図要素をドラッグすると Canvas が移動し、
モジュール側でドラッグ中の選択やクリック誤作動を抑止します。

ズームは `viewer.get('canvas')` で取得した Canvas の公開 API を使用します。

- 拡大・縮小: `canvas.zoom(scale, point)`。倍率は1操作あたり1.2倍、最小0.2、最大5。
- Fit: `canvas.zoom('fit-viewport')`。結果が最小値を下回る場合は0.2に制限。
- Reset: `canvas.viewbox(box)` で図の中心とビューポート中心を合わせ、倍率を1にする。
- 拡大率表示: `canvas.zoom()` で実倍率を取得し、`canvas.viewbox.changed` ごとに表示を更新。

Wheel zoom は Viewer コンテナーにのみイベントを登録し、Ctrl が押された場合に限り
`preventDefault()` してポインター位置を基準にズームします。通常のホイールはページスクロールに委ねます。
diagram-js の `ZoomScroll` は無修飾ホイールも捕捉するため有効化していません。

## 操作とアクセシビリティ

ツールバーは縮小、拡大率、拡大、Fit、Reset の順で表示し、各ボタンに日本語の accessible name と
tooltip を設定します。Tab でボタンを移動でき、フォーカス表示も用意しています。Viewer の Canvas に
フォーカスがある場合のみ `+` / `-` / `0` / `f` を処理し、テキスト入力や contenteditable 内の入力は
横取りしません。

Canvas には grab/grabbing カーソルと選択抑止を適用します。これらのスタイルと toolbar は
プラグイン固有クラスに限定しています。

## ライフサイクル

- Viewer が XML を読み込んだ後に fit し、図を描画します。
- Source モードでは Diagram と toolbar を隠し、Diagram に戻ったときに表示領域へ fit します。
- ResizeObserver が利用可能なら可視 Canvas のサイズ変更を通知し、非表示中のサイズ計算を避けます。
  非対応環境では `window.resize` を使います。
- Viewer の破棄時に wheel / keyboard / viewbox の listener、ResizeObserver、toolbar を解放します。
- ファイル Viewer は `pagehide` 時にモード切替 listener も解除します。

## 検証状況

### 自動テスト

Frontend 単体テストでは、ズーム段階と上下限、Fit/Reset、表示倍率、ポインター中心の Ctrl+Wheel、
通常 Wheel の非抑止、ショートカットと入力欄の除外、ツールバー操作、ResizeObserver と破棄時の
listener cleanup、Diagram/Source 切替を検証します。MoveCanvas モジュールのテストでは synthetic mouse
events を使用します。テスト全体として bpmn-js 本体と Canvas は mock しており、実ブラウザーでの
描画・マウスドラッグ挙動を検証するものではありません。

2026-12-09 の実行結果:

- `cd frontend && npm test`: 19 tests passed
- `cd frontend && npm run build`: 成功
- `sbt clean compile test package`: 成功、Scala tests 2 passed
- 生成 JAR: `target/scala-2.13/gitbucket-bpmn-plugin_2.13-0.1.0-SNAPSHOT.jar`
- JAR 内容: Viewer JS/CSS、bpmn-js fonts、sample BPMN、license を確認
- GitBucket 実環境: 未検証。ローカルブラウザーから一時検証ページに接続できず、実ブラウザー操作も未検証

### 実環境での未検証項目

この作業では GitBucket 4.48.0 の実行環境を使ったブラウザー確認を実施していません。JAR 配備後に
以下を手動確認してください。

1. 大小の BPMN 図で Fit、拡大、縮小、Reset と倍率表示を確認する。
2. 図要素上のマウスドラッグで移動でき、ドラッグによる遷移が起きないことを確認する。
3. Ctrl+Wheel は Viewer 上だけでズームし、通常 Wheel は GitBucket ページをスクロールすることを確認する。
4. Source/Diagram 切替、ブラウザーサイズ変更、ページ遷移後の console error の有無を確認する。
5. Tab / Shift+Tab、ツールチップ、フォーカス表示、ショートカットを確認する。

GitBucket 4.48.0 のブラウザーでの操作性・互換性、および実際のドラッグ挙動は未検証です。
