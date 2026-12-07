# mapmaker の作業指示

## 基本方針

- 作業ブランチは、別途指定がなければ `master` を使う。
- 作業前に `git status -sb` を確認し、依頼と無関係な変更・未追跡ファイルを保持する。
- 調査だけの依頼では実装しない。関連するファイルから調べ、必要な範囲だけ変更する。
- 変更に応じたテストと表示確認を行い、確認した範囲を報告する。
- CSS・JavaScriptの更新時は、`index.html` と `en/index.html` の読み込みファイル・キャッシュ更新用バージョンを揃える。Worker内の読み込みも確認する。
- READMEの変更履歴は、既存の日付別一覧へ追記する。UI系の小改修は最後の一文にまとめる。

## 公開経路

公開は次の経路で行う。

1. 正本：`armd-02/mapmaker` の `master`
2. 公開サイト：<https://mapmaker.openacrossbase.net/>

サイトは **armd-02側のGitHub Pages** から配信する。

旧開発元の `K-Sakanoshita/mapmaker` はアーカイブ済み（読み取り専用）で、そちらへはpushしない。armd-02 はもともとそのforkだが、現在は正本として直接pushする。

## 「公開してください」と依頼されたとき

1. 差分・関連テスト・READMEを確認し、今回の変更だけをコミットする。
2. `origin` が `armd-02/mapmaker` を指すことを確認して、`master` をpushする。
3. armd-02側のPagesビルドと、公開サイトの配信内容を確認する。
4. コミット・push・サイト反映を区別して結果を報告する。

- `CNAME`（mapmaker.openacrossbase.net）は armd-02 側のファイルとして保持する。強制pushやブランチの上書きは行わない。
- Pagesの状態は `armd-02/mapmaker` の設定・ビルドで確認する。
- サイト反映はHTTPで配信ファイルの内容やバージョンを確認する。push成功だけで反映済みとは報告しない。
- ユーザーが公開を依頼した場合、この反映確認も依頼の範囲に含む。
