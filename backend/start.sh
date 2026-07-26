#!/bin/sh

# Run migrations
echo "Running alembic migrations..."
alembic upgrade head

# Start application
echo "Starting FastAPI server..."
exec uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000}