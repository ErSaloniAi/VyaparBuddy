#!/usr/bin/env bash
set -e

echo "Starting VyaparBuddy Backend Entrypoint..."

# Wait for Database if DB_HOST is defined
if [ -n "$DB_HOST" ]; then
    echo "Waiting for PostgreSQL database at $DB_HOST:${DB_PORT:-5432}..."
    until pg_isready -h "$DB_HOST" -p "${DB_PORT:-5432}" -U "${DB_USER:-postgres}" >/dev/null 2>&1; do
        echo "Database is unavailable - sleeping 2s"
        sleep 2
    done
    echo "Database is reachable!"
fi

# Run migrations and collectstatic ONLY if RUN_MIGRATIONS is set to true
if [ "$RUN_MIGRATIONS" = "true" ]; then
    echo "Applying database migrations..."
    python manage.py migrate --noinput

    echo "Collecting static files..."
    python manage.py collectstatic --noinput
else
    echo "Skipping migrations & collectstatic (RUN_MIGRATIONS != true)"
fi

echo "Entrypoint initialization complete. Executing command: $@"
exec "$@"
