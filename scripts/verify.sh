#!/usr/bin/env bash
set -o errexit
set -o nounset
set -o pipefail

cd "$(dirname "$0")/.."

if [[ ! -f .env ]]; then
  echo ".env がありません。.env.example を参考に作成してください。" >&2
  exit 1
fi

docker compose config --quiet
docker compose ps

if ! docker compose ps --status running --services | grep -qx db; then
  echo "ローカルComposeのdbサービスが起動していません。" >&2
  exit 1
fi

verify_exec=(
  docker compose exec -T
  -e SENTRY_DSN=
  -e SENTRY_ENVIRONMENT=test
  -e DJANGO_DEBUG=false
  -e DJANGO_SECURE_SSL_REDIRECT=false
  -e DJANGO_ALLOWED_HOSTS=localhost,127.0.0.1,testserver
  -e LOCAL_OPTIMIZER_API_URL=
  -e OPTIMIZER_API_URL=
  -e OPTIMIZER_API_KEY=
  -e OPTIMIZER_API_TIMEOUT=30
  -e COVERAGE_FILE=/tmp/ns_shift_verify.coverage
  web
)

"${verify_exec[@]}" python manage.py shell -c '
from django.conf import settings

database = settings.DATABASES["default"]
is_local_compose = (
    database.get("ENGINE") == "django.db.backends.postgresql"
    and database.get("HOST") == "db"
    and str(database.get("PORT") or "5432") == "5432"
)
if not is_local_compose:
    raise SystemExit("許可されていないDB接続先のため検証を中断します。")
'

"${verify_exec[@]}" python manage.py tailwind build
"${verify_exec[@]}" python manage.py collectstatic --no-input
"${verify_exec[@]}" ruff check .
"${verify_exec[@]}" python manage.py check
"${verify_exec[@]}" python manage.py shell -c \
  "from django.db import connection; connection.ensure_connection()"
"${verify_exec[@]}" \
  sh -c 'coverage erase && coverage run manage.py test && coverage report -m'
