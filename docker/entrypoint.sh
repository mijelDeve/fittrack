#!/bin/sh
set -e
# Aplica las migraciones pendientes y arranca el servidor de Next.js.
node /app/migrate.cjs
exec node /app/server.js
