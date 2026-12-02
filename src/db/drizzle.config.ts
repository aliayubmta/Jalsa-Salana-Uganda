import { defineConfig } from 'drizzle-kit';
import * as dotenv from 'dotenv';

dotenv.config();

const databaseUrl = (
  process.env.DIRECT_DATABASE_URL ||
  process.env.DATABASE_URL_UNPOOLED ||
  process.env.POSTGRES_URL_NON_POOLING ||
  process.env.DATABASE_URL ||
  process.env.POSTGRES_URL ||
  ''
).trim();
const pgHost = (process.env.PGHOST_UNPOOLED || process.env.PGHOST || '').trim();
const pgUser = (process.env.PGUSER || '').trim();
const pgPassword = process.env.PGPASSWORD || '';
const pgDbName = (process.env.PGDATABASE || '').trim();

const sqlHost = process.env.SQL_HOST;
const sqlDbName = process.env.SQL_DB_NAME;
const user = process.env.SQL_ADMIN_USER || process.env.SQL_USER;
const password = process.env.SQL_ADMIN_PASSWORD || process.env.SQL_PASSWORD;

const hasPgVars = Boolean(pgHost && pgUser && pgDbName);
const hasSqlVars = Boolean(sqlHost && sqlDbName && user && password);

if (!databaseUrl && !hasPgVars && !hasSqlVars) {
  throw new Error(
    'Either DIRECT_DATABASE_URL / DATABASE_URL (from Neon Console), PG* variables, or SQL_HOST / SQL_DB_NAME / SQL_ADMIN_USER / SQL_ADMIN_PASSWORD must be set.'
  );
}

function resolveSsl(sslMode: string, isLocal: boolean): 'require' | false {
  const dbSslEnv = (process.env.DB_SSL || '').trim().toLowerCase();
  if (dbSslEnv === 'false' || dbSslEnv === '0' || dbSslEnv === 'disable') {
    return false;
  }
  if (dbSslEnv === 'true' || dbSslEnv === '1' || dbSslEnv === 'require') {
    return 'require';
  }
  return sslMode !== 'disable' && !isLocal ? 'require' : false;
}

function getDbCredentials() {
  if (databaseUrl) {
    const parsed = new URL(databaseUrl);
    const sslMode = (parsed.searchParams.get('sslmode') || '').toLowerCase();
    const isLocal = parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1';

    return {
      host: parsed.hostname,
      port: Number(parsed.port || 5432),
      user: decodeURIComponent(parsed.username),
      password: decodeURIComponent(parsed.password),
      database: parsed.pathname.replace(/^\//, ''),
      ssl: resolveSsl(sslMode, isLocal),
    };
  }

  if (hasPgVars) {
    const sslMode = (process.env.PGSSLMODE || '').toLowerCase();
    const isLocal = pgHost === 'localhost' || pgHost === '127.0.0.1';
    return {
      host: pgHost,
      port: Number(process.env.PGPORT || 5432),
      user: pgUser,
      password: pgPassword,
      database: pgDbName,
      ssl: resolveSsl(sslMode, isLocal),
    };
  }

  return {
    host: sqlHost!,
    port: Number(process.env.SQL_PORT || 5432),
    user: user!,
    password: password!,
    database: sqlDbName!,
    ssl: process.env.DB_SSL === 'true' ? ('require' as const) : false,
  };
}

export default defineConfig({
  schema: './src/db/schema.ts',
  out: './drizzle',
  dialect: 'postgresql',
  schemaFilter: ['public'],
  dbCredentials: getDbCredentials(),
  verbose: true,
});
