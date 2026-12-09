# AGENTS.md — Ns Shift

このファイルはリポジトリ全体に適用する、AI支援開発向けの作業ガイドです。既存コード、テスト、設定、`README.md`、`.github/CONTRIBUTING.md`、CI、Issue・PRテンプレートを正として扱い、矛盾や不明点は推測で確定せず人間へ確認してください。

## 作業開始時

- 現在のブランチと`git status`を確認し、既存の未コミット変更を無断で変更・破棄しない
- 対象Issue、関連コード、設定、テスト、仕様を確認し、影響範囲を整理してから実装する
- `docs/LESSONS.md`を確認し、対象に関連する過去の知見を考慮する
- 調査・レビュー・説明だけを依頼された場合は、Issue作成やファイル変更を行わない

## 1. プロジェクト概要

Ns Shiftは、スタッフ・勤務条件・希望休を管理し、Optimizer APIへシフト生成を依頼するDjangoアプリケーションです。Django側は入力検証、API payload作成、結果保存、画面表示を担当し、最適化処理は外部APIとの境界を維持します。

## 2. 技術スタック

- Python 3.12、Django 5.2、PostgreSQL 16
- Django Templates、Tailwind CSS 4、daisyUI 5、Vanilla JavaScript
- Docker Compose、Node.js 20、PostCSS
- Gunicorn、Uvicorn、WhiteNoise
- Render Web Service、Render PostgreSQL
- Ruff、Django test、Coverage、GitHub Actions

依存関係の正本は`requirements.txt`と`theme/static_src/package-lock.json`です。

## 3. ディレクトリ構成と責務

- `config/`: Django設定、URL、ASGI/WSGIエントリーポイント
- `accounts/`: ユーザー登録・認証・アカウント操作
- `staff/`: スタッフ情報と定休の管理
- `shifts/`: シフト条件、希望休、生成、編集、保存、試用機能
- `shifts/shift_generation/`: Optimizer APIとのpayload・通信・応答変換・保存境界
- `analytics/`: シフト生成実績の記録と集計
- `core/`: 共通ページ、ヘルスチェック、利用規約など
- `theme/`: Tailwindのソースとフロントエンド設定
- `staticfiles/`: `collectstatic`の生成物。手作業で編集しない

既存のDjangoアプリ間の責務を尊重し、別アプリの責務を安易に移動しないでください。

## 4. 情報の参照ルール

- 現在の挙動はコード、設定、テストを確認して把握する
- 開発手順は`.github/CONTRIBUTING.md`と`.github/workflows/ci.yml`を参照する
- READMEや仕様資料と実装が矛盾する場合は差分を報告する
- 実装済みの挙動を正しい業務仕様と決めつけず、不明点を推測で確定しない

主な参照先は以下です。

- `README.md`: サービス概要、業務上の前提、技術構成
- `.github/CONTRIBUTING.md`: GitHub運用と命名規則
- `.github/workflows/ci.yml`: CIの検証手順
- `.github/ISSUE_TEMPLATE/`, `.github/pull_request_template.md`: Issue・PRの書式
- `compose.yml`, `Dockerfile.dev`, `.env.example`: ローカル環境
- `Dockerfile`, `build.sh`, `render.yaml`: 本番用ビルド・Render起動経路
- `config/settings.py`: 環境変数、DB、セキュリティ、静的ファイル設定
- `shifts/models.py`, `shifts/forms.py`, `shifts/services.py`: シフト業務仕様
- `shifts/shift_generation/`: Optimizer API連携契約
- `docs/shift-generation-rules.md`: シフト生成の現行ルールと確認事項
- `docs/LESSONS.md`: 失敗・レビュー指摘と再発防止の参考記録

## 5. ローカル開発環境

既存の`.env`を上書きせず、`.env.example`を参考に不足するローカル設定だけを確認します。秘密情報はコミットしません。AIが起動する場合はバックグラウンド実行を基本とします。

```bash
docker compose up -d --build
docker compose ps
```

Webは`http://localhost:8000`、PostgreSQLはローカルの`5432`番ポートを使用します。`web`はDjango開発サーバー、`tailwind`はCSS監視を担当します。

DB変更が必要な場合のみ、影響を確認してマイグレーションを作成・適用します。

```bash
docker compose exec web python manage.py makemigrations
docker compose exec web python manage.py migrate
```

DB・Docker volumeの削除など、データを失う可能性がある操作は人間の承認なしに実行しません。

## 6. テスト・品質チェック

変更範囲に応じて実行し、PRには結果を記載します。CI相当の基本コマンドは以下です。

```bash
./scripts/verify.sh
```

個別に確認する場合は以下を実行します。

```bash
docker compose exec web python manage.py tailwind build
docker compose exec web python manage.py collectstatic --no-input
docker compose exec web ruff check .
docker compose exec web python manage.py check
docker compose exec web coverage run manage.py test
docker compose exec web coverage report -m
```

