#!/bin/bash
set -e

echo "Initializing database..."

# Create extensions if needed
psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" <<-EOSQL
    -- Enable required extensions
    CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
    CREATE EXTENSION IF NOT EXISTS "pg_trgm";
    
    -- Set timezone
    SET timezone = 'UTC';
    
    -- Create custom types if needed
    -- (Prisma will handle most of this, but we can add custom ones here)
EOSQL

echo "Database initialization complete!"



















