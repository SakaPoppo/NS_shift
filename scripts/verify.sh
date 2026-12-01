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
docker compose exec -T web python manage.py tailwind build
docker compose exec -T web python manage.py collectstatic --no-input
docker compose exec -T web ruff check .
docker compose exec -T web python manage.py check
docker compose exec -T web python manage.py shell -c \
  "from django.db import connection; connection.ensure_connection()"
docker compose exec -T \
  -e COVERAGE_FILE=/tmp/ns_shift_verify.coverage \
  -e DJANGO_DEBUG=false \
  -e DJANGO_SECURE_SSL_REDIRECT=false \
  -e DJANGO_ALLOWED_HOSTS=localhost,127.0.0.1,testserver \
  -e LOCAL_OPTIMIZER_API_URL= \
  -e OPTIMIZER_API_URL= \
  -e OPTIMIZER_API_KEY= \
  -e OPTIMIZER_API_TIMEOUT=30 \
  web sh -c 'coverage erase && coverage run manage.py test && coverage report -m'