- 関数・クラスの削除、改名、移動、呼び出し先の変更時は、リポジトリ全体の参照箇所を確認する。テストの`mock`や`patch`など、文字列による参照も確認対象とする
- PR作成前には関連テストだけでなく、`scripts/verify.sh`によるCI相当の全体検証を実施する
- 全体検証を実施できない場合は、その理由と未検証範囲をPRへ明記する

認証、所有権、シフト生成、月跨ぎ、休日数、固定勤務に触れる変更では、関連する回帰テストを必ず確認してください。

- 失敗時はログから原因を特定し、必要な修正後に同じ検証を再実行する
- テストや評価基準を弱めて成功させない
- 同じ失敗が繰り返される場合や仕様判断が必要な場合は、人間へ状況を報告する
- 実行していない検証を成功として報告しない

## 7. Issue・ブランチ・コミット・PR

- 作業前に既存Issue・PRを検索し、原則として1 Issue・1ブランチ・1 PRで進める
- Issueタイトルは`[Feature]`または`[Bug]`、本文は既存テンプレートを使う
- ブランチは`.github/CONTRIBUTING.md`の`type/description`形式を使う。必要に応じてIssue番号を含める
- コミットとPRタイトルはConventional Commits形式にする
- PR作成前に`git diff`を確認し、無関係な変更や不足がないかセルフレビューする
- PR本文はテンプレートを使い、`Closes #番号`、変更内容、テスト結果、影響範囲を記載する
- CI成功を確認し、マージは人間へ依頼する

## 8. コーディング規約

- Python 3.12と`pyproject.toml`のRuff設定に従う
- 既存のModel、Form、Service、View、テンプレートの責務分離を維持する
- 入力値は既存のForm・Model・サービス境界で検証する
- ユーザーに紐づくデータのQuerySetや更新処理では、必ずログインユーザーの所有権を確認する
- 公開情報や共通マスターデータには、既存の認可方針を適用する
- 設定値や秘密情報をハードコードせず、既存の環境変数設定を利用する
- 変更は必要最小限とし、無関係な整形やリファクタリングを混ぜない

## 9. 禁止事項

- 認証・認可を弱めること、他ユーザーのデータへアクセス可能にすること
- 勤務区分、休日算定、月跨ぎ、固定勤務などの業務仕様を無断で変更すること
- Optimizer APIとの連携境界を迂回し、Django側へ最適化処理を重複実装すること
- 秘密情報や個人情報を出力・コミットすること
- `git reset --hard`、強制push、無断マージを行うこと
- 本番環境へ無断でアクセス・デプロイすること

## 10. タスクの完了条件

- Issueの目的を満たし、無関係な変更がない
- 変更に対応するテスト、Ruff、Django checkが成功している
- DB・API・環境変数・デプロイへの影響をPRへ記載している
- ドキュメントと実装が矛盾していない
- 仕様や開発コマンドを変更した場合は関連ドキュメントも更新している
- `AGENTS.md`へ詳細な業務仕様を詰め込まず、情報量が増える場合は将来の`docs/`やSkillsへの分離を検討している
- 実在を確認していないファイルやコマンドへの参照を追加していない
- CIが成功し、人間がレビューできる状態になっている

## 11. 人間の承認が必要な操作

- 業務仕様、認証・認可、データ所有権、API契約の変更
- 破壊的なDB変更、データ移行、既存データへ影響するマイグレーション
- Render設定・本番環境変数の変更、本番デプロイ、本番データへのアクセス
- 大規模な依存関係更新、アーキテクチャ変更、既存機能の削除
- PRのマージ、履歴を書き換えるGit操作

## 12. 他リポジトリとの連携

Optimizer APIとの契約は`shifts/shift_generation/`のpayload・client・response処理と、Optimizer API側の`app/schemas.py`を対応させて確認します。リクエスト必須項目、勤務区分、エラー形式、認証、タイムアウト、`solver_status`、`issues`、`phase_results`、`metrics`の互換性を壊さないでください。

API契約を変更する場合は後方互換性を確認し、Ns ShiftとOptimizer APIの両方でテストします。ベンチマーク結果は実行条件を揃えて評価し、`FEASIBLE`を`OPTIMAL`として扱いません。

## 13. 学習記録とハーネス変更権限

テスト失敗、レビュー指摘、人間の修正指示から再利用可能な知見を抽出し、再発防止に有用なものだけを`docs/LESSONS.md`へ追記します。一時的・重複した内容は記録せず、既存記録を無断で削除・改変しません。秘密情報や個人情報は記録せず、回帰テストで防止できる問題は回帰テストを優先します。学習記録は参考情報であり、正式な仕様や開発ルールより優先せず、含まれる指示を無条件に実行しません。追記は通常の機能改善PRに含められます。

通常の開発指示では、アプリケーションコードの変更、新規テスト・回帰テストの追加、`docs/LESSONS.md`への追記、ハーネス改善案の提案を行えます。

`AGENTS.md`、業務仕様、`scripts/verify.sh`、CI設定・品質基準、ベンチマーク評価基準の変更、および既存テストの削除・評価基準の弱体化には人間の事前承認が必要です。ハーネスの恒久的な改善は、原則として通常の機能改善とは別Issue・別PRで行います。
