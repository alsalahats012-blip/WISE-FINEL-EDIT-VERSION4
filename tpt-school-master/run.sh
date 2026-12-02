#!/usr/bin/env bash
set -e

cd "$(dirname "$0")"

if ! command -v node >/dev/null 2>&1; then
  echo "Error: Node.js is not installed." >&2
  exit 1
fi

if ! command -v npm >/dev/null 2>&1; then
  echo "Error: npm is not installed." >&2
  exit 1
fi

if [ ! -d node_modules ]; then
  echo "Installing dependencies..."
  npm ci
fi

if [ ! -f .env ]; then
  if [ -f .env.example ]; then
    cp .env.example .env
    echo "Created .env from .env.example"
  else
    echo "Warning: .env is missing and .env.example was not found."
  fi
fi

echo "Preparing Prisma client..."
npx prisma generate

printf '\nStarting WISE School Management System...\n'
printf 'Open http://localhost:3000 when the server is ready.\n\n'

exec npm run dev -- --hostname 0.0.0.0
