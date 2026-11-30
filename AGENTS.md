# AGENTS.md — Ns Shift

このファイルはリポジトリ全体に適用する、AI支援開発向けの作業ガイドです。既存コード、テスト、設定、`README.md`、`.github/CONTRIBUTING.md`、CI、Issue・PRテンプレートを正として扱い、矛盾や不明点は推測で確定せず人間へ確認してください。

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

## 4. 開発時に参照するファイル

- `README.md`: サービス概要、業務上の前提、技術構成
- `.github/CONTRIBUTING.md`: GitHub運用と命名規則
- `.github/workflows/ci.yml`: CIの検証手順
- `.github/ISSUE_TEMPLATE/`, `.github/pull_request_template.md`: Issue・PRの書式
- `compose.yml`, `Dockerfile.dev`, `.env.example`: ローカル環境
- `Dockerfile`, `build.sh`, `render.yaml`: 本番用ビルド・Render起動経路
- `config/settings.py`: 環境変数、DB、セキュリティ、静的ファイル設定
- `shifts/models.py`, `shifts/forms.py`, `shifts/services.py`: シフト業務仕様
- `shifts/shift_generation/`: Optimizer API連携契約

## 5. ローカル開発環境

`.env.example`を参考にローカル用`.env`を準備し、秘密情報はコミットしません。

```bash
docker compose up --build
docker compose ps
```

Webは`http://localhost:8000`、PostgreSQLはローカルの`5432`番ポートを使用します。`web`はDjango開発サーバー、`tailwind`はCSS監視を担当します。

DB変更が必要な場合のみ、影響を確認してマイグレーションを作成・適用します。

```bash
docker compose exec web python manage.py makemigrations
docker compose exec web python manage.py migrate
```

## 6. テスト・品質チェック

変更範囲に応じて実行し、PRには結果を記載します。CI相当の基本コマンドは以下です。

```bash
docker compose exec web python manage.py tailwind build
docker compose exec web python manage.py collectstatic --no-input
docker compose exec web ruff check .
docker compose exec web python manage.py check
docker compose exec web coverage run manage.py test
docker compose exec web coverage report -m
```

認証、所有権、シフト生成、月跨ぎ、休日数、固定勤務に触れる変更では、関連する回帰テストを必ず確認してください。

## 7. Issue・ブランチ・コミット・PR

- 作業前に既存Issue・PRを検索し、原則として1 Issue・1ブランチ・1 PRで進める
- Issueタイトルは`[Feature]`または`[Bug]`、本文は既存テンプレートを使う
- ブランチは`.github/CONTRIBUTING.md`の`type/description`形式を使う。必要に応じてIssue番号を含める
- コミットとPRタイトルはConventional Commits形式にする
- PR本文はテンプレートを使い、`Closes #番号`、変更内容、テスト結果、影響範囲を記載する
- CI成功を確認し、マージは人間へ依頼する

## 8. コーディング規約

- Python 3.12と`pyproject.toml`のRuff設定に従う
- 既存のModel、Form、Service、View、テンプレートの責務分離を維持する
- 入力値は既存のForm・Model・サービス境界で検証する
- QuerySetや更新処理では必ずログインユーザーの所有権を確認する
- 設定値や秘密情報をハードコードせず、既存の環境変数設定を利用する
- 変更は必要最小限とし、無関係な整形やリファクタリングを混ぜない

## 9. 禁止事項

- 認証・認可を弱めること、他ユーザーのデータへアクセス可能にすること
- 勤務区分、休日算定、月跨ぎ、固定勤務などの業務仕様を無断で変更すること
- Optimizer APIとの連携境界を迂回し、Django側へ最適化処理を重複実装すること
- テストの削除・弱体化で検証を通すこと
- 秘密情報や個人情報を出力・コミットすること
- `git reset --hard`、強制push、無断マージを行うこと
- 本番環境へ無断でアクセス・デプロイすること

## 10. タスクの完了条件

- Issueの目的を満たし、無関係な変更がない
- 変更に対応するテスト、Ruff、Django checkが成功している
- DB・API・環境変数・デプロイへの影響をPRへ記載している
- ドキュメントと実装が矛盾していない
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
